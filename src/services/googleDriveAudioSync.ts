import type { AudioStory } from '../data/madamTypes';
import {
  extractAudioLangBucket,
  readSceneAudioBase64ForBackup,
  restoreSceneAudioFromBackup,
  uint8ArrayToBase64,
} from './audioStorage';
import {
  type AudioCacheRecord,
  getAllStories,
  inferAudioRecordMime,
  listAudioCacheRecords,
  saveStoryToDb,
} from './localDatabase';
import {
  clearGoogleAccessToken,
  getGoogleAccessToken,
} from './googleAuthService';

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const DRIVE_PREFS_KEY = 'golper_boi_gdrive_prefs_v1';
export const DRIVE_MANIFEST_FILENAME = 'golper_boi_manifest.json';
export const DRIVE_DEFAULT_FOLDER_NAME = 'GolperBoi-Audio';
export const DEFAULT_SHARED_DRIVE_FOLDER_ID = '1CEwnDHoXXK7LR_HKNup505Sg1jeHROQR';
export const DEFAULT_SHARED_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1CEwnDHoXXK7LR_HKNup505Sg1jeHROQR?usp=sharing';

const SENSITIVE_KEY_PATTERN =
  /(api[-_]?key|gemini[-_]?key|cartesia[-_]?key|secret|access[-_]?token|authorization|password)/i;

function stripSensitiveFields<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripSensitiveFields(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(k)) continue;
    out[k] = stripSensitiveFields(v);
  }
  return out as T;
}

export interface GoogleDrivePrefs {
  ownFolderId: string | null;
  ownFolderName: string | null;
  ownFolderLink: string | null;
  sharedFolderId: string | null;
  sharedFolderName: string | null;
  sharedFolderInput: string;
  activeSource: 'own' | 'shared';
  autoUploadEnabled: boolean;
  lastUploadAt: string | null;
  lastDownloadAt: string | null;
}

const DEFAULT_PREFS: GoogleDrivePrefs = {
  ownFolderId: null,
  ownFolderName: null,
  ownFolderLink: null,
  sharedFolderId: DEFAULT_SHARED_DRIVE_FOLDER_ID,
  sharedFolderName: null,
  sharedFolderInput: DEFAULT_SHARED_DRIVE_FOLDER_URL,
  activeSource: 'shared',
  autoUploadEnabled: true,
  lastUploadAt: null,
  lastDownloadAt: null,
};

