import { Capacitor, CapacitorHttp, type PluginListenerHandle } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import { applyBackupImport, inspectBackupZipFile } from './backupService';

// Public Google Drive folder (not a secret). Users can override it from Settings.
export const DEFAULT_LIBRARY_FOLDER_URL =
  'https://drive.google.com/drive/folders/1CEwnDHoXXK7LR_HKNup505Sg1jeHROQR';

const LIBRARY_FOLDER_PREF_KEY = 'golper_boi_public_library_url_v1';
const LIBRARY_DOWNLOADED_PREF_KEY = 'golper_boi_public_library_downloaded_v1';

const GOOGLE_ALLOWED_HOST_SUFFIXES = ['.google.com', '.googleusercontent.com'];
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const MAX_CONFIRM_RETRIES = 2;

export interface PublicLibraryFile {
  id: string;
  name: string;
  size: number | null;
  modifiedTime: string | null;
  mimeType: string | null;
}

export interface DownloadedLibraryRecord {
  fileId: string;
  name: string;
  size: number | null;
  modifiedTime: string | null;
  downloadedAt: string;
}

export type LibraryFileStatus = 'new' | 'downloaded' | 'update';

export interface LibraryListResult {
  folderId: string;
  files: PublicLibraryFile[];
  source: 'api' | 'embedded';
}

export class PublicLibraryError extends Error {
  code:
    | 'invalid_url'
    | 'not_public'
    | 'not_found'
    | 'quota_exceeded'
    | 'cors_blocked'
    | 'list_failed'
    | 'invalid_zip'
    | 'network_error';
  showDirectFileInput: boolean;

  constructor(
    message: string,
    code: PublicLibraryError['code'],
    showDirectFileInput = false
  ) {
    super(message);
    this.name = 'PublicLibraryError';
    this.code = code;
    this.showDirectFileInput = showDirectFileInput;
  }
}

type PrefListener = (url: string) => void;
const prefListeners = new Set<PrefListener>();

export function subscribeLibraryFolderUrl(listener: PrefListener): () => void {
  prefListeners.add(listener);
  return () => {
    prefListeners.delete(listener);
  };
}

function getGoogleApiKey(): string {
  const raw = (import.meta.env?.VITE_GOOGLE_API_KEY as string | undefined) ?? '';
  return raw.trim();
}

function isAllowedGoogleHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return GOOGLE_ALLOWED_HOST_SUFFIXES.some(
      (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
    );
  } catch {
    return false;
  }
}

async function readPref(key: string): Promise<string | null> {
  try {
    const { value } = await Preferences.get({ key });
    if (value !== null && value !== undefined) return value;
  } catch {
    // Fall back to localStorage in restricted web contexts
  }
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

async function writePref(key: string, value: string): Promise<void> {
  try {
    await Preferences.set({ key, value });
  } catch {
    // Fall back to localStorage
  }
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore quota errors
  }
}

