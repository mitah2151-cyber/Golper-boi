import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import type { SfxReference } from '../data/madamTypes';
import { uint8ArrayToBase64 } from './audioStorage';
import { getAppTokenHeaders } from './appToken';
import {
  isValidHttpsAudioUrl,
  OpenverseError,
} from './openverseSfxService';

export interface CachedSfxEntry {
  id: string;
  url: string;
  license: string;
  credit: string;
  title: string;
  durationMs?: number;
  source?: string;
  filePath?: string; // Native path under Directory.Data
  mimeType: string;
  bytes: number;
  cachedAt: string;
}

export interface SfxNotice {
  message: string;
  code: 'rate_limited' | 'network' | 'http' | 'info';
  timestamp: number;
}

const SFX_CACHE_DIR = 'sfx_cache';
const SFX_CACHE_INDEX_KEY = 'golper_boi_sfx_cache_index_v1';
const SFX_BINDINGS_KEY = 'golper_boi_sfx_bindings_v1';
const WEB_IDB_NAME = 'golper_boi_sfx_cache_db';
const WEB_IDB_STORE = 'sfx_blobs';
const MAX_SFX_BYTES = 15 * 1024 * 1024;

type CacheListener = (entries: CachedSfxEntry[]) => void;
type NoticeListener = (notice: SfxNotice | null) => void;

const cacheListeners = new Set<CacheListener>();
const noticeListeners = new Set<NoticeListener>();
const objectUrlMemo = new Map<string, string>();
const inflightDownloads = new Map<string, Promise<string | null>>();

let latestNotice: SfxNotice | null = null;
let noticeClearTimer: number | null = null;

function sanitizeFileSegment(id: string): string {
  const clean = id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return clean || `sfx_${Date.now().toString(36)}`;
}

function guessExtension(url: string, mimeType: string): string {
  const lowerMime = (mimeType || '').toLowerCase();
  if (lowerMime.includes('wav')) return 'wav';
  if (lowerMime.includes('ogg')) return 'ogg';
  if (lowerMime.includes('flac')) return 'flac';
  if (lowerMime.includes('mp4') || lowerMime.includes('m4a')) return 'm4a';
  if (lowerMime.includes('mpeg') || lowerMime.includes('mp3')) return 'mp3';
  const match = url.split('?')[0].match(/\.(mp3|wav|ogg|m4a|flac)$/i);
  return match ? match[1].toLowerCase() : 'mp3';
}

function guessMimeFromExt(ext: string): string {
  switch (ext) {
    case 'wav':
      return 'audio/wav';
    case 'ogg':
      return 'audio/ogg';
    case 'flac':
      return 'audio/flac';
    case 'm4a':
      return 'audio/mp4';
    default:
      return 'audio/mpeg';
  }
}

function readCacheIndex(): Record<string, CachedSfxEntry> {
  try {
    const raw = localStorage.getItem(SFX_CACHE_INDEX_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, CachedSfxEntry>;
    }
  } catch {
    // Ignore corrupt index
  }
  return {};
}

function writeCacheIndex(map: Record<string, CachedSfxEntry>): void {
  const serialized = JSON.stringify(map);
  try {
    localStorage.setItem(SFX_CACHE_INDEX_KEY, serialized);
  } catch {
    // Ignore quota issues
  }
  void Preferences.set({ key: SFX_CACHE_INDEX_KEY, value: serialized }).catch(
    () => undefined
  );
  const list = Object.values(map).sort((a, b) =>
    (b.cachedAt || '').localeCompare(a.cachedAt || '')
  );
  cacheListeners.forEach((fn) => fn(list));
}

export async function hydrateSfxCacheMetadataAsync(): Promise<CachedSfxEntry[]> {
  let local = readCacheIndex();
  if (Object.keys(local).length === 0) {
    try {
      const pref = await Preferences.get({ key: SFX_CACHE_INDEX_KEY });
      if (pref.value) {
        const parsed = JSON.parse(pref.value) as Record<string, CachedSfxEntry>;
        if (parsed && typeof parsed === 'object') {
          local = parsed;
          try {
            localStorage.setItem(SFX_CACHE_INDEX_KEY, pref.value);
          } catch {
            // Ignore
          }
        }
      }
    } catch {
      // Ignore
    }
  }
  return Object.values(local).sort((a, b) =>
    (b.cachedAt || '').localeCompare(a.cachedAt || '')
  );
}