export function loadGoogleDrivePrefs(): GoogleDrivePrefs {
  try {
    const raw = localStorage.getItem(DRIVE_PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<GoogleDrivePrefs>;
    const savedSharedId =
      typeof parsed.sharedFolderId === 'string' && parsed.sharedFolderId.trim()
        ? parsed.sharedFolderId.trim()
        : DEFAULT_SHARED_DRIVE_FOLDER_ID;
    const savedSharedInput =
      typeof parsed.sharedFolderInput === 'string' && parsed.sharedFolderInput.trim()
        ? parsed.sharedFolderInput.trim()
        : DEFAULT_SHARED_DRIVE_FOLDER_URL;
    return {
      ownFolderId: typeof parsed.ownFolderId === 'string' ? parsed.ownFolderId : null,
      ownFolderName:
        typeof parsed.ownFolderName === 'string' ? parsed.ownFolderName : null,
      ownFolderLink:
        typeof parsed.ownFolderLink === 'string' ? parsed.ownFolderLink : null,
      sharedFolderId: savedSharedId,
      sharedFolderName:
        typeof parsed.sharedFolderName === 'string' ? parsed.sharedFolderName : null,
      sharedFolderInput: savedSharedInput,
      activeSource: parsed.activeSource === 'own' ? 'own' : 'shared',
      autoUploadEnabled:
        typeof parsed.autoUploadEnabled === 'boolean'
          ? parsed.autoUploadEnabled
          : true,
      lastUploadAt:
        typeof parsed.lastUploadAt === 'string' ? parsed.lastUploadAt : null,
      lastDownloadAt:
        typeof parsed.lastDownloadAt === 'string' ? parsed.lastDownloadAt : null,
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveGoogleDrivePrefs(prefs: GoogleDrivePrefs): void {
  try {
    localStorage.setItem(DRIVE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage issues
  }
}

/**
 * Extracts a Google Drive folder ID from a full URL or raw ID string.
 */
export function parseGoogleDriveFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // https://drive.google.com/drive/folders/FOLDER_ID?usp=sharing
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (folderMatch) return folderMatch[1];

  // https://drive.google.com/open?id=FOLDER_ID or ?id=FOLDER_ID
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (idParamMatch) return idParamMatch[1];

  // Raw Drive folder ID
  if (/^[a-zA-Z0-9_-]{15,}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export class DriveApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
  }
}

async function driveFetch(
  url: string,
  token: string,
  init?: RequestInit
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    if (res.status === 401) {
      throw new DriveApiError(
        'Google Drive সেশনের মেয়াদ শেষ হয়েছে। আবার সাইন-ইন করুন।',
        401
      );
    }
    if (res.status === 403) {
      throw new DriveApiError(
        'এই ফোল্ডারে অ্যাক্সেস নেই। ফোল্ডারটি শেয়ার করা আছে কিনা দেখুন।',
        403
      );
    }
    if (res.status === 404) {
      throw new DriveApiError(
        'ড্রাইভ ফোল্ডার বা ফাইলটি পাওয়া যায়নি। লিংকটি আবার যাচাই করুন।',
        404
      );
    }
    let detail = '';
    try {
      const json = (await res.json()) as { error?: { message?: string } };
      detail = json?.error?.message ?? '';
    } catch {
      // Ignore parse errors
    }
    throw new DriveApiError(
      detail || `Google Drive ত্রুটি (${res.status})`,
      res.status
    );
  }
  return res;
}

export interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  webViewLink?: string;
  modifiedTime?: string;
}

export interface DriveManifestPayload {
  format: 'golper-boi-drive-manifest-v1';
  updatedAt: string;
  stories: AudioStory[];
  audioIndex: AudioCacheRecord[];
}

export interface RemoteStorySummary {
  storyId: string;
  title: string;
  remoteClipCount: number;
  remoteBytes: number;
  localClipCount: number;
  missingClipCount: number;
  fileIds: string[];
}

export interface DriveFolderSnapshot {
  folderId: string;
  folderName: string;
  folderLink: string | null;
  manifestFileId: string | null;
  files: DriveFileMeta[];
  manifest: DriveManifestPayload | null;
  stories: RemoteStorySummary[];
  totalRemoteClips: number;
  totalRemoteBytes: number;
  totalMissingOnDevice: number;
}

function makeDriveClipFileName(record: AudioCacheRecord): string {
  // Deterministic safe filename per sceneKey
  const cleanKey = record.sceneKey.replace(/[^a-zA-Z0-9._-]/g, '_');
  const cleanStory = record.storyId.replace(/[^a-zA-Z0-9._-]/g, '_');
  const ext =
    inferAudioRecordMime(record.filePath, record.mimeType) === 'audio/mpeg'
      ? 'mp3'
      : 'wav';
  return `clip__${cleanStory}__${cleanKey}.${ext}`;
}

export async function getDriveFolderInfo(
  token: string,
  folderId: string
): Promise<{ id: string; name: string; webViewLink: string | null }> {
  const url = `${DRIVE_API_BASE}/files/${encodeURIComponent(
    folderId
  )}?fields=id,name,mimeType,webViewLink&supportsAllDrives=true`;
  const res = await driveFetch(url, token);
  const data = (await res.json()) as DriveFileMeta;
  if (data.mimeType !== 'application/vnd.google-apps.folder') {
    throw new DriveApiError('দেওয়া লিংকটি কোনো Google Drive ফোল্ডার নয়।', 400);
  }
  return {
    id: data.id,
    name: data.name,
    webViewLink:
      data.webViewLink ?? `https://drive.google.com/drive/folders/${data.id}`,
  };
}

export async function ensureAppDriveFolder(
  token: string,
  preferredName = DRIVE_DEFAULT_FOLDER_NAME
): Promise<{ id: string; name: string; webViewLink: string }> {
  const escapedName = preferredName.replace(/'/g, "\\'");
  const q = `name = '${escapedName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
  const searchUrl = `${DRIVE_API_BASE}/files?q=${encodeURIComponent(
    q
  )}&fields=files(id,name,webViewLink)&pageSize=10`;
  const searchRes = await driveFetch(searchUrl, token);
  const searchJson = (await searchRes.json()) as { files?: DriveFileMeta[] };
  const existing = searchJson.files?.[0];
  if (existing) {
    return {
      id: existing.id,
      name: existing.name,
      webViewLink:
        existing.webViewLink ??
        `https://drive.google.com/drive/folders/${existing.id}`,
    };
  }

  const createRes = await driveFetch(
    `${DRIVE_API_BASE}/files?fields=id,name,webViewLink`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: preferredName,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    }
  );
  const created = (await createRes.json()) as DriveFileMeta;
  return {
    id: created.id,
    name: created.name,
    webViewLink:
      created.webViewLink ??
      `https://drive.google.com/drive/folders/${created.id}`,
  };
}