async function removePref(key: string): Promise<void> {
  try {
    await Preferences.remove({ key });
  } catch {
    // Ignore
  }
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export async function loadLibraryFolderUrl(): Promise<string> {
  const saved = (await readPref(LIBRARY_FOLDER_PREF_KEY))?.trim();
  if (saved && parseDriveFolderId(saved)) {
    return saved;
  }
  return DEFAULT_LIBRARY_FOLDER_URL;
}

export async function saveLibraryFolderUrl(url: string): Promise<string> {
  const trimmed = url.trim();
  if (!trimmed || trimmed === DEFAULT_LIBRARY_FOLDER_URL) {
    await removePref(LIBRARY_FOLDER_PREF_KEY);
    prefListeners.forEach((fn) => fn(DEFAULT_LIBRARY_FOLDER_URL));
    return DEFAULT_LIBRARY_FOLDER_URL;
  }
  if (!parseDriveFolderId(trimmed)) {
    throw new PublicLibraryError(
      'সঠিক Google Drive ফোল্ডার লিংক দিন (যেমন https://drive.google.com/drive/folders/...)।',
      'invalid_url'
    );
  }
  await writePref(LIBRARY_FOLDER_PREF_KEY, trimmed);
  prefListeners.forEach((fn) => fn(trimmed));
  return trimmed;
}

export async function resetLibraryFolderUrl(): Promise<string> {
  await removePref(LIBRARY_FOLDER_PREF_KEY);
  prefListeners.forEach((fn) => fn(DEFAULT_LIBRARY_FOLDER_URL));
  return DEFAULT_LIBRARY_FOLDER_URL;
}

export async function loadDownloadedLibraryMap(): Promise<
  Record<string, DownloadedLibraryRecord>
> {
  const raw = await readPref(LIBRARY_DOWNLOADED_PREF_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, DownloadedLibraryRecord>;
  } catch {
    return {};
  }
}

export async function markLibraryFileDownloaded(
  file: PublicLibraryFile
): Promise<Record<string, DownloadedLibraryRecord>> {
  const current = await loadDownloadedLibraryMap();
  current[file.id] = {
    fileId: file.id,
    name: file.name,
    size: file.size,
    modifiedTime: file.modifiedTime,
    downloadedAt: new Date().toISOString(),
  };
  await writePref(LIBRARY_DOWNLOADED_PREF_KEY, JSON.stringify(current));
  return current;
}

export function getLibraryFileStatus(
  file: PublicLibraryFile,
  downloadedMap: Record<string, DownloadedLibraryRecord>
): LibraryFileStatus {
  const prev = downloadedMap[file.id];
  if (!prev) return 'new';
  if (file.modifiedTime && prev.modifiedTime) {
    return file.modifiedTime !== prev.modifiedTime ? 'update' : 'downloaded';
  }
  if (file.size !== null && prev.size !== null) {
    return file.size !== prev.size ? 'update' : 'downloaded';
  }
  return 'downloaded';
}

export function parseDriveFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (folderMatch) return folderMatch[1];
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (idParamMatch) return idParamMatch[1];
  if (/^[a-zA-Z0-9_-]{15,}$/.test(trimmed)) return trimmed;
  return null;
}

export function parseDriveFileId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const fileMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  if (fileMatch) return fileMatch[1];
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (idParamMatch) return idParamMatch[1];
  if (/^[a-zA-Z0-9_-]{15,}$/.test(trimmed)) return trimmed;
  return null;
}

function toBengaliDigitsStr(str: string): string {
  const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return str.replace(/\d/g, (d) => map[Number(d)] ?? d);
}

export function formatBytesMb(bytes: number | null, isEn = false): string {
  if (bytes === null || !Number.isFinite(bytes) || bytes <= 0) return '—';
  const mb = bytes / (1024 * 1024);
  const formatted = mb >= 10 ? mb.toFixed(1) : mb >= 0.1 ? mb.toFixed(2) : '< 0.1';
  return isEn ? `${formatted} MB` : `${toBengaliDigitsStr(formatted)} MB`;
}

export function formatModifiedDate(iso: string | null, isEn = false): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso.trim();
  }
  try {
    return date.toLocaleDateString(isEn ? 'en-US' : 'bn-BD', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function isZipFileEntry(name: string, mimeType: string | null): boolean {
  const lowerName = name.trim().toLowerCase();
  const lowerMime = (mimeType ?? '').toLowerCase();
  return (
    lowerName.endsWith('.zip') ||
    lowerMime === 'application/zip' ||
    lowerMime === 'application/x-zip-compressed'
  );
}

function isGoogleSignInHtml(html: string): boolean {
  const lower = html.toLowerCase();
  return (
    lower.includes('accounts.google.com/servicelogin') ||
    lower.includes('servicelogin') ||
    (lower.includes('accounts.google.com') &&
      (lower.includes('sign in') || lower.includes('identifierid')))
  );
}

function isGoogleQuotaHtml(html: string): boolean {
  const lower = html.toLowerCase();
  return (
    lower.includes('too many users have viewed or downloaded') ||
    lower.includes('quota exceeded') ||
    lower.includes('download quota')
  );
}

function hasZipMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  return (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06) ||
      (bytes[2] === 0x07 && bytes[3] === 0x08))
  );
}

