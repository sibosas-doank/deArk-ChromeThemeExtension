import { describe, expect, it } from 'vitest';
import {
  getDeadlineMeta,
  getRelativeDateInputValue,
  isValidDeadline,
  validateOptionalDeadline,
} from './deadlineUtils';

describe('deadlineUtils', () => {
  const fixedNow = new Date(2026, 10, 28, 12, 0, 0); // 2026-11-28

  it('validates real calendar YYYY-MM-DD dates and rejects invalid ones', () => {
    expect(isValidDeadline('2026-11-28')).toBe(true);
    expect(isValidDeadline('2028-02-29')).toBe(true); // leap year
    expect(isValidDeadline('2026-02-29')).toBe(false); // non-leap year
    expect(isValidDeadline('2026-13-01')).toBe(false);
    expect(isValidDeadline('28-11-2026')).toBe(false);
    expect(isValidDeadline('')).toBe(false);
    expect(isValidDeadline(null)).toBe(false);
  });

  it('validates optional deadline values cleanly', () => {
    expect(validateOptionalDeadline('')).toEqual({ ok: true, deadline: undefined });
    expect(validateOptionalDeadline('   ')).toEqual({ ok: true, deadline: undefined });
    expect(validateOptionalDeadline('2026-12-01')).toEqual({
      ok: true,
      deadline: '2026-12-01',
    });
    expect(validateOptionalDeadline('invalid-date').ok).toBe(false);
  });

  it('computes relative date input strings accurately', () => {
    expect(getRelativeDateInputValue(0, fixedNow)).toBe('2026-11-28');
    expect(getRelativeDateInputValue(1, fixedNow)).toBe('2026-11-29');
    expect(getRelativeDateInputValue(3, fixedNow)).toBe('2026-12-01');
    expect(getRelativeDateInputValue(-2, fixedNow)).toBe('2026-11-26');
  });

  it('returns correct urgency and labels for overdue, today, tomorrow, soon, upcoming, and done', () => {
    const overdue = getDeadlineMeta('2026-11-26', 'in_progress', fixedNow);
    expect(overdue?.urgency).toBe('overdue');
    expect(overdue?.daysDiff).toBe(-2);
    expect(overdue?.label).toContain('Overdue');

    const today = getDeadlineMeta('2026-11-28', 'not_started', fixedNow);
    expect(today?.urgency).toBe('today');
    expect(today?.label).toBe('Due Today');

    const tomorrow = getDeadlineMeta('2026-11-29', 'not_started', fixedNow);
    expect(tomorrow?.urgency).toBe('soon');
    expect(tomorrow?.label).toBe('Tomorrow');

    const soon = getDeadlineMeta('2026-12-01', 'in_progress', fixedNow);
    expect(soon?.urgency).toBe('soon');
    expect(soon?.daysDiff).toBe(3);

    const upcoming = getDeadlineMeta('2026-12-15', 'not_started', fixedNow);
    expect(upcoming?.urgency).toBe('upcoming');

    const donePast = getDeadlineMeta('2026-11-20', 'done', fixedNow);
    expect(donePast?.urgency).toBe('done');
    expect(donePast?.label).not.toContain('Overdue');
  });
});