export async function listDriveFolderFiles(
  token: string,
  folderId: string
): Promise<DriveFileMeta[]> {
  const all: DriveFileMeta[] = [];
  let pageToken = '';
  do {
    const q = `'${folderId.replace(/'/g, "\\'")}' in parents and trashed = false`;
    const params = new URLSearchParams({
      q,
      fields: 'nextPageToken,files(id,name,mimeType,size,webViewLink,modifiedTime)',
      pageSize: '200',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
    });
    if (pageToken) params.set('pageToken', pageToken);
    const res = await driveFetch(
      `${DRIVE_API_BASE}/files?${params.toString()}`,
      token
    );
    const json = (await res.json()) as {
      files?: DriveFileMeta[];
      nextPageToken?: string;
    };
    if (Array.isArray(json.files)) {
      all.push(...json.files);
    }
    pageToken = json.nextPageToken ?? '';
  } while (pageToken);
  return all;
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

async function uploadMultipartFile(
  token: string,
  params: {
    existingFileId?: string;
    name: string;
    folderId: string;
    mimeType: string;
    contentBlob: Blob;
  }
): Promise<DriveFileMeta> {
  const metadata = params.existingFileId
    ? { name: params.name, mimeType: params.mimeType }
    : {
        name: params.name,
        mimeType: params.mimeType,
        parents: [params.folderId],
      };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json; charset=UTF-8' })
  );
  form.append('file', params.contentBlob);

  const method = params.existingFileId ? 'PATCH' : 'POST';
  const targetUrl = params.existingFileId
    ? `${DRIVE_UPLOAD_BASE}/files/${encodeURIComponent(
        params.existingFileId
      )}?uploadType=multipart&fields=id,name,mimeType,size`
    : `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size`;

  const res = await driveFetch(targetUrl, token, {
    method,
    body: form,
  });
  return (await res.json()) as DriveFileMeta;
}