function decodeUtf8Prefix(bytes: Uint8Array, maxLen = 65536): string {
  const slice = bytes.length > maxLen ? bytes.subarray(0, maxLen) : bytes;
  return new TextDecoder('utf-8', { fatal: false }).decode(slice);
}

function parseEmbeddedFolderHtml(html: string): PublicLibraryFile[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const seen = new Set<string>();
  const files: PublicLibraryFile[] = [];

  const entries = Array.from(doc.querySelectorAll('.flip-entry'));
  if (entries.length > 0) {
    for (const entry of entries) {
      const linkEl = entry.querySelector('a[href]');
      const href = linkEl?.getAttribute('href') ?? '';
      const id = parseDriveFileId(href);
      if (!id || seen.has(id)) continue;

      const titleEl = entry.querySelector('.flip-entry-title');
      const name = (titleEl?.textContent || linkEl?.textContent || '').trim();
      if (!name || !isZipFileEntry(name, null)) continue;

      const modEl = entry.querySelector('.flip-entry-last-modified');
      const modText = (modEl?.textContent || '').trim() || null;

      seen.add(id);
      files.push({
        id,
        name,
        size: null,
        modifiedTime: modText,
        mimeType: 'application/zip',
      });
    }
  }

  // Fallback anchor scan if Drive changes embedded class names
  if (files.length === 0) {
    const anchors = Array.from(
      doc.querySelectorAll('a[href*="/file/d/"], a[href*="drive.google.com/open"]')
    );
    for (const anchor of anchors) {
      const href = anchor.getAttribute('href') ?? '';
      const id = parseDriveFileId(href);
      if (!id || seen.has(id)) continue;
      const name = (
        anchor.textContent ||
        anchor.getAttribute('aria-label') ||
        anchor.getAttribute('title') ||
        ''
      ).trim();
      if (!name || !isZipFileEntry(name, null)) continue;
      seen.add(id);
      files.push({
        id,
        name,
        size: null,
        modifiedTime: null,
        mimeType: 'application/zip',
      });
    }
  }

  return files;
}

