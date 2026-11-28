import { useCallback, useState } from 'react';
import type React from 'react';
import type { TaskItem } from '../types/workspace';

export type DropPlacement = 'before' | 'after' | null;

export interface TaskDragProps {
  draggable: boolean;
  isDragging: boolean;
  isDragOver: boolean;
  dropPlacement: DropPlacement;
  onDragStart: (e: React.DragEvent<HTMLElement>) => void;
  onDragOver: (e: React.DragEvent<HTMLElement>) => void;
  onDragLeave: (e: React.DragEvent<HTMLElement>) => void;
  onDrop: (e: React.DragEvent<HTMLElement>) => void;
  onDragEnd: () => void;
  onMoveByKeyboard: (direction: 'up' | 'down') => void;
}

export function useTaskDragAndDrop(
  visibleTasks: TaskItem[],
  onReorder: (sourceId: string, targetId: string) => void
) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverTaskId, setDragOverTaskId] = useState<string | null>(null);

  const canReorder = visibleTasks.length > 1;

  const resetDragState = useCallback(() => {
    setDraggedTaskId(null);
    setDragOverTaskId(null);
  }, []);

  const getTaskDragProps = useCallback(
    (taskId: string): TaskDragProps => {
      const draggedIndex = draggedTaskId
        ? visibleTasks.findIndex((t) => t.id === draggedTaskId)
        : -1;
      const currentIndex = visibleTasks.findIndex((t) => t.id === taskId);

      const isDragging = draggedTaskId === taskId;
      const isDragOver =
        dragOverTaskId === taskId && draggedTaskId !== null && draggedTaskId !== taskId;

      let dropPlacement: DropPlacement = null;
      if (isDragOver && draggedIndex !== -1 && currentIndex !== -1) {
        dropPlacement = draggedIndex < currentIndex ? 'after' : 'before';
      }

      return {
        draggable: canReorder,
        isDragging,
        isDragOver,
        dropPlacement,
        onDragStart: (e: React.DragEvent<HTMLElement>) => {
          if (!canReorder) {
            e.preventDefault();
            return;
          }
          setDraggedTaskId(taskId);
          setDragOverTaskId(null);
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', taskId);
        },
        onDragOver: (e: React.DragEvent<HTMLElement>) => {
          if (!canReorder || !draggedTaskId) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (draggedTaskId !== taskId && dragOverTaskId !== taskId) {
            setDragOverTaskId(taskId);
          }
        },
        onDragLeave: (e: React.DragEvent<HTMLElement>) => {
          if (dragOverTaskId !== taskId) return;
          const nextTarget = e.relatedTarget as Node | null;
          if (nextTarget && e.currentTarget.contains(nextTarget)) {
            return;
          }
          setDragOverTaskId(null);
        },
        onDrop: (e: React.DragEvent<HTMLElement>) => {
          e.preventDefault();
          const sourceId = draggedTaskId || e.dataTransfer.getData('text/plain');
          if (sourceId && sourceId !== taskId) {
            onReorder(sourceId, taskId);
          }
          resetDragState();
        },
        onDragEnd: resetDragState,
        onMoveByKeyboard: (direction: 'up' | 'down') => {
          if (!canReorder || currentIndex === -1) return;
          const nextIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
          if (nextIndex < 0 || nextIndex >= visibleTasks.length) return;
          onReorder(taskId, visibleTasks[nextIndex].id);
        },
      };
    },
    [canReorder, draggedTaskId, dragOverTaskId, visibleTasks, onReorder, resetDragState]
  );

  return {
    draggedTaskId,
    dragOverTaskId,
    canReorder,
    getTaskDragProps,
  };
}
