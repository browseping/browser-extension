/** Registrable domain, or hostname for split sites. */

import { parse } from 'tldts';

const TRACKED_PROTOCOLS = new Set(['http:', 'https:']);

/** All file:// pages share this key; paths are never stored. */
export const LOCAL_FILES = 'Local files';

export function siteFromUrl(url: string | undefined | null, splitSites: string[] = []): string | null {
  if (!url) return null;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  if (parsed.protocol === 'file:') return LOCAL_FILES;

  // Browser-internal pages (chrome://, about:, extensions).
  if (!TRACKED_PROTOCOLS.has(parsed.protocol)) return null;

  const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
  if (!hostname) return null;

  const info = parse(hostname);

  // IPs and single-label hosts have no registrable domain.
  if (info.isIp || !info.domain) return hostname;

  if (splitSites.includes(info.domain)) return hostname;
  return info.domain;
}

export function rootOf(site: string): string {
  const info = parse(site);
  return info.domain ?? site;
}