export async function inspectDriveFolder(
  token: string,
  folderId: string
): Promise<DriveFolderSnapshot> {
  const info = await getDriveFolderInfo(token, folderId);
  const files = await listDriveFolderFiles(token, folderId);
  const manifestFile = files.find((f) => f.name === DRIVE_MANIFEST_FILENAME) ?? null;

  let manifest: DriveManifestPayload | null = null;
  if (manifestFile) {
    const res = await driveFetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(
        manifestFile.id
      )}?alt=media&supportsAllDrives=true`,
      token
    );
    const parsed = (await res.json()) as Partial<DriveManifestPayload>;
    if (parsed && Array.isArray(parsed.audioIndex)) {
      manifest = {
        format: 'golper-boi-drive-manifest-v1',
        updatedAt:
          typeof parsed.updatedAt === 'string'
            ? parsed.updatedAt
            : new Date().toISOString(),
        stories: Array.isArray(parsed.stories) ? parsed.stories : [],
        audioIndex: parsed.audioIndex,
      };
    }
  }

  const localRecords = await listAudioCacheRecords();
  const localKeySet = new Set(localRecords.map((r) => r.sceneKey));
  const filesByName = new Map(files.map((f) => [f.name, f]));
  const storyTitleById = new Map<string, string>();
  for (const s of manifest?.stories ?? []) {
    storyTitleById.set(s.id, s.title);
  }
  const localStories = await getAllStories();
  for (const s of localStories) {
    if (!storyTitleById.has(s.id)) storyTitleById.set(s.id, s.title);
  }

  const grouped = new Map<string, RemoteStorySummary>();
  let totalRemoteClips = 0;
  let totalRemoteBytes = 0;
  let totalMissingOnDevice = 0;

  for (const rec of manifest?.audioIndex ?? []) {
    const fname = makeDriveClipFileName(rec);
    const fmeta = filesByName.get(fname);
    if (!fmeta) continue;
    const bytes = Number.parseInt(fmeta.size ?? '', 10) || rec.sizeBytes || 0;
    const hasLocally = localKeySet.has(rec.sceneKey);

    let entry = grouped.get(rec.storyId);
    if (!entry) {
      entry = {
        storyId: rec.storyId,
        title: storyTitleById.get(rec.storyId) ?? rec.storyId,
        remoteClipCount: 0,
        remoteBytes: 0,
        localClipCount: 0,
        missingClipCount: 0,
        fileIds: [],
      };
      grouped.set(rec.storyId, entry);
    }
    entry.remoteClipCount += 1;
    entry.remoteBytes += bytes;
    entry.fileIds.push(fmeta.id);
    if (hasLocally) {
      entry.localClipCount += 1;
    } else {
      entry.missingClipCount += 1;
      totalMissingOnDevice += 1;
    }
    totalRemoteClips += 1;
    totalRemoteBytes += bytes;
  }

  return {
    folderId: info.id,
    folderName: info.name,
    folderLink: info.webViewLink,
    manifestFileId: manifestFile?.id ?? null,
    files,
    manifest,
    stories: Array.from(grouped.values()).sort((a, b) =>
      a.title.localeCompare(b.title, 'bn')
    ),
    totalRemoteClips,
    totalRemoteBytes,
    totalMissingOnDevice,
  };
}

export interface DriveUploadResult {
  uploadedClips: number;
  skippedClips: number;
  totalLocalClips: number;
  folderId: string;
  folderLink: string;
}

export async function uploadLocalAudioToDrive(
  token: string,
  folderId: string,
  options?: {
    onlyStoryId?: string;
    onProgress?: (done: number, total: number, label: string) => void;
  }
): Promise<DriveUploadResult> {
  const existingFiles = await listDriveFolderFiles(token, folderId);
  const existingByName = new Map(existingFiles.map((f) => [f.name, f]));
  const manifestFile = existingByName.get(DRIVE_MANIFEST_FILENAME) ?? null;

  let remoteStories: AudioStory[] = [];
  let remoteAudioIndex: AudioCacheRecord[] = [];
  if (manifestFile) {
    try {
      const mRes = await driveFetch(
        `${DRIVE_API_BASE}/files/${encodeURIComponent(manifestFile.id)}?alt=media`,
        token
      );
      const parsed = (await mRes.json()) as Partial<DriveManifestPayload>;
      if (Array.isArray(parsed.stories)) remoteStories = parsed.stories;
      if (Array.isArray(parsed.audioIndex)) remoteAudioIndex = parsed.audioIndex;
    } catch {
      // Proceed cleanly with local manifest if unreadable
    }
  }

  const allLocalStories = await getAllStories();
  const allLocalRecords = await listAudioCacheRecords();
  const targetRecords = options?.onlyStoryId
    ? allLocalRecords.filter((r) => r.storyId === options.onlyStoryId)
    : allLocalRecords;

  const remoteBlockKeySet = new Set(
    remoteAudioIndex.map((r) =>
      makeBlockIdentityKey(r.storyId, r.trackId, r.blockIndex, r.sceneKey)
    )
  );
  const seenBatchBlockKeys = new Set<string>();
  const toUpload: AudioCacheRecord[] = [];
  for (const rec of targetRecords) {
    const fileName = makeDriveClipFileName(rec);
    const blockKey = makeBlockIdentityKey(
      rec.storyId,
      rec.trackId,
      rec.blockIndex,
      rec.sceneKey
    );
    if (
      existingByName.has(fileName) ||
      remoteBlockKeySet.has(blockKey) ||
      seenBatchBlockKeys.has(blockKey)
    ) {
      continue;
    }
    seenBatchBlockKeys.add(blockKey);
    toUpload.push(rec);
  }
  const skippedClips = targetRecords.length - toUpload.length;

  let uploadedClips = 0;
  const newlyUploadedRecords: AudioCacheRecord[] = [];

  for (let i = 0; i < toUpload.length; i++) {
    const rec = toUpload[i];
    options?.onProgress?.(
      i,
      toUpload.length,
      `ড্রাইভে আপলোড হচ্ছে (${i + 1}/${toUpload.length})`
    );
    const base64 = await readSceneAudioBase64ForBackup(rec.filePath);
    if (!base64) continue;
    const mime = inferAudioRecordMime(rec.filePath, rec.mimeType);
    const blob = base64ToBlob(base64, mime);
    await uploadMultipartFile(token, {
      name: makeDriveClipFileName(rec),
      folderId,
      mimeType: mime,
      contentBlob: blob,
    });
    newlyUploadedRecords.push(rec);
    recordUploadedInDriveCache(folderId, rec);
    uploadedClips += 1;
  }

  // Merge stories and audio index cleanly without dropping existing Drive records
  const mergedStoryMap = new Map<string, AudioStory>();
  for (const s of remoteStories) mergedStoryMap.set(s.id, stripSensitiveFields(s));
  for (const s of allLocalStories) {
    if (
      targetRecords.some((r) => r.storyId === s.id) ||
      remoteAudioIndex.some((r) => r.storyId === s.id)
    ) {
      mergedStoryMap.set(s.id, stripSensitiveFields(s));
    }
  }

  const mergedIndexMap = new Map<string, AudioCacheRecord>();
  for (const r of remoteAudioIndex) mergedIndexMap.set(r.sceneKey, r);
  for (const r of targetRecords) {
    if (
      existingByName.has(makeDriveClipFileName(r)) ||
      newlyUploadedRecords.some((nr) => nr.sceneKey === r.sceneKey)
    ) {
      mergedIndexMap.set(r.sceneKey, r);
    }
  }

  const payload: DriveManifestPayload = {
    format: 'golper-boi-drive-manifest-v1',
    updatedAt: new Date().toISOString(),
    stories: Array.from(mergedStoryMap.values()),
    audioIndex: Array.from(mergedIndexMap.values()),
  };

  options?.onProgress?.(
    toUpload.length,
    Math.max(1, toUpload.length),
    'তালিকা আপডেট হচ্ছে...'
  );
  await uploadMultipartFile(token, {
    existingFileId: manifestFile?.id,
    name: DRIVE_MANIFEST_FILENAME,
    folderId,
    mimeType: 'application/json',
    contentBlob: new Blob([JSON.stringify(payload)], {
      type: 'application/json; charset=UTF-8',
    }),
  });

  const info = await getDriveFolderInfo(token, folderId);
  return {
    uploadedClips,
    skippedClips,
    totalLocalClips: targetRecords.length,
    folderId,
    folderLink: info.webViewLink ?? `https://drive.google.com/drive/folders/${folderId}`,
  };
}