function parseVirusScanConfirmUrl(html: string, fallbackFileId: string): string | null {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const form =
    doc.querySelector('#download-form') ??
    doc.querySelector('form[action*="download"]') ??
    doc.querySelector('form');

  const params = new URLSearchParams();
  let action = 'https://drive.usercontent.google.com/download';

  if (form) {
    const rawAction = (form.getAttribute('action') || '').trim();
    if (rawAction) {
      try {
        const resolved = new URL(rawAction, 'https://drive.usercontent.google.com/');
        if (!isAllowedGoogleHttpsUrl(resolved.toString())) {
          return null;
        }
        action = `${resolved.origin}${resolved.pathname}`;
        resolved.searchParams.forEach((val, key) => {
          params.set(key, val);
        });
      } catch {
        return null;
      }
    }

    const inputs = Array.from(form.querySelectorAll('input[type="hidden"][name]'));
    for (const input of inputs) {
      const name = input.getAttribute('name')?.trim();
      if (!name) continue;
      params.set(name, input.getAttribute('value') ?? '');
    }
  }

  // Fallback regex only for well-known confirmation hidden params if form markup differs
  if (!params.get('confirm')) {
    const confirmMatch = html.match(/name=["']confirm["']\s+value=["']([^"']+)["']/i);
    if (confirmMatch) params.set('confirm', confirmMatch[1]);
  }
  if (!params.get('uuid')) {
    const uuidMatch = html.match(/name=["']uuid["']\s+value=["']([^"']+)["']/i);
    if (uuidMatch) params.set('uuid', uuidMatch[1]);
  }

  if (!params.has('id')) {
    params.set('id', fallbackFileId);
  }
  if (!params.has('export')) {
    params.set('export', 'download');
  }
  if (!params.has('confirm')) {
    params.set('confirm', 't');
  }

  const candidate = `${action}?${params.toString()}`;
  return isAllowedGoogleHttpsUrl(candidate) ? candidate : null;
}

async function fetchTextCrossPlatform(
  url: string
): Promise<{ status: number; text: string }> {
  if (!isAllowedGoogleHttpsUrl(url)) {
    throw new PublicLibraryError(
      'অননুমোদিত Google Drive লিংক।',
      'invalid_url',
      true
    );
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await CapacitorHttp.get({
        url,
        responseType: 'text',
        headers: {
          'Cache-Control': 'no-cache',
          Pragma: 'no-cache',
        },
        connectTimeout: 20_000,
        readTimeout: 25_000,
      });
      const text =
        typeof res.data === 'string'
          ? res.data
          : res.data !== undefined
            ? JSON.stringify(res.data)
            : '';
      return { status: res.status, text };
    } catch {
      throw new PublicLibraryError(
        'নেটওয়ার্ক সমস্যার কারণে Google Drive-এ সংযোগ করা যায়নি। ইন্টারনেট পরীক্ষা করে আবার চেষ্টা করুন।',
        'network_error',
        true
      );
    }
  }

  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
    });
    const text = await res.text();
    return { status: res.status, text };
  } catch (err) {
    const isLikelyCors = err instanceof TypeError;
    if (isLikelyCors) {
      throw new PublicLibraryError(
        'ওয়েব ব্রাউজারে Google Drive-এর CORS বাধার কারণে তালিকা আনা যায়নি। Android অ্যাপে এটি সরাসরি কাজ করবে, অথবা নিচে একটা ZIP ফাইলের লিংক দিন।',
        'cors_blocked',
        true
      );
    }
    throw new PublicLibraryError(
      'নেটওয়ার্ক সমস্যার কারণে Google Drive-এ সংযোগ করা যায়নি।',
      'network_error',
      true
    );
  }
}

async function listViaDriveApi(
  folderId: string,
  apiKey: string
): Promise<PublicLibraryFile[]> {
  const allFiles: PublicLibraryFile[] = [];
  let pageToken = '';
  let safetyCounter = 0;

  while (safetyCounter < 20) {
    safetyCounter++;
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and trashed=false`,
      fields: 'nextPageToken,files(id,name,size,modifiedTime,mimeType)',
      pageSize: '200',
      key: apiKey,
    });
    if (pageToken) {
      params.set('pageToken', pageToken);
    }
    const url = `${DRIVE_API_BASE}/files?${params.toString()}`;
    const { status, text } = await fetchTextCrossPlatform(url);

    if (status === 403 || status === 401) {
      throw new PublicLibraryError(
        'ফোল্ডারটি পাবলিক নয় বা অ্যাক্সেস সীমিত (403)।',
        'not_public',
        true
      );
    }
    if (status === 404) {
      throw new PublicLibraryError(
        'ফোল্ডারটি পাওয়া যায়নি (404)। লিংকটি যাচাই করুন।',
        'not_found',
        true
      );
    }
    if (status < 200 || status >= 300) {
      throw new PublicLibraryError(
        'Drive তালিকা আনা যায়নি।',
        'list_failed',
        true
      );
    }

    let parsed: {
      nextPageToken?: string;
      files?: Array<{
        id?: string;
        name?: string;
        size?: string | number;
        modifiedTime?: string;
        mimeType?: string;
      }>;
    };
    try {
      parsed = JSON.parse(text) as typeof parsed;
    } catch {
      throw new PublicLibraryError(
        'Drive API থেকে সঠিক ডেটা পাওয়া যায়নি।',
        'list_failed',
        true
      );
    }

    for (const f of parsed.files ?? []) {
      const id = typeof f.id === 'string' ? f.id.trim() : '';
      const name = typeof f.name === 'string' ? f.name.trim() : '';
      const mimeType = typeof f.mimeType === 'string' ? f.mimeType : null;
      if (!id || !name || !isZipFileEntry(name, mimeType)) continue;
      const numericSize =
        f.size !== undefined && f.size !== null ? Number(f.size) : NaN;
      allFiles.push({
        id,
        name,
        size: Number.isFinite(numericSize) && numericSize >= 0 ? numericSize : null,
        modifiedTime: typeof f.modifiedTime === 'string' ? f.modifiedTime : null,
        mimeType,
      });
    }

    if (parsed.nextPageToken) {
      pageToken = parsed.nextPageToken;
    } else {
      break;
    }
  }

  return sortLibraryFiles(allFiles);
}

function sortLibraryFiles(files: PublicLibraryFile[]): PublicLibraryFile[] {
  return [...files].sort((a, b) => {
    if (a.modifiedTime && b.modifiedTime) {
      const ta = new Date(a.modifiedTime).getTime();
      const tb = new Date(b.modifiedTime).getTime();
      if (!Number.isNaN(ta) && !Number.isNaN(tb) && tb !== ta) {
        return tb - ta;
      }
    }
    return a.name.localeCompare(b.name, 'bn');
  });
}

async function listViaEmbeddedView(folderId: string): Promise<PublicLibraryFile[]> {
  const url = `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}&_t=${Date.now()}`;
  const { status, text } = await fetchTextCrossPlatform(url);

  if (status === 403 || status === 401) {
    throw new PublicLibraryError(
      'ফোল্ডারটি পাবলিক নয় বা অ্যাক্সেস অনুমতি নেই (403)।',
      'not_public',
      true
    );
  }
  if (status === 404) {
    throw new PublicLibraryError(
      'ফোল্ডারটি পাওয়া যায়নি (404)। লিংকটি আবার যাচাই করুন।',
      'not_found',
      true
    );
  }
  if (status < 200 || status >= 300) {
    throw new PublicLibraryError(
      'তালিকা আনা যায়নি; ফোল্ডার পাবলিক আছে কিনা দেখুন, অথবা একটা ফাইলের লিংক দিন',
      'list_failed',
      true
    );
  }
  if (isGoogleSignInHtml(text)) {
    throw new PublicLibraryError(
      'ফোল্ডারটি পাবলিক নয় (Google সাইন-ইন পাতা এসেছে)। ফোল্ডারটি "যেকোনো ব্যক্তি লিংকসহ দেখতে পারবেন" করে দিন।',
      'not_public',
      true
    );
  }

  const parsed = parseEmbeddedFolderHtml(text);
  if (parsed.length === 0) {
    // Distinguish genuine empty public folder vs unparseable Drive HTML
    const looksLikeFolderView =
      text.includes('flip-entries') || text.includes('flip-entry');
    if (!looksLikeFolderView) {
      throw new PublicLibraryError(
        'তালিকা আনা যায়নি; ফোল্ডার পাবলিক আছে কিনা দেখুন, অথবা একটা ফাইলের লিংক দিন',
        'list_failed',
        true
      );
    }
  }
  return sortLibraryFiles(parsed);
}

export async function listPublicLibraryFiles(
  folderUrlOrId: string
): Promise<LibraryListResult> {
  const folderId = parseDriveFolderId(folderUrlOrId);
  if (!folderId) {
    throw new PublicLibraryError(
      'সঠিক Google Drive ফোল্ডার লিংক নয়। (/folders/ID বা ?id=ID)',
      'invalid_url',
      true
    );
  }

  const apiKey = getGoogleApiKey();
  if (apiKey) {
    try {
      const files = await listViaDriveApi(folderId, apiKey);
      return { folderId, files, source: 'api' };
    } catch {
      // Silently fall back to embeddedfolderview per specification (never log/expose key)
    }
  }

  const files = await listViaEmbeddedView(folderId);
  return { folderId, files, source: 'embedded' };
}

function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.includes(',') ? base64.slice(base64.indexOf(',') + 1) : base64;
  const binary = atob(clean);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function downloadBytesNative(
  url: string,
  fileId: string,
  expectedSize: number | null,
  onProgress?: (loadedBytes: number, totalBytes: number | null, label: string) => void
): Promise<Uint8Array> {
  const tempPath = `public_lib_dl_${fileId}_${Date.now()}.bin`;
  let listener: PluginListenerHandle | null = null;

  try {
    listener = await Filesystem.addListener('progress', (ev) => {
      if (ev.url && url && !ev.url.includes(fileId) && ev.url !== url) return;
      const total = ev.contentLength > 0 ? ev.contentLength : expectedSize;
      onProgress?.(
        ev.bytes,
        total,
        total
          ? `ডাউনলোড হচ্ছে ${formatBytesMb(ev.bytes)} / ${formatBytesMb(total)}`
          : `ডাউনলোড হচ্ছে ${formatBytesMb(ev.bytes)}`
      );
    });

    await Filesystem.downloadFile({
      url,
      path: tempPath,
      directory: Directory.Cache,
      progress: true,
      recursive: true,
      connectTimeout: 25_000,
      readTimeout: 120_000,
    });

    const readRes = await Filesystem.readFile({
      path: tempPath,
      directory: Directory.Cache,
    });

    if (typeof readRes.data === 'string') {
      return base64ToUint8Array(readRes.data);
    }
    const buf = await readRes.data.arrayBuffer();
    return new Uint8Array(buf);
  } catch (err) {
    if (err instanceof PublicLibraryError) throw err;
    // Fallback to CapacitorHttp arraybuffer if downloadFile fails on specific redirect
    try {
      const res = await CapacitorHttp.get({
        url,
        responseType: 'arraybuffer',
        headers: { 'Cache-Control': 'no-cache' },
        connectTimeout: 25_000,
        readTimeout: 120_000,
      });
      if (res.status === 403 || res.status === 401) {
        throw new PublicLibraryError(
          'ফাইলটি পাবলিক নয় বা অ্যাক্সেস অনুমতি নেই (403)।',
          'not_public'
        );
      }
      if (res.status === 404) {
        throw new PublicLibraryError(
          'ফাইলটি Google Drive-এ পাওয়া যায়নি (404)।',
          'not_found'
        );
      }
      if (res.status === 429) {
        throw new PublicLibraryError(
          'এই ফাইলের ডাউনলোড কোটা আপাতত শেষ হয়ে গেছে। পরে আবার চেষ্টা করুন।',
          'quota_exceeded'
        );
      }
      if (res.status < 200 || res.status >= 300) {
        throw new PublicLibraryError(
          `ডাউনলোড ব্যর্থ হয়েছে (কোড ${res.status})।`,
          'network_error'
        );
      }
      if (typeof res.data === 'string') {
        return base64ToUint8Array(res.data);
      }
      if (res.data instanceof ArrayBuffer) {
        return new Uint8Array(res.data);
      }
      throw new PublicLibraryError('ফাইল ডেটা পড়া যায়নি।', 'invalid_zip');
    } catch (innerErr) {
      if (innerErr instanceof PublicLibraryError) throw innerErr;
      throw new PublicLibraryError(
        'নেটওয়ার্ক সমস্যার কারণে ফাইল ডাউনলোড করা যায়নি। ইন্টারনেট পরীক্ষা করে আবার চেষ্টা করুন।',
        'network_error'
      );
    }
  } finally {
    await listener?.remove().catch(() => undefined);
    await Filesystem.deleteFile({
      path: tempPath,
      directory: Directory.Cache,
    }).catch(() => undefined);
  }
}

async function downloadBytesWeb(
  url: string,
  expectedSize: number | null,
  onProgress?: (loadedBytes: number, totalBytes: number | null, label: string) => void
): Promise<{ status: number; contentType: string; bytes: Uint8Array }> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
    });
  } catch (err) {
    if (err instanceof TypeError) {
      throw new PublicLibraryError(
        'ওয়েব ব্রাউজারে Google Drive-এর CORS বাধার কারণে সরাসরি ডাউনলোড করা যায়নি। Android অ্যাপে চেষ্টা করুন অথবা ফাইলটি ব্রাউজার থেকে নামিয়ে "ইমপোর্ট" করুন।',
        'cors_blocked'
      );
    }
    throw new PublicLibraryError(
      'নেটওয়ার্ক সমস্যার কারণে ফাইল ডাউনলোড করা যায়নি।',
      'network_error'
    );
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const headerLen = Number(res.headers.get('content-length') || 0);
  const totalBytes = headerLen > 0 ? headerLen : expectedSize;

  if (!res.body) {
    const buf = new Uint8Array(await res.arrayBuffer());
    return { status: res.status, contentType, bytes: buf };
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  let lastReport = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      const now = Date.now();
      if (now - lastReport > 120) {
        lastReport = now;
        onProgress?.(
          loaded,
          totalBytes,
          totalBytes
            ? `ডাউনলোড হচ্ছে ${formatBytesMb(loaded)} / ${formatBytesMb(totalBytes)}`
            : `ডাউনলোড হচ্ছে ${formatBytesMb(loaded)}`
        );
      }
    }
  }

  const merged = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  onProgress?.(
    loaded,
    totalBytes ?? loaded,
    `ডাউনলোড সম্পন্ন (${formatBytesMb(loaded)})`
  );
  return { status: res.status, contentType, bytes: merged };
}

async function fetchDriveZipBytes(
  file: PublicLibraryFile,
  onProgress?: (loadedBytes: number, totalBytes: number | null, label: string) => void
): Promise<Uint8Array> {
  const apiKey = getGoogleApiKey();
  const urlsToTry: string[] = [];

  if (apiKey) {
    urlsToTry.push(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(file.id)}?alt=media&key=${encodeURIComponent(apiKey)}`
    );
  }
  urlsToTry.push(
    `https://drive.usercontent.google.com/download?id=${encodeURIComponent(file.id)}&export=download&confirm=t`
  );

  let lastError: PublicLibraryError | null = null;

  for (const initialUrl of urlsToTry) {
    let currentUrl = initialUrl;
    for (let attempt = 0; attempt <= MAX_CONFIRM_RETRIES; attempt++) {
      if (!isAllowedGoogleHttpsUrl(currentUrl)) {
        throw new PublicLibraryError('অননুমোদিত ডাউনলোড লিংক।', 'invalid_url');
      }

      try {
        let bytes: Uint8Array;
        let status = 200;
        let contentType = '';

        if (Capacitor.isNativePlatform()) {
          bytes = await downloadBytesNative(currentUrl, file.id, file.size, onProgress);
        } else {
          const webRes = await downloadBytesWeb(currentUrl, file.size, onProgress);
          bytes = webRes.bytes;
          status = webRes.status;
          contentType = webRes.contentType;
        }

        if (status === 403 || status === 401) {
          throw new PublicLibraryError(
            'ফাইলটি পাবলিক নয় বা অ্যাক্সেস অনুমতি নেই (403)।',
            'not_public'
          );
        }
        if (status === 404) {
          throw new PublicLibraryError(
            'ফাইলটি Google Drive-এ পাওয়া যায়নি (404)।',
            'not_found'
          );
        }
        if (status === 429) {
          throw new PublicLibraryError(
            'এই ফাইলের ডাউনলোড কোটা আপাতত শেষ হয়ে গেছে। পরে আবার চেষ্টা করুন।',
            'quota_exceeded'
          );
        }

        if (hasZipMagicBytes(bytes)) {
          return bytes;
        }

        const htmlHead = decodeUtf8Prefix(bytes);
        const looksLikeHtml =
          contentType.includes('text/html') ||
          htmlHead.trimStart().startsWith('<') ||
          htmlHead.toLowerCase().includes('<html');

        if (looksLikeHtml) {
          if (isGoogleQuotaHtml(htmlHead)) {
            throw new PublicLibraryError(
              'এই ফাইলের ডাউনলোড কোটা আপাতত শেষ হয়ে গেছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।',
              'quota_exceeded'
            );
          }
          if (isGoogleSignInHtml(htmlHead)) {
            throw new PublicLibraryError(
              'ফাইলটি পাবলিক নয় (Google সাইন-ইন পাতা এসেছে)। ফাইলটি পাবলিক শেয়ার করে আবার চেষ্টা করুন।',
              'not_public'
            );
          }
          if (attempt < MAX_CONFIRM_RETRIES) {
            const confirmUrl = parseVirusScanConfirmUrl(htmlHead, file.id);
            if (confirmUrl && confirmUrl !== currentUrl) {
              currentUrl = confirmUrl;
              continue;
            }
          }
          throw new PublicLibraryError(
            'ফাইলটি ZIP হিসেবে নামেনি। ফাইলটি পাবলিক আছে কিনা দেখুন।',
            'invalid_zip'
          );
        }

        // JSON error body from Drive API
        if (contentType.includes('application/json') || htmlHead.trimStart().startsWith('{')) {
          if (htmlHead.toLowerCase().includes('quota') || htmlHead.toLowerCase().includes('rateLimit')) {
            throw new PublicLibraryError(
              'এই ফাইলের ডাউনলোড কোটা আপাতত শেষ হয়ে গেছে। পরে আবার চেষ্টা করুন।',
              'quota_exceeded'
            );
          }
          throw new PublicLibraryError(
            'ফাইলটি পাবলিক নয় বা Drive API থেকে নামানো যায়নি।',
            'not_public'
          );
        }

        throw new PublicLibraryError(
          'ফাইলটি সঠিক ZIP নয় বা ব্যাকআপ ফর্ম্যাট ভুল।',
          'invalid_zip'
        );
      } catch (err) {
        const libErr =
          err instanceof PublicLibraryError
            ? err
            : new PublicLibraryError(
                'নেটওয়ার্ক সমস্যার কারণে ডাউনলোড ব্যর্থ হয়েছে।',
                'network_error'
              );
        lastError = libErr;
        // Stop retrying if quota/not_found/cors; allow fallback from API URL to usercontent URL
        if (
          libErr.code === 'quota_exceeded' ||
          libErr.code === 'not_found' ||
          libErr.code === 'cors_blocked'
        ) {
          throw libErr;
        }
        break;
      }
    }
  }

  throw (
    lastError ??
    new PublicLibraryError(
      'ফাইলটি ডাউনলোড করা যায়নি। নেটওয়ার্ক ও ফাইল লিংক পরীক্ষা করুন।',
      'network_error'
    )
  );
}