export function listCachedSfx(): CachedSfxEntry[] {
  return Object.values(readCacheIndex()).sort((a, b) =>
    (b.cachedAt || '').localeCompare(a.cachedAt || '')
  );
}

export function isSfxCached(sfxId: string): boolean {
  if (!sfxId) return false;
  return Boolean(readCacheIndex()[sfxId]);
}

export function getSfxCacheSummary(): { count: number; totalBytes: number } {
  const entries = listCachedSfx();
  const totalBytes = entries.reduce((sum, e) => sum + (e.bytes || 0), 0);
  return { count: entries.length, totalBytes };
}

export function subscribeSfxCache(listener: CacheListener): () => void {
  cacheListeners.add(listener);
  listener(listCachedSfx());
  return () => {
    cacheListeners.delete(listener);
  };
}

export function subscribeSfxNotice(listener: NoticeListener): () => void {
  noticeListeners.add(listener);
  listener(latestNotice);
  return () => {
    noticeListeners.delete(listener);
  };
}

export function emitSfxNotice(
  message: string,
  code: SfxNotice['code'] = 'info',
  autoClearMs = 6000
): void {
  latestNotice = { message, code, timestamp: Date.now() };
  noticeListeners.forEach((fn) => fn(latestNotice));
  if (noticeClearTimer !== null) {
    window.clearTimeout(noticeClearTimer);
    noticeClearTimer = null;
  }
  if (autoClearMs > 0) {
    noticeClearTimer = window.setTimeout(() => {
      latestNotice = null;
      noticeClearTimer = null;
      noticeListeners.forEach((fn) => fn(null));
    }, autoClearMs);
  }
}

export function clearSfxNotice(): void {
  if (noticeClearTimer !== null) {
    window.clearTimeout(noticeClearTimer);
    noticeClearTimer = null;
  }
  latestNotice = null;
  noticeListeners.forEach((fn) => fn(null));
}

// --- Slot Bindings (optional user-selected Openverse SFX for rain, thunder, door_knock, etc.) ---
export function getAllSlotBindings(): Record<string, SfxReference> {
  try {
    const raw = localStorage.getItem(SFX_BINDINGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, SfxReference>;
    }
  } catch {
    // Ignore
  }
  return {};
}

export function getSlotBinding(slot: string): SfxReference | null {
  return getAllSlotBindings()[slot] ?? null;
}

export function setSlotBinding(slot: string, ref: SfxReference | null): void {
  const current = getAllSlotBindings();
  if (ref) {
    current[slot] = { ...ref, slot };
  } else {
    delete current[slot];
  }
  const serialized = JSON.stringify(current);
  try {
    localStorage.setItem(SFX_BINDINGS_KEY, serialized);
  } catch {
    // Ignore
  }
  void Preferences.set({ key: SFX_BINDINGS_KEY, value: serialized }).catch(
    () => undefined
  );
}

// --- Web IndexedDB Helpers (for browser offline caching) ---
function openWebSfxDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(WEB_IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(WEB_IDB_STORE)) {
        db.createObjectStore(WEB_IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open SFX DB'));
  });
}

async function saveWebSfxBlob(id: string, blob: Blob): Promise<void> {
  const db = await openWebSfxDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(WEB_IDB_STORE, 'readwrite');
    tx.objectStore(WEB_IDB_STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save SFX blob'));
  });
  db.close();
}

async function loadWebSfxBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openWebSfxDb();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(WEB_IDB_STORE, 'readonly');
      const req = tx.objectStore(WEB_IDB_STORE).get(id);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Read failed'));
    });
    db.close();
    return blob;
  } catch {
    return null;
  }
}