export interface DriveDownloadResult {
  downloadedClips: number;
  skippedClips: number;
  restoredStories: number;
  missingFiles: number;
}

export async function downloadRemoteAudioFromDrive(
  token: string,
  folderId: string,
  options?: {
    onlyStoryId?: string;
    onProgress?: (done: number, total: number, label: string) => void;
  }
): Promise<DriveDownloadResult> {
  const snapshot = await inspectDriveFolder(token, folderId);
  if (!snapshot.manifest) {
    throw new DriveApiError(
      'এই ফোল্ডারে এখনো কোনো গল্পের অডিও তালিকা পাওয়া যায়নি।',
      404
    );
  }

  const localStories = await getAllStories();
  const localStoryIdSet = new Set(localStories.map((s) => s.id));
  const localRecords = await listAudioCacheRecords();
  const localKeySet = new Set(localRecords.map((r) => r.sceneKey));
  const localBlockKeySet = new Set(
    localRecords.map((r) =>
      makeBlockIdentityKey(r.storyId, r.trackId, r.blockIndex, r.sceneKey)
    )
  );
  const filesByName = new Map(snapshot.files.map((f) => [f.name, f]));

  let restoredStories = 0;
  for (const story of snapshot.manifest.stories) {
    if (options?.onlyStoryId && story.id !== options.onlyStoryId) continue;
    if (!localStoryIdSet.has(story.id)) {
      await saveStoryToDb(stripSensitiveFields(story));
      localStoryIdSet.add(story.id);
      restoredStories += 1;
    }
  }

  const candidateRecords = options?.onlyStoryId
    ? snapshot.manifest.audioIndex.filter((r) => r.storyId === options.onlyStoryId)
    : snapshot.manifest.audioIndex;

  let skippedClips = 0;
  let missingFiles = 0;
  const toDownload: Array<{ record: AudioCacheRecord; file: DriveFileMeta }> = [];

  for (const rec of candidateRecords) {
    const blockKey = makeBlockIdentityKey(
      rec.storyId,
      rec.trackId,
      rec.blockIndex,
      rec.sceneKey
    );
    if (localKeySet.has(rec.sceneKey) || localBlockKeySet.has(blockKey)) {
      skippedClips += 1;
      continue;
    }
    const file = filesByName.get(makeDriveClipFileName(rec));
    if (!file) {
      missingFiles += 1;
      continue;
    }
    localBlockKeySet.add(blockKey);
    toDownload.push({ record: rec, file });
  }

  let downloadedClips = 0;
  for (let i = 0; i < toDownload.length; i++) {
    const { record, file } = toDownload[i];
    options?.onProgress?.(
      i,
      toDownload.length,
      `ড্রাইভ থেকে ডাউনলোড হচ্ছে (${i + 1}/${toDownload.length})`
    );
    const res = await driveFetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(
        file.id
      )}?alt=media&supportsAllDrives=true`,
      token
    );
    const buf = new Uint8Array(await res.arrayBuffer());
    const base64 = uint8ArrayToBase64(buf);
    const ok = await restoreSceneAudioFromBackup(record, base64);
    if (ok) {
      downloadedClips += 1;
    }
  }

  return {
    downloadedClips,
    skippedClips,
    restoredStories,
    missingFiles,
  };
}

export async function deleteDriveFiles(
  token: string,
  fileIds: string[],
  onProgress?: (done: number, total: number) => void
): Promise<number> {
  let deleted = 0;
  for (let i = 0; i < fileIds.length; i++) {
    onProgress?.(i, fileIds.length);
    await driveFetch(
      `${DRIVE_API_BASE}/files/${encodeURIComponent(fileIds[i])}`,
      token,
      { method: 'DELETE' }
    );
    deleted += 1;
  }
  return deleted;
}

// ---------------------------------------------------------------------------
// Non-blocking background auto-upload queue (generated audio -> Google Drive)
// ---------------------------------------------------------------------------

export interface DriveAutoUploadStatus {
  uploading: boolean;
  pendingCount: number;
  uploadedSessionCount: number;
  lastUploadedAt: string | null;
  lastError: string | null;
}

interface PendingAutoUploadItem {
  record: AudioCacheRecord;
  story: AudioStory;
  fallbackBase64: string;
  mimeType: string;
}

const DRIVE_UPLOADED_INDEX_KEY = 'golper_boi_gdrive_uploaded_keys_v1';

function makeBlockIdentityKey(
  storyId: string,
  trackId: string,
  blockIndex: number,
  sceneKey?: string
): string {
  return `${storyId}::${trackId}::${blockIndex}::${extractAudioLangBucket(sceneKey)}`;
}

function getActiveFolderKeyForDedup(): string | null {
  const prefs = loadGoogleDrivePrefs();
  if (prefs.activeSource === 'shared' && prefs.sharedFolderId) {
    return prefs.sharedFolderId;
  }
  return prefs.ownFolderId;
}

function readUploadedIndexMap(): Record<
  string,
  { sceneKeys: string[]; blockKeys: string[] }
> {
  try {
    const raw = localStorage.getItem(DRIVE_UPLOADED_INDEX_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function isAlreadyUploadedInLocalCache(
  folderId: string | null,
  record: AudioCacheRecord
): boolean {
  if (!folderId) return false;
  const entry = readUploadedIndexMap()[folderId];
  if (!entry) return false;
  const blockKey = makeBlockIdentityKey(
    record.storyId,
    record.trackId,
    record.blockIndex,
    record.sceneKey
  );
  return (
    (Array.isArray(entry.sceneKeys) && entry.sceneKeys.includes(record.sceneKey)) ||
    (Array.isArray(entry.blockKeys) && entry.blockKeys.includes(blockKey))
  );
}

function recordUploadedInDriveCache(
  folderId: string,
  record: AudioCacheRecord
): void {
  try {
    const map = readUploadedIndexMap();
    const prev = map[folderId] ?? { sceneKeys: [], blockKeys: [] };
    const sceneSet = new Set(Array.isArray(prev.sceneKeys) ? prev.sceneKeys : []);
    const blockSet = new Set(Array.isArray(prev.blockKeys) ? prev.blockKeys : []);
    sceneSet.add(record.sceneKey);
    blockSet.add(
      makeBlockIdentityKey(
        record.storyId,
        record.trackId,
        record.blockIndex,
        record.sceneKey
      )
    );
    map[folderId] = {
      sceneKeys: Array.from(sceneSet).slice(-2000),
      blockKeys: Array.from(blockSet).slice(-2000),
    };
    localStorage.setItem(DRIVE_UPLOADED_INDEX_KEY, JSON.stringify(map));
  } catch {
    // Non-fatal cache write failure
  }
}

const autoUploadQueue: PendingAutoUploadItem[] = [];
const queuedKeys = new Set<string>();
const queuedBlockKeys = new Set<string>();
const knownRemoteFileNamesByFolder = new Map<string, Set<string>>();
const knownRemoteBlockKeysByFolder = new Map<string, Set<string>>();
const pendingManifestRecordsByFolder = new Map<
  string,
  { stories: Map<string, AudioStory>; records: Map<string, AudioCacheRecord> }
>();

let autoUploadRunning = false;
let autoUploadUploadedCount = 0;
let autoUploadLastAt: string | null = null;
let autoUploadLastError: string | null = null;
let manifestFlushTimer: number | null = null;

type AutoUploadListener = (status: DriveAutoUploadStatus) => void;
const autoUploadListeners = new Set<AutoUploadListener>();

export function getDriveAutoUploadStatus(): DriveAutoUploadStatus {
  return {
    uploading: autoUploadRunning,
    pendingCount: autoUploadQueue.length,
    uploadedSessionCount: autoUploadUploadedCount,
    lastUploadedAt: autoUploadLastAt,
    lastError: autoUploadLastError,
  };
}

function emitAutoUploadStatus(): void {
  const snap = getDriveAutoUploadStatus();
  for (const fn of autoUploadListeners) {
    try {
      fn(snap);
    } catch {
      // Ignore subscriber error
    }
  }
}

export function subscribeDriveAutoUploadStatus(
  listener: AutoUploadListener
): () => void {
  autoUploadListeners.add(listener);
  listener(getDriveAutoUploadStatus());
  return () => {
    autoUploadListeners.delete(listener);
  };
}

async function resolveAutoUploadTargetFolderId(token: string): Promise<string> {
  const prefs = loadGoogleDrivePrefs();
  if (prefs.activeSource === 'shared' && prefs.sharedFolderId) {
    return prefs.sharedFolderId;
  }
  if (prefs.ownFolderId) {
    return prefs.ownFolderId;
  }
  const created = await ensureAppDriveFolder(token);
  saveGoogleDrivePrefs({
    ...prefs,
    ownFolderId: created.id,
    ownFolderName: created.name,
    ownFolderLink: created.webViewLink,
  });
  return created.id;
}

async function flushPendingAutoUploadManifest(folderId: string): Promise<void> {
  const pending = pendingManifestRecordsByFolder.get(folderId);
  if (!pending || pending.records.size === 0) return;

  const token = getGoogleAccessToken();
  if (!token) return;

  try {
    const files = await listDriveFolderFiles(token, folderId);
    const manifestFile =
      files.find((f) => f.name === DRIVE_MANIFEST_FILENAME) ?? null;

    let remoteStories: AudioStory[] = [];
    let remoteAudioIndex: AudioCacheRecord[] = [];
    if (manifestFile) {
      try {
        const mRes = await driveFetch(
          `${DRIVE_API_BASE}/files/${encodeURIComponent(
            manifestFile.id
          )}?alt=media&supportsAllDrives=true`,
          token
        );
        const parsed = (await mRes.json()) as Partial<DriveManifestPayload>;
        if (Array.isArray(parsed.stories)) remoteStories = parsed.stories;
        if (Array.isArray(parsed.audioIndex)) remoteAudioIndex = parsed.audioIndex;
      } catch {
        // Proceed cleanly with merged local records
      }
    }

    const mergedStories = new Map<string, AudioStory>();
    for (const s of remoteStories) mergedStories.set(s.id, stripSensitiveFields(s));
    for (const s of pending.stories.values()) {
      mergedStories.set(s.id, stripSensitiveFields(s));
    }

    const mergedIndex = new Map<string, AudioCacheRecord>();
    for (const r of remoteAudioIndex) mergedIndex.set(r.sceneKey, r);
    for (const r of pending.records.values()) mergedIndex.set(r.sceneKey, r);

    const payload: DriveManifestPayload = {
      format: 'golper-boi-drive-manifest-v1',
      updatedAt: new Date().toISOString(),
      stories: Array.from(mergedStories.values()),
      audioIndex: Array.from(mergedIndex.values()),
    };

    await uploadMultipartFile(token, {
      existingFileId: manifestFile?.id,
      name: DRIVE_MANIFEST_FILENAME,
      folderId,
      mimeType: 'application/json',
      contentBlob: new Blob([JSON.stringify(payload)], {
        type: 'application/json; charset=UTF-8',
      }),
    });

    pendingManifestRecordsByFolder.delete(folderId);
    const currentPrefs = loadGoogleDrivePrefs();
    saveGoogleDrivePrefs({ ...currentPrefs, lastUploadAt: payload.updatedAt });
  } catch (err) {
    if (err instanceof DriveApiError && err.status === 401) {
      clearGoogleAccessToken();
    }
    autoUploadLastError =
      err instanceof Error ? err.message : 'ড্রাইভ তালিকা আপডেট করা যায়নি।';
    emitAutoUploadStatus();
  }
}

function scheduleManifestFlush(folderId: string): void {
  if (manifestFlushTimer !== null) {
    window.clearTimeout(manifestFlushTimer);
  }
  manifestFlushTimer = window.setTimeout(() => {
    manifestFlushTimer = null;
    void flushPendingAutoUploadManifest(folderId);
  }, 1800);
}

async function processAutoUploadQueue(): Promise<void> {
  if (autoUploadRunning) return;
  autoUploadRunning = true;
  emitAutoUploadStatus();

  try {
    while (autoUploadQueue.length > 0) {
      const prefs = loadGoogleDrivePrefs();
      if (!prefs.autoUploadEnabled) {
        autoUploadQueue.length = 0;
        queuedKeys.clear();
        queuedBlockKeys.clear();
        break;
      }

      const token = getGoogleAccessToken();
      if (!token) {
        // Not signed in in this session — silently keep local offline copy only
        autoUploadQueue.length = 0;
        queuedKeys.clear();
        queuedBlockKeys.clear();
        break;
      }

      const item = autoUploadQueue.shift()!;
      const blockKey = makeBlockIdentityKey(
        item.record.storyId,
        item.record.trackId,
        item.record.blockIndex,
        item.record.sceneKey
      );
      queuedKeys.delete(item.record.sceneKey);
      queuedBlockKeys.delete(blockKey);
      emitAutoUploadStatus();

      try {
        const folderId = await resolveAutoUploadTargetFolderId(token);
        let knownFiles = knownRemoteFileNamesByFolder.get(folderId);
        let knownBlocks = knownRemoteBlockKeysByFolder.get(folderId);
        if (!knownFiles || !knownBlocks) {
          const remoteFiles = await listDriveFolderFiles(token, folderId);
          knownFiles = new Set(remoteFiles.map((f) => f.name));
          knownRemoteFileNamesByFolder.set(folderId, knownFiles);

          knownBlocks = new Set<string>();
          const manifestFile =
            remoteFiles.find((f) => f.name === DRIVE_MANIFEST_FILENAME) ?? null;
          if (manifestFile) {
            try {
              const mRes = await driveFetch(
                `${DRIVE_API_BASE}/files/${encodeURIComponent(
                  manifestFile.id
                )}?alt=media&supportsAllDrives=true`,
                token
              );
              const parsed = (await mRes.json()) as Partial<DriveManifestPayload>;
              if (Array.isArray(parsed.audioIndex)) {
                for (const r of parsed.audioIndex) {
                  knownBlocks.add(
                    makeBlockIdentityKey(
                      r.storyId,
                      r.trackId,
                      r.blockIndex,
                      r.sceneKey
                    )
                  );
                }
              }
            } catch {
              // Fall back cleanly to filename matching
            }
          }
          knownRemoteBlockKeysByFolder.set(folderId, knownBlocks);
        }

        const targetName = makeDriveClipFileName(item.record);
        const alreadyExistsRemotely =
          knownFiles.has(targetName) ||
          knownBlocks.has(blockKey) ||
          isAlreadyUploadedInLocalCache(folderId, item.record);

        if (!alreadyExistsRemotely) {
          const storedBase64 = await readSceneAudioBase64ForBackup(
            item.record.filePath
          );
          const base64ToSend = storedBase64 || item.fallbackBase64;
          const mime = inferAudioRecordMime(
            item.record.filePath,
            item.record.mimeType || item.mimeType
          );
          await uploadMultipartFile(token, {
            name: targetName,
            folderId,
            mimeType: mime,
            contentBlob: base64ToBlob(base64ToSend, mime),
          });
          knownFiles.add(targetName);
          knownBlocks.add(blockKey);
          recordUploadedInDriveCache(folderId, item.record);
          autoUploadUploadedCount += 1;
          autoUploadLastAt = new Date().toISOString();
          autoUploadLastError = null;

          let bucket = pendingManifestRecordsByFolder.get(folderId);
          if (!bucket) {
            bucket = { stories: new Map(), records: new Map() };
            pendingManifestRecordsByFolder.set(folderId, bucket);
          }
          bucket.stories.set(item.story.id, item.story);
          bucket.records.set(item.record.sceneKey, item.record);
          scheduleManifestFlush(folderId);
        } else {
          // Ensure local cache stays aligned without re-uploading or duplicating manifest entries
          recordUploadedInDriveCache(folderId, item.record);
        }
      } catch (err) {
        if (err instanceof DriveApiError && err.status === 401) {
          clearGoogleAccessToken();
          autoUploadLastError =
            'Google Drive সেশনের মেয়াদ শেষ। অটো আপলোডের জন্য আবার সাইন-ইন করুন।';
          autoUploadQueue.length = 0;
          queuedKeys.clear();
          queuedBlockKeys.clear();
          break;
        }
        if (err instanceof DriveApiError && err.status === 403) {
          autoUploadLastError =
            'এই শেয়ার্ড ফোল্ডারে অটো আপলোডের অনুমতি নেই (শুধু ডাউনলোড মোড)।';
          autoUploadQueue.length = 0;
          queuedKeys.clear();
          queuedBlockKeys.clear();
          break;
        }
        autoUploadLastError =
          err instanceof Error ? err.message : 'অটো আপলোড ব্যর্থ হয়েছে।';
      }
      emitAutoUploadStatus();
    }
  } finally {
    autoUploadRunning = false;
    emitAutoUploadStatus();
  }
}

/**
 * Safely enqueues a newly generated & offline-saved audio clip for background
 * upload to Google Drive. Never throws or blocks offline playback/generation.
 */
export function enqueueAutoUploadClipToDrive(
  record: AudioCacheRecord,
  story: AudioStory,
  fallbackBase64: string,
  mimeType = 'audio/wav'
): void {
  try {
    const prefs = loadGoogleDrivePrefs();
    if (!prefs.autoUploadEnabled) return;
    if (!getGoogleAccessToken()) return;
    const blockKey = makeBlockIdentityKey(
      record.storyId,
      record.trackId,
      record.blockIndex,
      record.sceneKey
    );
    if (queuedKeys.has(record.sceneKey) || queuedBlockKeys.has(blockKey)) return;
    const folderId = getActiveFolderKeyForDedup();
    if (isAlreadyUploadedInLocalCache(folderId, record)) return;

    queuedKeys.add(record.sceneKey);
    queuedBlockKeys.add(blockKey);
    autoUploadQueue.push({ record, story, fallbackBase64, mimeType });
    emitAutoUploadStatus();
    void processAutoUploadQueue();
  } catch {
    // Never interrupt local offline audio save or playback
  }
}