export async function downloadAndImportLibraryZip(
  file: PublicLibraryFile,
  onProgress?: (percent: number, label: string) => void
): Promise<{
  importedStories: number;
  importedAudio: number;
  skippedStories: number;
  downloadedMap: Record<string, DownloadedLibraryRecord>;
}> {
  onProgress?.(2, `ডাউনলোড শুরু হচ্ছে: ${file.name}`);

  const bytes = await fetchDriveZipBytes(file, (loaded, total, label) => {
    const pct =
      total && total > 0
        ? Math.min(72, Math.max(5, Math.round((loaded / total) * 70)))
        : 35;
    onProgress?.(pct, label);
  });

  if (!hasZipMagicBytes(bytes)) {
    throw new PublicLibraryError(
      'ফাইলটি সঠিক ZIP নয় বা ব্যাকআপ ফর্ম্যাট ভুল।',
      'invalid_zip'
    );
  }

  const safeFileName = file.name.toLowerCase().endsWith('.zip')
    ? file.name
    : `${file.name}.zip`;
  const zipArrayBuffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  const zipFile = new File([zipArrayBuffer], safeFileName, {
    type: 'application/zip',
  });

  let inspection;
  try {
    inspection = await inspectBackupZipFile(zipFile, (pct, label) => {
      onProgress?.(72 + Math.round((pct / 100) * 10), label);
    });
  } catch (err) {
    throw new PublicLibraryError(
      err instanceof Error && err.message.trim()
        ? err.message
        : 'ফাইলটি সঠিক ZIP নয় বা ব্যাকআপ ফর্ম্যাট ভুল।',
      'invalid_zip'
    );
  }

  // Merge mode: never overwrite existing stories or existing audio clips
  const result = await applyBackupImport({
    inspection,
    duplicateStrategy: 'skip',
    onProgress: (pct, label) => {
      onProgress?.(82 + Math.round((pct / 100) * 18), label);
    },
  });

  const downloadedMap = await markLibraryFileDownloaded(file);
  onProgress?.(100, 'ইমপোর্ট সম্পন্ন হয়েছে');

  return {
    importedStories: result.importedStories,
    importedAudio: result.importedAudio,
    skippedStories: inspection.duplicateStories.length,
    downloadedMap,
  };
}