async function deleteWebSfxBlob(id: string): Promise<void> {
  try {
    const db = await openWebSfxDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(WEB_IDB_STORE, 'readwrite');
      tx.objectStore(WEB_IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Delete failed'));
    });
    db.close();
  } catch {
    // Ignore
  }
}

async function clearWebSfxBlobs(): Promise<void> {
  try {
    const db = await openWebSfxDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(WEB_IDB_STORE, 'readwrite');
      tx.objectStore(WEB_IDB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Clear failed'));
    });
    db.close();
  } catch {
    // Ignore
  }
}

function stripDataUrlPrefix(input: string): string {
  const commaIdx = input.indexOf(',');
  return input.startsWith('data:') && commaIdx !== -1
    ? input.slice(commaIdx + 1)
    : input;
}

function estimateBase64Bytes(base64: string): number {
  const clean = stripDataUrlPrefix(base64);
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const clean = stripDataUrlPrefix(base64);
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
}

function getHeaderValue(
  headers: Record<string, string> | undefined,
  key: string
): string {
  if (!headers) return '';
  const target = key.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) return String(v ?? '');
  }
  return '';
}

/**
 * Resolves a playable URL for an already-cached SFX from Directory.Data (Android)
 * or IndexedDB (Web). Returns null if not cached or file missing.
 */
export async function getCachedSfxPlayableUrl(sfxId: string): Promise<string | null> {
  if (!sfxId) return null;
  const cachedMemo = objectUrlMemo.get(sfxId);
  if (cachedMemo) return cachedMemo;

  const entry = readCacheIndex()[sfxId];
  if (!entry) return null;

  if (Capacitor.isNativePlatform() && entry.filePath) {
    try {
      const uriRes = await Filesystem.getUri({
        directory: Directory.Data,
        path: entry.filePath,
      });
      if (uriRes.uri) {
        const playable = Capacitor.convertFileSrc(uriRes.uri);
        objectUrlMemo.set(sfxId, playable);
        return playable;
      }
    } catch {
      try {
        const readRes = await Filesystem.readFile({
          directory: Directory.Data,
          path: entry.filePath,
        });
        if (typeof readRes.data === 'string' && readRes.data.length > 0) {
          const url = URL.createObjectURL(base64ToBlob(readRes.data, entry.mimeType));
          objectUrlMemo.set(sfxId, url);
          return url;
        }
      } catch {
        // File vanished from disk — prune stale index record
        const map = readCacheIndex();
        delete map[sfxId];
        writeCacheIndex(map);
        return null;
      }
    }
  }

  const blob = await loadWebSfxBlob(sfxId);
  if (blob) {
    const url = URL.createObjectURL(blob);
    objectUrlMemo.set(sfxId, url);
    return url;
  }

  return null;
}

/**
 * Downloads an SFX file from Openverse using CapacitorHttp on Android (or proxy/fetch on web)
 * and caches it permanently inside Directory.Data (Android) or IndexedDB (web).
 */
