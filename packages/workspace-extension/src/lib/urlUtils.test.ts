import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  extractDomain,
  getFaviconCandidates,
  isSafeHttpUrl,
  normalizeAndValidateUrl,
  validateOptionalUrl,
} from './urlUtils';

describe('urlUtils', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it('normalizes URLs without protocol to https://', () => {
    const result = normalizeAndValidateUrl('notion.so/task-1');
    expect(result).toEqual({
      ok: true,
      url: 'https://notion.so/task-1',
    });
  });

  it('preserves valid http and https URLs', () => {
    expect(normalizeAndValidateUrl('https://jira.atlassian.net/browse/DEV-42')).toEqual({
      ok: true,
      url: 'https://jira.atlassian.net/browse/DEV-42',
    });
    expect(normalizeAndValidateUrl('http://localhost:3000/jobdesc')).toEqual({
      ok: true,
      url: 'http://localhost:3000/jobdesc',
    });
  });

  it('strictly rejects dangerous protocols', () => {
    const dangerous = [
      'javascript:alert(1)',
      'JAVASCRIPT:alert(document.cookie)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///C:/Windows/System32',
      'chrome://settings',
      '  javascript:void(0) ',
    ];

    for (const input of dangerous) {
      const result = normalizeAndValidateUrl(input);
      expect(result.ok).toBe(false);
    }
  });

  it('rejects malformed or whitespace URLs', () => {
    expect(normalizeAndValidateUrl('').ok).toBe(false);
    expect(normalizeAndValidateUrl('not a url').ok).toBe(false);
    expect(normalizeAndValidateUrl('justword').ok).toBe(false);
    expect(normalizeAndValidateUrl('http:example.com').ok).toBe(false);
  });

  it('allows empty string in validateOptionalUrl', () => {
    expect(validateOptionalUrl('   ')).toEqual({ ok: true, url: undefined });
    expect(validateOptionalUrl('linear.app/issue/FE-12')).toEqual({
      ok: true,
      url: 'https://linear.app/issue/FE-12',
    });
  });

  it('extracts clean hostnames without www.', () => {
    expect(extractDomain('https://www.notion.so/workspace/doc')).toBe('notion.so');
    expect(extractDomain('https://company.atlassian.net/browse/ENG-1')).toBe(
      'company.atlassian.net'
    );
  });

  it('verifies safe http URLs accurately', () => {
    expect(isSafeHttpUrl('https://github.com/org/repo')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl(undefined)).toBe(false);
  });

  it('builds safe favicon candidates and rejects unsafe URLs', () => {
    expect(getFaviconCandidates('javascript:alert(1)')).toEqual([]);
    expect(getFaviconCandidates(undefined)).toEqual([]);

    const publicCandidates = getFaviconCandidates('https://figma.com/file/123');
    expect(publicCandidates[0]).toContain('google.com/s2/favicons');
    expect(publicCandidates).toContain('https://figma.com/favicon.ico');

    const localCandidates = getFaviconCandidates('http://localhost:3000/dashboard');
    expect(localCandidates).toEqual(['http://localhost:3000/favicon.ico']);
  });

  it('prefers local Chrome /_favicon/ endpoint before external Google S2 when running as extension', () => {
    vi.stubGlobal('chrome', {
      runtime: {
        id: 'test-ext-id',
        getURL: (p: string) => `chrome-extension://test-ext-id${p}`,
      },
    });

    const candidates = getFaviconCandidates('https://figma.com/file/123');
    expect(candidates[0]).toContain('chrome-extension://test-ext-id/_favicon/');
    expect(candidates[1]).toContain('google.com/s2/favicons');
  });
});
