import { Capacitor, CapacitorHttp } from '@capacitor/core';
import type { SfxReference } from '../data/madamTypes';
import { getAppTokenHeaders } from './appToken';

export const OPENVERSE_AUDIO_ENDPOINT = 'https://api.openverse.org/v1/audio/';

export type OpenverseErrorCode = 'rate_limited' | 'network' | 'timeout' | 'http' | 'invalid';

export class OpenverseError extends Error {
  public readonly code: OpenverseErrorCode;
  public readonly status?: number;

  constructor(message: string, code: OpenverseErrorCode, status?: number) {
    super(message);
    this.name = 'OpenverseError';
    this.code = code;
    this.status = status;
  }
}

export interface OpenverseSfxResult {
  id: string;
  title: string;
  url: string;
  creator: string;
  license: string;
  licenseUrl?: string;
  credit: string;
  source: string;
  durationMs?: number;
  filetype?: string;
  foreignLandingUrl?: string;
}

export interface OpenverseSearchResponse {
  resultCount: number;
  pageCount: number;
  results: OpenverseSfxResult[];
}

export const QUICK_SFX_SEARCH_TERMS: Array<{ labelBn: string; query: string }> = [
  { labelBn: 'বৃষ্টি', query: 'rain' },
  { labelBn: 'বজ্রপাত', query: 'thunder' },
  { labelBn: 'দরজায় ধাক্কা', query: 'door knock' },
  { labelBn: 'মেসেজ/বেল', query: 'notification bell' },
  { labelBn: 'রাতের আবহ', query: 'night crickets' },
  { labelBn: 'সকালের পাখি', query: 'morning birds' },
  { labelBn: 'সমুদ্রের ঢেউ', query: 'ocean waves' },
  { labelBn: 'হাঁটার শব্দ', query: 'footsteps' },
  { labelBn: 'হৃদস্পন্দন', query: 'heartbeat' },
  { labelBn: 'ভয়ংকর হাসি', query: 'evil laugh' },
  { labelBn: 'চিৎকার', query: 'scream' },
  { labelBn: 'হাততালি', query: 'applause' },
  { labelBn: 'কাগজের শব্দ', query: 'paper turn' },
  { labelBn: 'ভিড়', query: 'crowd' },
];

export function isValidHttpsAudioUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && Boolean(u.hostname);
  } catch {
    return false;
  }
}