async function downloadAndCacheSfx(ref: SfxReference): Promise<string> {
  if (!isValidHttpsAudioUrl(ref.url)) {
    throw new OpenverseError('অবৈধ SFX লিংক।', 'invalid');
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new OpenverseError(
      'ইন্টারনেট সংযোগ নেই। ক্যাশ করা অফলাইন SFX ব্যবহার করা হচ্ছে।',
      'network'
    );
  }

  let base64Data = '';
  let bytesLength = 0;
  let mimeType = 'audio/mpeg';
  let webBlob: Blob | null = null;

  if (Capacitor.isNativePlatform()) {
    try {
      const resp = await CapacitorHttp.get({
        url: ref.url,
        responseType: 'blob',
        headers: {
          Accept: 'audio/*,*/*;q=0.8',
        },
        connectTimeout: 15000,
        readTimeout: 25000,
      });

      if (resp.status === 429) {
        throw new OpenverseError(
          'Openverse ডাউনলোড সীমা শেষ হয়েছে (429)। ক্যাশ করা SFX ব্যবহার করা হচ্ছে।',
          'rate_limited',
          429
        );
      }
      if (resp.status >= 400) {
        throw new OpenverseError(
          `SFX ডাউনলোড ব্যর্থ হয়েছে (${resp.status})।`,
          'http',
          resp.status
        );
      }

      const ct = getHeaderValue(resp.headers, 'content-type').toLowerCase();
      if (ct && !ct.includes('octet-stream') && ct.startsWith('audio/')) {
        mimeType = ct.split(';')[0].trim();
      } else {
        mimeType = guessMimeFromExt(guessExtension(ref.url, ct));
      }

      if (typeof resp.data === 'string' && resp.data.length > 0) {
        base64Data = stripDataUrlPrefix(resp.data);
        bytesLength = estimateBase64Bytes(base64Data);
      } else if (resp.data instanceof Blob) {
        const buf = await resp.data.arrayBuffer();
        const u8 = new Uint8Array(buf);
        bytesLength = u8.byteLength;
        base64Data = uint8ArrayToBase64(u8);
      } else if (resp.data instanceof ArrayBuffer) {
        const u8 = new Uint8Array(resp.data);
        bytesLength = u8.byteLength;
        base64Data = uint8ArrayToBase64(u8);
      } else {
        throw new OpenverseError('SFX অডিও ডেটা পড়া যায়নি।', 'http');
      }
    } catch (err) {
      if (err instanceof OpenverseError) throw err;
      throw new OpenverseError(
        'ইন্টারনেট সংযোগে সমস্যা বা সার্ভার অনুরোধ আটকে গেছে। ক্যাশ করা SFX ব্যবহার করা হচ্ছে।',
        'network'
      );
    }

    if (bytesLength > MAX_SFX_BYTES) {
      throw new OpenverseError('SFX ফাইলটি অনেক বড় (সর্বোচ্চ ১৫ MB)।', 'invalid');
    }

    const ext = guessExtension(ref.url, mimeType);
    const filePath = `${SFX_CACHE_DIR}/${sanitizeFileSegment(ref.id)}.${ext}`;
    await Filesystem.writeFile({
      directory: Directory.Data,
      path: filePath,
      data: base64Data,
      recursive: true,
    });

    const entry: CachedSfxEntry = {
      id: ref.id,
      url: ref.url,
      license: ref.license,
      credit: ref.credit,
      title: ref.title || ref.id,
      durationMs: ref.durationMs,
      source: ref.source,
      filePath,
      mimeType,
      bytes: bytesLength,
      cachedAt: new Date().toISOString(),
    };
    const index = readCacheIndex();
    index[ref.id] = entry;
    writeCacheIndex(index);

    try {
      const uriRes = await Filesystem.getUri({
        directory: Directory.Data,
        path: filePath,
      });
      const playable = Capacitor.convertFileSrc(uriRes.uri);
      objectUrlMemo.set(ref.id, playable);
      return playable;
    } catch {
      const url = URL.createObjectURL(base64ToBlob(base64Data, mimeType));
      objectUrlMemo.set(ref.id, url);
      return url;
    }
  }

  // Web: download via safe server proxy first, then fallback to direct fetch
  let res: Response;
  try {
    res = await fetch(`/api/openverse/audio?url=${encodeURIComponent(ref.url)}`, {
      headers: getAppTokenHeaders(),
    });
    if (res.status === 404) {
      res = await fetch(ref.url);
    }
  } catch {
    throw new OpenverseError(
      'ইন্টারনেট সংযোগ নেই বা Openverse সার্ভার পাওয়া যায়নি। ক্যাশ করা SFX ব্যবহার করা হচ্ছে।',
      'network'
    );
  }

  if (res.status === 429) {
    throw new OpenverseError(
      'Openverse ডাউনলোড সীমা শেষ হয়েছে (429)। ক্যাশ করা SFX ব্যবহার করা হচ্ছে।',
      'rate_limited',
      429
    );
  }
  if (!res.ok) {
    throw new OpenverseError(
      `SFX ডাউনলোড করা যায়নি (${res.status})।`,
      'http',
      res.status
    );
  }

  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (ct && ct.startsWith('audio/')) {
    mimeType = ct.split(';')[0].trim();
  } else {
    mimeType = guessMimeFromExt(guessExtension(ref.url, ct));
  }

  webBlob = await res.blob();
  if (webBlob.size > MAX_SFX_BYTES) {
    throw new OpenverseError('SFX ফাইলটি অনেক বড় (সর্বোচ্চ ১৫ MB)।', 'invalid');
  }
  await saveWebSfxBlob(ref.id, webBlob);

  const entry: CachedSfxEntry = {
    id: ref.id,
    url: ref.url,
    license: ref.license,
    credit: ref.credit,
    title: ref.title || ref.id,
    durationMs: ref.durationMs,
    source: ref.source,
    mimeType,
    bytes: webBlob.size,
    cachedAt: new Date().toISOString(),
  };
  const index = readCacheIndex();
  index[ref.id] = entry;
  writeCacheIndex(index);

  const url = URL.createObjectURL(webBlob);
  objectUrlMemo.set(ref.id, url);
  return url;
}

