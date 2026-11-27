import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Github,
  Globe,
  Link2,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import type { QuickLink } from '../types/workspace';
import { getFaviconCandidates } from '../lib/urlUtils';

interface SiteFaviconProps {
  url?: string;
  iconKey?: QuickLink['iconKey'];
  size?: number;
  className?: string;
  fallbackVariant?: 'globe' | 'link';
}

export function ManualIcon({
  iconKey,
  className = 'h-4 w-4',
}: {
  iconKey?: QuickLink['iconKey'];
  className?: string;
}) {
  switch (iconKey) {
    case 'github':
      return <Github className={className} strokeWidth={1.75} />;
    case 'notion':
      return <FileText className={className} strokeWidth={1.75} />;
    case 'linear':
      return <Sparkles className={className} strokeWidth={1.75} />;
    case 'slack':
      return <MessageSquare className={className} strokeWidth={1.75} />;
    default:
      return <Globe className={className} strokeWidth={1.75} />;
  }
}

/**
 * Renders the website's own favicon automatically when iconKey is 'auto', 'globe', or omitted.
 * Falls back cleanly across multiple sources and finally to a crisp vector icon if unavailable.
 */
export const SiteFavicon: React.FC<SiteFaviconProps> = ({
  url,
  iconKey = 'auto',
  size = 16,
  className = 'h-4 w-4',
  fallbackVariant = 'globe',
}) => {
  const shouldUseFavicon =
    Boolean(url) &&
    (iconKey === 'auto' || iconKey === 'globe' || iconKey === undefined);

  const candidates = useMemo(
    () => (shouldUseFavicon ? getFaviconCandidates(url, size * 2) : []),
    [shouldUseFavicon, url, size]
  );

  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [url, iconKey]);

  const currentSrc = candidates[candidateIdx];

  if (shouldUseFavicon && currentSrc) {
    return (
      <img
        src={currentSrc}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setCandidateIdx((idx) => idx + 1)}
        className={`${className} shrink-0 rounded-sm object-contain`}
      />
    );
  }

  if (fallbackVariant === 'link' && (iconKey === 'auto' || iconKey === undefined)) {
    return <Link2 className={`${className} text-[#60A5FA]`} strokeWidth={1.75} />;
  }

  return <ManualIcon iconKey={iconKey} className={className} />;
};