export function formatSfxDuration(durationMs?: number): string {
  if (!durationMs || !Number.isFinite(durationMs) || durationMs <= 0) {
    return '--:--';
  }
  const totalSec = Math.max(1, Math.round(durationMs / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function toSfxReference(
  item: OpenverseSfxResult,
  options?: { slot?: string; cueId?: string }
): SfxReference {
  return {
    id: item.id,
    url: item.url,
    license: item.license || 'Openverse',
    credit: item.credit || `${item.creator || 'Unknown'} (${item.license || 'Openverse'})`,
    title: item.title,
    durationMs: item.durationMs,
    source: item.source,
    ...(options?.slot ? { slot: options.slot } : {}),
    ...(options?.cueId ? { cueId: options.cueId } : {}),
  };
}

function normalizeOpenversePayload(data: unknown): OpenverseSearchResponse {
  const obj = (data ?? {}) as {
    result_count?: number;
    resultCount?: number;
    page_count?: number;
    pageCount?: number;
    results?: Array<Record<string, unknown>>;
  };
  const rawList = Array.isArray(obj.results) ? obj.results : [];
  const results: OpenverseSfxResult[] = rawList
    .map((item): OpenverseSfxResult | null => {
      const id = typeof item.id === 'string' ? item.id : '';
      const url = typeof item.url === 'string' ? item.url : '';
      if (!id || !isValidHttpsAudioUrl(url)) return null;
      const title =
        typeof item.title === 'string' && item.title.trim()
          ? item.title.trim()
          : 'Untitled SFX';
      const creator = typeof item.creator === 'string' ? item.creator.trim() : '';
      const licenseRaw =
        typeof item.license === 'string' ? item.license.trim() : '';
      const licenseVersion =
        typeof item.license_version === 'string'
          ? item.license_version.trim()
          : '';
      const license = licenseRaw
        ? [licenseRaw.toUpperCase(), licenseVersion].filter(Boolean).join(' ')
        : 'Openverse';
      const source =
        typeof item.source === 'string' && item.source.trim()
          ? item.source.trim()
          : 'openverse';
      const rawCredit =
        typeof item.credit === 'string' && item.credit.trim()
          ? item.credit.trim()
          : typeof item.attribution === 'string' && item.attribution.trim()
            ? item.attribution.trim()
            : '';
      const credit =
        rawCredit ||
        `${creator || 'Unknown creator'} (${license}, ${source})`;
      const rawDuration =
        typeof item.durationMs === 'number'
          ? item.durationMs
          : typeof item.duration === 'number'
            ? item.duration
            : undefined;
      const durationMs =
        typeof rawDuration === 'number' && Number.isFinite(rawDuration)
          ? Math.max(0, Math.round(rawDuration))
          : undefined;
      return {
        id,
        title,
        url,
        creator,
        license,
        licenseUrl:
          typeof item.licenseUrl === 'string'
            ? item.licenseUrl
            : typeof item.license_url === 'string'
              ? item.license_url
              : undefined,
        credit,
        source,
        durationMs,
        filetype:
          typeof item.filetype === 'string' ? item.filetype : undefined,
        foreignLandingUrl:
          typeof item.foreignLandingUrl === 'string'
            ? item.foreignLandingUrl
            : typeof item.foreign_landing_url === 'string'
              ? item.foreign_landing_url
              : undefined,
      };
    })
    .filter((x): x is OpenverseSfxResult => x !== null);

  return {
    resultCount:
      typeof obj.resultCount === 'number'
        ? obj.resultCount
        : typeof obj.result_count === 'number'
          ? obj.result_count
          : results.length,
    pageCount:
      typeof obj.pageCount === 'number'
        ? obj.pageCount
        : typeof obj.page_count === 'number'
          ? obj.page_count
          : 1,
    results,
  };
}

function resolveRateLimitError(): OpenverseError {
  return new OpenverseError(
    'Openverse-এর সার্চ সীমা শেষ হয়েছে (429)। কিছুক্ষণ পর আবার চেষ্টা করুন। এখন ক্যাশ করা SFX ব্যবহার করা হচ্ছে।',
    'rate_limited',
    429
  );
}

function resolveNetworkError(): OpenverseError {
  return new OpenverseError(
    'ইন্টারনেট সংযোগ নেই বা Openverse সার্ভার পাওয়া যায়নি। ক্যাশ করা অফলাইন SFX ব্যবহার করা হচ্ছে।',
    'network'
  );
}

/**
 * Searches Openverse audio API with category=sound_effect.
 * - On Android native: uses CapacitorHttp directly to avoid WebView CORS blocks.
 * - On web: tries local /api/openverse/search proxy first, then direct fetch.
 */
export async function searchOpenverseSfx(
  query: string,
  page = 1,
  pageSize = 15
): Promise<OpenverseSearchResponse> {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    return { resultCount: 0, pageCount: 0, results: [] };
  }

  const params = {
    q: cleanQuery,
    category: 'sound_effect',
    page: String(Math.max(1, page)),
    page_size: String(Math.max(1, Math.min(20, pageSize))),
  };

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw resolveNetworkError();
  }

  // Android native: CapacitorHttp bypasses WebView CORS/CSP restrictions
  if (Capacitor.isNativePlatform()) {
    try {
      const resp = await CapacitorHttp.get({
        url: OPENVERSE_AUDIO_ENDPOINT,
        params,
        headers: {
          Accept: 'application/json',
        },
        connectTimeout: 12000,
        readTimeout: 15000,
      });

      if (resp.status === 429) {
        throw resolveRateLimitError();
      }
      if (resp.status >= 400) {
        throw new OpenverseError(
          `Openverse সার্চে সমস্যা হয়েছে (${resp.status})। ক্যাশ করা SFX ব্যবহার করা হচ্ছে।`,
          'http',
          resp.status
        );
      }
      const payload =
        typeof resp.data === 'string' ? JSON.parse(resp.data) : resp.data;
      return normalizeOpenversePayload(payload);
    } catch (err) {
      if (err instanceof OpenverseError) throw err;
      throw resolveNetworkError();
    }
  }

  // Web: prefer server-side proxy to avoid CORS issues and get clean Bengali errors
  try {
    const proxyUrl = new URL('/api/openverse/search', window.location.origin);
    proxyUrl.searchParams.set('q', params.q);
    proxyUrl.searchParams.set('page', params.page);
    proxyUrl.searchParams.set('page_size', params.page_size);

    const res = await fetch(proxyUrl.toString(), {
      headers: getAppTokenHeaders({ Accept: 'application/json' }),
    });
    if (res.status === 429) {
      throw resolveRateLimitError();
    }
    if (res.ok) {
      const json = (await res.json()) as unknown;
      return normalizeOpenversePayload(json);
    }
    // Fall through to direct Openverse fetch only if proxy route itself is missing (404)
    if (res.status !== 404) {
      const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new OpenverseError(
        errBody?.error ||
          `Openverse থেকে ফলাফল পাওয়া যায়নি (${res.status})। ক্যাশ করা SFX ব্যবহার করা হচ্ছে।`,
        res.status === 504 ? 'timeout' : 'http',
        res.status
      );
    }
  } catch (err) {
    if (err instanceof OpenverseError) throw err;
    // Continue to direct Openverse fallback
  }

  // Direct fetch fallback for static web deployments
  try {
    const directUrl = new URL(OPENVERSE_AUDIO_ENDPOINT);
    Object.entries(params).forEach(([k, v]) => directUrl.searchParams.set(k, v));
    const res = await fetch(directUrl.toString(), {
      headers: { Accept: 'application/json' },
    });
    if (res.status === 429) {
      throw resolveRateLimitError();
    }
    if (!res.ok) {
      throw new OpenverseError(
        `Openverse সার্চে সমস্যা হয়েছে (${res.status})। ক্যাশ করা SFX ব্যবহার করা হচ্ছে।`,
        'http',
        res.status
      );
    }
    const json = (await res.json()) as unknown;
    return normalizeOpenversePayload(json);
  } catch (err) {
    if (err instanceof OpenverseError) throw err;
    throw resolveNetworkError();
  }
}

/**
 * Returns the best URL for streaming preview in an HTML <audio> tag.
 * On web, uses /api/openverse/audio proxy so CORS-restricted hosts still play cleanly.
 * On Android native, returns the direct HTTPS URL (and callers can also cache via CapacitorHttp).
 */
export function buildPreviewStreamUrl(sfxUrl: string): string {
  if (!isValidHttpsAudioUrl(sfxUrl)) return '';
  if (Capacitor.isNativePlatform()) {
    return sfxUrl;
  }
  return `/api/openverse/audio?url=${encodeURIComponent(sfxUrl)}`;
}