/**
 * Ensures an SFX reference is cached locally (Directory.Data on Android, IndexedDB on Web)
 * and returns a playable URL. On 429 or network error, emits a clear Bengali notice and returns null
 * so the player gracefully falls back to another cached SFX or built-in WebAudio synth.
 */
export async function ensureSfxCachedAndGetUrl(
  ref: SfxReference,
  options?: { silent?: boolean }
): Promise<string | null> {
  const existing = await getCachedSfxPlayableUrl(ref.id);
  if (existing) return existing;

  const inflight = inflightDownloads.get(ref.id);
  if (inflight) return inflight;

  const job = downloadAndCacheSfx(ref)
    .then((url) => url)
    .catch((err) => {
      if (!options?.silent) {
        if (err instanceof OpenverseError) {
          emitSfxNotice(
            err.message,
            err.code === 'rate_limited'
              ? 'rate_limited'
              : err.code === 'network'
                ? 'network'
                : 'http'
          );
        } else {
          emitSfxNotice(
            'SFX ডাউনলোড করা যায়নি। ক্যাশ করা অফলাইন SFX ব্যবহার করা হচ্ছে।',
            'network'
          );
        }
      }
      return null;
    })
    .finally(() => {
      inflightDownloads.delete(ref.id);
    });

  inflightDownloads.set(ref.id, job);
  return job;
}

/**
 * Strict download helper for explicit UI buttons — throws OpenverseError with Bengali message.
 */
export async function downloadSfxExplicitly(ref: SfxReference): Promise<string> {
  const existing = await getCachedSfxPlayableUrl(ref.id);
  if (existing) return existing;
  return downloadAndCacheSfx(ref);
}

export async function deleteCachedSfx(sfxId: string): Promise<void> {
  const index = readCacheIndex();
  const entry = index[sfxId];
  if (!entry) return;

  const oldUrl = objectUrlMemo.get(sfxId);
  if (oldUrl && oldUrl.startsWith('blob:')) {
    URL.revokeObjectURL(oldUrl);
  }
  objectUrlMemo.delete(sfxId);

  if (Capacitor.isNativePlatform() && entry.filePath) {
    try {
      await Filesystem.deleteFile({
        directory: Directory.Data,
        path: entry.filePath,
      });
    } catch {
      // Ignore already missing file
    }
  } else {
    await deleteWebSfxBlob(sfxId);
  }

  delete index[sfxId];
  writeCacheIndex(index);
}

export async function clearAllCachedSfx(): Promise<void> {
  const index = readCacheIndex();
  for (const id of Object.keys(index)) {
    const oldUrl = objectUrlMemo.get(id);
    if (oldUrl && oldUrl.startsWith('blob:')) {
      URL.revokeObjectURL(oldUrl);
    }
  }
  objectUrlMemo.clear();

  if (Capacitor.isNativePlatform()) {
    try {
      await Filesystem.rmdir({
        directory: Directory.Data,
        path: SFX_CACHE_DIR,
        recursive: true,
      });
    } catch {
      // Ignore missing directory
    }
  } else {
    await clearWebSfxBlobs();
  }

  writeCacheIndex({});
}
