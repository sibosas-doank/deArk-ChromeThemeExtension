export type UrlValidationResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

export type OptionalUrlValidationResult =
  | { ok: true; url: string | undefined }
  | { ok: false; error: string };

const SCHEME_REGEX = /^([a-zA-Z][a-zA-Z0-9+.-]*):(.*)$/;
const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);
const HOSTNAME_REGEX =
  /^(localhost|(\d{1,3}\.){3}\d{1,3}|([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,})$/;

/**
 * Normalizes and strictly validates a URL so only safe http: and https: links are accepted.
 * Rejects dangerous protocols like javascript:, data:, vbscript:, file:, etc.
 */
export function normalizeAndValidateUrl(raw: string): UrlValidationResult {
  // Strip ASCII control characters and surrounding whitespace
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim();

  if (!cleaned) {
    return { ok: false, error: 'URL tidak boleh kosong.' };
  }

  if (/\s/.test(cleaned)) {
    return { ok: false, error: 'URL tidak boleh mengandung spasi.' };
  }

  let candidate = cleaned;
  const schemeMatch = cleaned.match(SCHEME_REGEX);

  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    const rest = schemeMatch[2];

    if (scheme === 'http' || scheme === 'https') {
      if (!rest.startsWith('//')) {
        return {
          ok: false,
          error: 'Format URL tidak valid. Gunakan format https://contoh.com',
        };
      }
    } else {
      // Distinguish localhost:3000 or host:8080 from protocols like javascript:, data:, vbscript:
      const looksLikeHostPort = /^\d+(\/|$|\?|#)/.test(rest);
      if (looksLikeHostPort && (scheme === 'localhost' || scheme.includes('.'))) {
        candidate = `https://${cleaned}`;
      } else {
        return {
          ok: false,
          error: `Protokol "${scheme}:" tidak diizinkan. Hanya http:// dan https:// yang diperbolehkan.`,
        };
      }
    }
  } else {
    if (cleaned.startsWith('//')) {
      candidate = `https:${cleaned}`;
    } else {
      candidate = `https://${cleaned}`;
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      ok: false,
      error: 'Format URL tidak valid. Contoh: notion.so/jobdesc-fe',
    };
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    return {
      ok: false,
      error: 'Hanya protokol http:// dan https:// yang diizinkan.',
    };
  }

  if (!parsed.hostname || !HOSTNAME_REGEX.test(parsed.hostname)) {
    return {
      ok: false,
      error: 'Domain URL tidak valid. Contoh: https://notion.so/task-1',
    };
  }

  return { ok: true, url: parsed.toString() };
}

/**
 * Validates an optional URL field (empty string is allowed and returns undefined).
 */
export function validateOptionalUrl(raw: string): OptionalUrlValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, url: undefined };
  }
  return normalizeAndValidateUrl(trimmed);
}

/**
 * Returns true only if the string is a valid, safe http/https URL.
 */
export function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return ALLOWED_PROTOCOLS.has(parsed.protocol) && HOSTNAME_REGEX.test(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Extracts a clean display domain (without leading www.) from a URL.
 */
export function extractDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    return url.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0] || url;
  }
}

function isLocalOrIpHost(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname) ||
    hostname.endsWith('.local')
  );
}

/**
 * Returns an ordered list of safe favicon image URLs for a given http/https URL.
 * Uses Google S2 favicons for public sites (works even before first visit),
 * Chrome's native MV3 `/_favicon/` endpoint (works offline & for intranet/localhost),
 * and direct `/favicon.ico` as fallback.
 */
export function getFaviconCandidates(url?: string, size = 32): string[] {
  if (!isSafeHttpUrl(url) || !url) return [];

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return [];
  }

  const candidates: string[] = [];
  const hasChromeFaviconApi =
    typeof chrome !== 'undefined' &&
    typeof chrome.runtime !== 'undefined' &&
    typeof chrome.runtime.getURL === 'function' &&
    Boolean(chrome.runtime.id);

  const chromeFaviconUrl = hasChromeFaviconApi
    ? `${chrome.runtime.getURL('/_favicon/')}?pageUrl=${encodeURIComponent(
        parsed.toString()
      )}&size=${size}`
    : null;

  const s2FaviconUrl = `https://www.google.com/s2/favicons?sz=64&domain_url=${encodeURIComponent(
    parsed.origin
  )}`;
  const directIcoUrl = `${parsed.origin}/favicon.ico`;

  if (isLocalOrIpHost(parsed.hostname)) {
    if (chromeFaviconUrl) candidates.push(chromeFaviconUrl);
    candidates.push(directIcoUrl);
  } else {
    // Prefer Chrome's local MV3 /_favicon/ cache first to avoid leaking domains to external services
    if (chromeFaviconUrl) candidates.push(chromeFaviconUrl);
    candidates.push(s2FaviconUrl);
    candidates.push(directIcoUrl);
  }

  return candidates;
}
