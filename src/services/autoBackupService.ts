import { Preferences } from '@capacitor/preferences';
import JSZip from 'jszip';
import type { AudioStory } from '../data/madamTypes';
import {
  exportAllPlaybackHistoryState,
  importPlaybackHistoryState,
  type PlaybackHistoryMap,
} from '../utils/playbackHistory';
import {
  readSceneAudioBase64ForBackup,
  restoreSceneAudioFromBackup,
  uint8ArrayToBase64,
} from './audioStorage';
import {
  type AudioCacheRecord,
  getAllStories,
  listAudioCacheRecords,
  saveStoryToDb,
} from './localDatabase';
import {
  checkSafFolderPermission,
  isAndroidSafAvailable,
  pickSafBackupFolder,
  readSafBackupFile,
  releaseSafFolderPermission,
  writeSafBackupFile,
} from './safBackupBridge';
import {
  type AllVoiceLocks,
  exportAllVoiceLocks,
  importVoiceLocks,
} from './voiceLockService';

export const AUTO_BACKUP_META_KEY = 'golper_boi_auto_backup_meta_v2';
const LEGACY_AUTO_BACKUP_META_KEY = 'golper_boi_auto_backup_meta_v1';
export const AUTO_BACKUP_FOLDER = 'GolperBoi';
export const AUTO_BACKUP_STATE_FILENAME = 'backup_state.json';

export interface AutoBackupFileEntry {
  sizeBytes: number;
  backedUpAt: string;
}

export interface AutoBackupMetadata {
  enabled: boolean;
  folderUri: string | null;
  folderName: string | null;
  lastBackupAt: string | null;
  lastError: string | null;
  lastErrorAt: string | null;
  lastAddedAudioCount: number;
  lastSavedFileCount: number;
  backedUpFiles: Record<string, AutoBackupFileEntry>;
}

export interface AutoBackupStatePayload {
  format: 'golper-boi-auto-backup-v1';
  updatedAt: string;
  apiKeyExcluded: true;
  stories: AudioStory[];
  voiceLocks: AllVoiceLocks;
  playbackHistory: PlaybackHistoryMap;
  lastStoryId: string | null;
  audioIndex: AudioCacheRecord[];
}

export interface AutoBackupRunResult {
  ok: boolean;
  skipped?: boolean;
  addedAudioCount: number;
  totalAudioCount: number;
  savedFileCount: number;
  skippedAudioCount: number;
  storiesCount: number;
  timestamp: string | null;
  error: string | null;
}

export interface AutoBackupToggleResult {
  ok: boolean;
  cancelled?: boolean;
  meta: AutoBackupMetadata;
  error: string | null;
}

export interface AutoBackupRestoreResult {
  restoredStories: number;
  restoredVoiceLockCharacters: number;
  restoredHistoryCount: number;
  restoredAudioCount: number;
  missingAudioCount: number;
  sourceLabel: string;
}

const DEFAULT_META: AutoBackupMetadata = {
  enabled: false,
  folderUri: null,
  folderName: null,
  lastBackupAt: null,
  lastError: null,
  lastErrorAt: null,
  lastAddedAudioCount: 0,
  lastSavedFileCount: 0,
  backedUpFiles: {},
};

const SENSITIVE_KEY_PATTERN =
  /(api[-_]?key|gemini[-_]?key|cartesia[-_]?key|secret|access[-_]?token|authorization|password)/i;

/**
 * Recursively strips any key-like field so no API key or secret can ever be
 * written into or trusted from a backup file.
 */
function stripSensitiveFields<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stripSensitiveFields(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) continue;
    out[key] = stripSensitiveFields(val);
  }
  return out as T;
}

export function formatBackupTimestampBn(iso: string | null): string {
  if (!iso) return 'এখনো হয়নি';
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return 'এখনো হয়নি';
    return dt.toLocaleString('bn-BD', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

function safeParseMeta(raw: string | null | undefined): AutoBackupMetadata {
  if (!raw) return { ...DEFAULT_META, backedUpFiles: {} };
  try {
    const parsed = JSON.parse(raw) as Partial<AutoBackupMetadata>;
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_META, backedUpFiles: {} };
    }
    const backedUpFiles: Record<string, AutoBackupFileEntry> = {};
    if (parsed.backedUpFiles && typeof parsed.backedUpFiles === 'object') {
      for (const [fp, entry] of Object.entries(parsed.backedUpFiles)) {
        if (
          entry &&
          typeof entry === 'object' &&
          typeof entry.sizeBytes === 'number' &&
          typeof entry.backedUpAt === 'string'
        ) {
          backedUpFiles[fp] = {
            sizeBytes: entry.sizeBytes,
            backedUpAt: entry.backedUpAt,
          };
        }
      }
    }
    const folderUri =
      typeof parsed.folderUri === 'string' && parsed.folderUri.trim()
        ? parsed.folderUri.trim()
        : null;
    const folderName =
      typeof parsed.folderName === 'string' && parsed.folderName.trim()
        ? parsed.folderName.trim()
        : null;
    // Never allow enabled=true without a persisted SAF folder URI
    const enabled = Boolean(parsed.enabled) && Boolean(folderUri);
    const savedCount =
      typeof parsed.lastSavedFileCount === 'number' &&
      Number.isFinite(parsed.lastSavedFileCount)
        ? Math.max(0, Math.floor(parsed.lastSavedFileCount))
        : 0;

    return {
      enabled,
      folderUri,
      folderName,
      lastBackupAt:
        typeof parsed.lastBackupAt === 'string' ? parsed.lastBackupAt : null,
      lastError: typeof parsed.lastError === 'string' ? parsed.lastError : null,
      lastErrorAt:
        typeof parsed.lastErrorAt === 'string' ? parsed.lastErrorAt : null,
      lastAddedAudioCount:
        typeof parsed.lastAddedAudioCount === 'number' &&
        Number.isFinite(parsed.lastAddedAudioCount)
          ? Math.max(0, Math.floor(parsed.lastAddedAudioCount))
          : 0,
      lastSavedFileCount: savedCount,
      backedUpFiles,
    };
  } catch {
    return { ...DEFAULT_META, backedUpFiles: {} };
  }
}

let memoryMeta: AutoBackupMetadata | null = null;
const metaListeners = new Set<(meta: AutoBackupMetadata) => void>();

function emitMeta(meta: AutoBackupMetadata): void {
  const snapshot: AutoBackupMetadata = {
    ...meta,
    backedUpFiles: { ...meta.backedUpFiles },
  };
  for (const listener of metaListeners) {
    try {
      listener(snapshot);
    } catch {
      // Ignore listener errors
    }
  }
}

export function subscribeAutoBackupMeta(
  listener: (meta: AutoBackupMetadata) => void
): () => void {
  metaListeners.add(listener);
  return () => {
    metaListeners.delete(listener);
  };
}

function writeMeta(meta: AutoBackupMetadata): void {
  memoryMeta = meta;
  const serialized = JSON.stringify(meta);
  try {
    localStorage.setItem(AUTO_BACKUP_META_KEY, serialized);
  } catch {
    // Ignore quota issues
  }
  void Preferences.set({
    key: AUTO_BACKUP_META_KEY,
    value: serialized,
  }).catch(() => undefined);
  emitMeta(meta);
}

export function loadAutoBackupMeta(): AutoBackupMetadata {
  if (memoryMeta) return memoryMeta;
  try {
    const raw =
      localStorage.getItem(AUTO_BACKUP_META_KEY) ??
      localStorage.getItem(LEGACY_AUTO_BACKUP_META_KEY);
    const parsed = safeParseMeta(raw);
    memoryMeta = parsed;
    return parsed;
  } catch {
    return { ...DEFAULT_META, backedUpFiles: {} };
  }
}

export async function loadAutoBackupMetaAsync(): Promise<AutoBackupMetadata> {
  const local = loadAutoBackupMeta();
  try {
    const pref = await Preferences.get({ key: AUTO_BACKUP_META_KEY });
    if (pref.value) {
      const parsed = safeParseMeta(pref.value);
      memoryMeta = parsed;
      try {
        localStorage.setItem(AUTO_BACKUP_META_KEY, JSON.stringify(parsed));
      } catch {
        // Ignore
      }
      return parsed;
    }
  } catch {
    // Fallback to local copy
  }
  return local;
}

function normalizeErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim().slice(0, 220);
  }
  if (typeof err === 'string' && err.trim()) {
    return err.trim().slice(0, 220);
  }
  if (
    err &&
    typeof err === 'object' &&
    'message' in err &&
    typeof (err as { message?: unknown }).message === 'string'
  ) {
    const msg = (err as { message: string }).message.trim();
    if (msg) return msg.slice(0, 220);
  }
  return 'ব্যাকআপ সংরক্ষণ করা যায়নি।';
}

function isUserCancelMessage(msg: string): boolean {
  return (
    msg.includes('বাছাই করা হয়নি') ||
    msg.toLowerCase().includes('cancel') ||
    msg.toLowerCase().includes('aborted')
  );
}

function normalizeRelativeBackupPath(pathValue: string): string {
  return pathValue.replace(/\\/g, '/').replace(/^\/+/, '');
}

function inferMimeType(relPath: string): string {
  const lower = relPath.toLowerCase();
  if (lower.endsWith('.json')) return 'application/json';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.m4a')) return 'audio/mp4';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.webm')) return 'audio/webm';
  return 'application/octet-stream';
}

function formatFolderLabel(displayName: string, subfolderName: string): string {
  const cleanName = displayName.trim() || 'নির্বাচিত ফোল্ডার';
  if (!subfolderName) return cleanName;
  return `${cleanName}/${subfolderName}`;
}

/**
 * Turns auto-backup ON. Uses the persisted SAF folder if still valid;
 * otherwise opens Android's system folder picker. Never turns ON without
 * a valid, persisted folder URI.
 */
export async function enableAutoBackupWithPicker(): Promise<AutoBackupToggleResult> {
  const current = await loadAutoBackupMetaAsync();

  if (!isAndroidSafAvailable()) {
    const err =
      'ফোল্ডার অটো ব্যাকআপ শুধু Android অ্যাপে চলে। ওয়েবে নিচের ZIP ব্যাকআপ ব্যবহার করুন।';
    const next: AutoBackupMetadata = {
      ...current,
      enabled: false,
      lastError: err,
      lastErrorAt: new Date().toISOString(),
    };
    writeMeta(next);
    return { ok: false, meta: next, error: err };
  }

  // Reuse already-persisted folder permission if still valid
  if (current.folderUri) {
    const check = await checkSafFolderPermission(current.folderUri);
    if (check.valid) {
      const next: AutoBackupMetadata = {
        ...current,
        enabled: true,
        folderName:
          current.folderName ??
          formatFolderLabel(check.displayName || 'ব্যাকআপ', AUTO_BACKUP_FOLDER),
        lastError: null,
        lastErrorAt: null,
      };
      writeMeta(next);
      void runIncrementalAutoBackup({ reason: 'enabled' });
      return { ok: true, meta: next, error: null };
    }
  }

  return pickAndSetAutoBackupFolder(true);
}

/**
 * Opens Android SAF system folder picker so the user selects a backup folder,
 * persists read/write permission, creates the "GolperBoi" subfolder inside it,
 * and saves the folder reference.
 */
export async function pickAndSetAutoBackupFolder(
  enableAfterPick = true
): Promise<AutoBackupToggleResult> {
  const current = await loadAutoBackupMetaAsync();

  if (!isAndroidSafAvailable()) {
    const err =
      'ফোল্ডার পিকার (SAF) শুধু Android অ্যাপে চলে। ওয়েবে ZIP ব্যাকআপ ব্যবহার করুন।';
    return { ok: false, meta: current, error: err };
  }

  try {
    const picked = await pickSafBackupFolder({
      subfolderName: AUTO_BACKUP_FOLDER,
      createSubfolder: true,
    });
    if (!picked.uri) {
      const err = 'ফোল্ডার বাছাই করা যায়নি। অটো ব্যাকআপ বন্ধ রাখা হয়েছে।';
      const next: AutoBackupMetadata = {
        ...current,
        enabled: current.folderUri ? current.enabled : false,
        lastError: err,
        lastErrorAt: new Date().toISOString(),
      };
      writeMeta(next);
      return { ok: false, meta: next, error: err };
    }

    const folderChanged = current.folderUri && current.folderUri !== picked.uri;
    if (folderChanged && current.folderUri) {
      await releaseSafFolderPermission(current.folderUri);
    }

    const label = formatFolderLabel(picked.displayName, picked.subfolderName);
    const next: AutoBackupMetadata = {
      ...current,
      enabled: enableAfterPick ? true : current.enabled,
      folderUri: picked.uri,
      folderName: label,
      lastError: null,
      lastErrorAt: null,
      // Reset incremental index when switching to a different folder so all files get copied
      backedUpFiles: folderChanged ? {} : current.backedUpFiles,
      lastSavedFileCount: folderChanged ? 0 : current.lastSavedFileCount,
    };
    writeMeta(next);

    if (next.enabled) {
      void runIncrementalAutoBackup({ reason: 'folder_picked' });
    }
    return { ok: true, meta: next, error: null };
  } catch (err) {
    const msg = normalizeErrorMessage(err);
    const cancelled = isUserCancelMessage(msg);
    const displayErr = cancelled
      ? 'ফোল্ডার বাছাই না করায় অটো ব্যাকআপ চালু হয়নি।'
      : msg;

    const next: AutoBackupMetadata = {
      ...current,
      enabled: current.folderUri && current.enabled && cancelled ? true : false,
      lastError: cancelled ? current.lastError : displayErr,
      lastErrorAt: cancelled ? current.lastErrorAt : new Date().toISOString(),
    };
    writeMeta(next);
    return { ok: false, cancelled, meta: next, error: displayErr };
  }
}

export function disableAutoBackup(): AutoBackupMetadata {
  const current = loadAutoBackupMeta();
  const next: AutoBackupMetadata = {
    ...current,
    enabled: false,
  };
  writeMeta(next);
  return next;
}

export function setAutoBackupEnabled(enabled: boolean): AutoBackupMetadata {
  if (!enabled) {
    return disableAutoBackup();
  }
  const current = loadAutoBackupMeta();
  if (!current.folderUri) {
    // Strictly never turn ON without a selected SAF folder
    return current;
  }
  const next: AutoBackupMetadata = {
    ...current,
    enabled: true,
    lastError: null,
    lastErrorAt: null,
  };
  writeMeta(next);
  if (isAndroidSafAvailable()) {
    scheduleIncrementalAutoBackup('enabled');
  }
  return next;
}

let inFlightBackup: Promise<AutoBackupRunResult> | null = null;
let rerunRequested = false;
let debounceTimer: number | null = null;

/**
 * Schedules a debounced incremental backup after audio finishes generating
 * or when stories / voice locks change. Never blocks playback.
 */
export function scheduleIncrementalAutoBackup(reason = 'auto'): void {
  const meta = loadAutoBackupMeta();
  if (!meta.enabled || !meta.folderUri) return;
  if (!isAndroidSafAvailable()) return;
  if (debounceTimer !== null) {
    window.clearTimeout(debounceTimer);
  }
  debounceTimer = window.setTimeout(() => {
    debounceTimer = null;
    void runIncrementalAutoBackup({ reason, forceEvenIfDisabled: false });
  }, 1500);
}

/**
 * Flushes an immediate backup when the app moves to the background.
 */
export function flushAutoBackupOnBackground(): void {
  const meta = loadAutoBackupMeta();
  if (!meta.enabled || !meta.folderUri) return;
  if (!isAndroidSafAvailable()) return;
  if (debounceTimer !== null) {
    window.clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  void runIncrementalAutoBackup({
    reason: 'app_background',
    forceEvenIfDisabled: false,
  });
}

export async function runIncrementalAutoBackup(options?: {
  reason?: string;
  forceEvenIfDisabled?: boolean;
}): Promise<AutoBackupRunResult> {
  const currentMeta = await loadAutoBackupMetaAsync();
  if (!options?.forceEvenIfDisabled && !currentMeta.enabled) {
    return {
      ok: true,
      skipped: true,
      addedAudioCount: 0,
      totalAudioCount: 0,
      savedFileCount: currentMeta.lastSavedFileCount,
      skippedAudioCount: 0,
      storiesCount: 0,
      timestamp: currentMeta.lastBackupAt,
      error: null,
    };
  }

  if (!isAndroidSafAvailable()) {
    const msg =
      'স্বয়ংক্রিয় ফোল্ডার ব্যাকআপ শুধু Android অ্যাপে চলে। ওয়েবে ZIP ব্যাকআপ ব্যবহার করুন।';
    return {
      ok: false,
      skipped: true,
      addedAudioCount: 0,
      totalAudioCount: 0,
      savedFileCount: currentMeta.lastSavedFileCount,
      skippedAudioCount: 0,
      storiesCount: 0,
      timestamp: currentMeta.lastBackupAt,
      error: msg,
    };
  }

  if (!currentMeta.folderUri) {
    const msg =
      'ব্যাকআপ ফোল্ডার বাছাই করা হয়নি। প্রথমে অটো ব্যাকআপ চালু করে ফোল্ডার বাছুন।';
    writeMeta({
      ...currentMeta,
      enabled: false,
      lastError: msg,
      lastErrorAt: new Date().toISOString(),
    });
    return {
      ok: false,
      addedAudioCount: 0,
      totalAudioCount: 0,
      savedFileCount: currentMeta.lastSavedFileCount,
      skippedAudioCount: 0,
      storiesCount: 0,
      timestamp: currentMeta.lastBackupAt,
      error: msg,
    };
  }

  if (inFlightBackup) {
    rerunRequested = true;
    return inFlightBackup;
  }

  const runOnce = async (): Promise<AutoBackupRunResult> => {
    const nowIso = new Date().toISOString();
    const meta = await loadAutoBackupMetaAsync();
    const treeUri = meta.folderUri;
    if (!treeUri) {
      const msg = 'ব্যাকআপ ফোল্ডার বাছাই করা হয়নি।';
      return {
        ok: false,
        addedAudioCount: 0,
        totalAudioCount: 0,
        savedFileCount: meta.lastSavedFileCount,
        skippedAudioCount: 0,
        storiesCount: 0,
        timestamp: meta.lastBackupAt,
        error: msg,
      };
    }

    const nextBackedUp: Record<string, AutoBackupFileEntry> = {
      ...meta.backedUpFiles,
    };
    let addedAudioCount = 0;
    let skippedAudioCount = 0;
    let totalAudioCount = 0;
    let storiesCount = 0;

    try {
      const permCheck = await checkSafFolderPermission(treeUri);
      if (!permCheck.valid) {
        const permMsg =
          permCheck.error ||
          'ফোল্ডারের অনুমতি হারিয়ে গেছে। আবার ফোল্ডার বাছুন।';
        throw new Error(permMsg);
      }

      const [stories, audioRecords] = await Promise.all([
        getAllStories(),
        listAudioCacheRecords(),
      ]);
      storiesCount = stories.length;
      totalAudioCount = audioRecords.length;

      // Incremental copy: skip audio files already backed up with identical byte size
      const currentRecordPaths = new Set<string>();
      for (const rec of audioRecords) {
        const relPath = normalizeRelativeBackupPath(rec.filePath);
        currentRecordPaths.add(relPath);
        const existing = nextBackedUp[relPath];
        if (
          existing &&
          existing.sizeBytes === rec.sizeBytes &&
          rec.sizeBytes > 0
        ) {
          skippedAudioCount++;
          continue;
        }
        const base64 = await readSceneAudioBase64ForBackup(rec.filePath);
        if (!base64) {
          continue;
        }
        await writeSafBackupFile({
          treeUri,
          relativePath: relPath,
          subfolderName: AUTO_BACKUP_FOLDER,
          mimeType: inferMimeType(relPath),
          dataBase64: base64,
        });
        nextBackedUp[relPath] = {
          sizeBytes: rec.sizeBytes,
          backedUpAt: nowIso,
        };
        addedAudioCount++;
      }

      // Drop stale index entries for audio files that no longer exist locally
      for (const key of Object.keys(nextBackedUp)) {
        if (!currentRecordPaths.has(key)) {
          delete nextBackedUp[key];
        }
      }

      const playbackState = exportAllPlaybackHistoryState();
      const rawPayload: AutoBackupStatePayload = {
        format: 'golper-boi-auto-backup-v1',
        updatedAt: nowIso,
        apiKeyExcluded: true,
        stories,
        voiceLocks: exportAllVoiceLocks(),
        playbackHistory: playbackState.history,
        lastStoryId: playbackState.lastStoryId,
        audioIndex: audioRecords,
      };
      const cleanPayload = stripSensitiveFields(rawPayload);

      await writeSafBackupFile({
        treeUri,
        relativePath: AUTO_BACKUP_STATE_FILENAME,
        subfolderName: AUTO_BACKUP_FOLDER,
        mimeType: 'application/json',
        textContent: JSON.stringify(cleanPayload),
      });

      const savedFileCount = Object.keys(nextBackedUp).length + 1;
      const updatedMeta: AutoBackupMetadata = {
        ...meta,
        lastBackupAt: nowIso,
        lastError: null,
        lastErrorAt: null,
        lastAddedAudioCount: addedAudioCount,
        lastSavedFileCount: savedFileCount,
        backedUpFiles: nextBackedUp,
      };
      writeMeta(updatedMeta);

      return {
        ok: true,
        addedAudioCount,
        totalAudioCount,
        savedFileCount,
        skippedAudioCount,
        storiesCount,
        timestamp: nowIso,
        error: null,
      };
    } catch (err) {
      const errorMsg = normalizeErrorMessage(err);
      const updatedMeta: AutoBackupMetadata = {
        ...meta,
        lastError: errorMsg,
        lastErrorAt: nowIso,
        backedUpFiles: nextBackedUp,
      };
      writeMeta(updatedMeta);

      return {
        ok: false,
        addedAudioCount,
        totalAudioCount,
        savedFileCount: meta.lastSavedFileCount,
        skippedAudioCount,
        storiesCount,
        timestamp: meta.lastBackupAt,
        error: errorMsg,
      };
    }
  };

  inFlightBackup = (async () => {
    let lastResult = await runOnce();
    while (rerunRequested) {
      rerunRequested = false;
      lastResult = await runOnce();
    }
    return lastResult;
  })();

  try {
    return await inFlightBackup;
  } finally {
    inFlightBackup = null;
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  return uint8ArrayToBase64(new Uint8Array(buffer));
}

function validateAndCleanStatePayload(rawJson: string): AutoBackupStatePayload {
  const parsed = JSON.parse(rawJson) as Partial<AutoBackupStatePayload>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('ব্যাকআপ ফাইলটি সঠিক নয়।');
  }
  const clean = stripSensitiveFields(parsed);
  if (
    clean.format !== 'golper-boi-auto-backup-v1' &&
    !Array.isArray(clean.stories)
  ) {
    throw new Error('এটি গল্পের বইয়ের বৈধ ব্যাকআপ ফাইল নয়।');
  }
  if (!Array.isArray(clean.stories)) {
    throw new Error('ব্যাকআপ ফাইলে গল্পের তথ্য পাওয়া যায়নি।');
  }
  return {
    format: 'golper-boi-auto-backup-v1',
    updatedAt:
      typeof clean.updatedAt === 'string'
        ? clean.updatedAt
        : new Date().toISOString(),
    apiKeyExcluded: true,
    stories: clean.stories,
    voiceLocks:
      clean.voiceLocks && typeof clean.voiceLocks === 'object'
        ? (clean.voiceLocks as AllVoiceLocks)
        : {},
    playbackHistory:
      clean.playbackHistory && typeof clean.playbackHistory === 'object'
        ? (clean.playbackHistory as PlaybackHistoryMap)
        : {},
    lastStoryId:
      typeof clean.lastStoryId === 'string' ? clean.lastStoryId : null,
    audioIndex: Array.isArray(clean.audioIndex) ? clean.audioIndex : [],
  };
}

async function applyAutoBackupState(
  payload: AutoBackupStatePayload,
  resolveAudioBase64: (relPath: string) => Promise<string | null>,
  sourceLabel: string,
  onProgress?: (percent: number, label: string) => void
): Promise<AutoBackupRestoreResult> {
  onProgress?.(15, 'গল্প সংরক্ষণ করা হচ্ছে...');
  let restoredStories = 0;
  for (const st of payload.stories) {
    if (!st || typeof st.id !== 'string' || !Array.isArray(st.tracks)) continue;
    await saveStoryToDb(stripSensitiveFields(st));
    restoredStories++;
  }

  onProgress?.(35, 'চরিত্রের গলা লক ফিরিয়ে আনা হচ্ছে...');
  const lockResult = importVoiceLocks(payload.voiceLocks, true);

  onProgress?.(45, 'শোনার অবস্থান ফিরিয়ে আনা হচ্ছে...');
  const restoredHistoryCount = importPlaybackHistoryState({
    history: payload.playbackHistory,
    lastStoryId: payload.lastStoryId,
  });

  const meta = await loadAutoBackupMetaAsync();
  const nextBackedUp = { ...meta.backedUpFiles };
  let restoredAudioCount = 0;
  let missingAudioCount = 0;
  const totalAudio = payload.audioIndex.length;
  const nowIso = new Date().toISOString();

  for (let i = 0; i < totalAudio; i++) {
    const rec = payload.audioIndex[i];
    if (!rec || typeof rec.filePath !== 'string' || !rec.sceneKey) continue;
    const relPath = normalizeRelativeBackupPath(rec.filePath);
    const pct = 50 + Math.round(((i + 1) / Math.max(1, totalAudio)) * 45);
    onProgress?.(pct, `অডিও ফিরিয়ে আনা হচ্ছে (${i + 1}/${totalAudio})...`);
    const base64 = await resolveAudioBase64(relPath);
    if (!base64) {
      missingAudioCount++;
      continue;
    }
    const ok = await restoreSceneAudioFromBackup(
      { ...rec, filePath: relPath },
      base64
    );
    if (ok) {
      restoredAudioCount++;
      nextBackedUp[relPath] = {
        sizeBytes: rec.sizeBytes,
        backedUpAt: nowIso,
      };
    } else {
      missingAudioCount++;
    }
  }

  writeMeta({
    ...meta,
    lastBackupAt: payload.updatedAt || meta.lastBackupAt,
    lastError: null,
    lastErrorAt: null,
    lastSavedFileCount: Math.max(
      meta.lastSavedFileCount,
      restoredAudioCount + 1
    ),
    backedUpFiles: nextBackedUp,
  });

  onProgress?.(100, 'পুনরুদ্ধার সম্পন্ন হয়েছে');
  return {
    restoredStories,
    restoredVoiceLockCharacters: lockResult.importedCharacters,
    restoredHistoryCount,
    restoredAudioCount,
    missingAudioCount,
    sourceLabel,
  };
}

/**
 * Restores stories, voice locks, playback history, and audio from a SAF folder
 * (uses saved folder if valid, or opens the system folder picker).
 */
export async function restoreFromSafFolder(options?: {
  pickNewFolder?: boolean;
  onProgress?: (percent: number, label: string) => void;
}): Promise<AutoBackupRestoreResult> {
  if (!isAndroidSafAvailable()) {
    throw new Error('ফোল্ডার থেকে রিস্টোর শুধু Android অ্যাপে চলে।');
  }

  const meta = await loadAutoBackupMetaAsync();
  let treeUri: string | null = null;
  let sourceLabel = 'নির্বাচিত ফোল্ডার';

  if (!options?.pickNewFolder && meta.folderUri) {
    const check = await checkSafFolderPermission(meta.folderUri);
    if (check.valid) {
      treeUri = meta.folderUri;
      sourceLabel =
        meta.folderName ||
        formatFolderLabel(check.displayName || 'ব্যাকআপ', AUTO_BACKUP_FOLDER);
    }
  }

  if (!treeUri) {
    const picked = await pickSafBackupFolder({
      subfolderName: AUTO_BACKUP_FOLDER,
      createSubfolder: false,
    });
    if (!picked.uri) {
      throw new Error('কোনো ব্যাকআপ ফোল্ডার বাছাই করা হয়নি।');
    }
    treeUri = picked.uri;
    sourceLabel = formatFolderLabel(picked.displayName, picked.subfolderName);
  }

  options?.onProgress?.(10, 'ব্যাকআপ ফোল্ডার পড়া হচ্ছে...');
  const stateRes = await readSafBackupFile({
    treeUri,
    relativePath: AUTO_BACKUP_STATE_FILENAME,
    subfolderName: AUTO_BACKUP_FOLDER,
    asBase64: false,
    checkRootFallback: true,
  });

  if (!stateRes.exists || !stateRes.textContent) {
    throw new Error(
      'বাছাই করা ফোল্ডারে GolperBoi/backup_state.json পাওয়া যায়নি।'
    );
  }

  const usedSubfolder = stateRes.usedRootFallback ? '' : AUTO_BACKUP_FOLDER;
  const payload = validateAndCleanStatePayload(stateRes.textContent);

  return applyAutoBackupState(
    payload,
    async (relPath) => {
      try {
        const res = await readSafBackupFile({
          treeUri,
          relativePath: normalizeRelativeBackupPath(relPath),
          subfolderName: usedSubfolder,
          asBase64: true,
        });
        return res.exists && res.dataBase64 ? res.dataBase64 : null;
      } catch {
        return null;
      }
    },
    sourceLabel,
    options?.onProgress
  );
}

/**
 * Restores from user-selected file(s) or a selected GolperBoi folder (web fallback).
 */
export async function restoreFromBackupFiles(
  fileList: FileList | File[],
  onProgress?: (percent: number, label: string) => void
): Promise<AutoBackupRestoreResult> {
  const files = Array.from(fileList);
  if (files.length === 0) {
    throw new Error('কোনো ফাইল বা ফোল্ডার বাছাই করা হয়নি।');
  }

  // Case 1: Single ZIP backup selected
  const zipFile =
    files.length === 1 && files[0].name.toLowerCase().endsWith('.zip')
      ? files[0]
      : null;
  if (zipFile) {
    onProgress?.(10, 'ZIP ব্যাকআপ পড়া হচ্ছে...');
    const zip = await JSZip.loadAsync(await zipFile.arrayBuffer());
    const stateFile = zip.file(AUTO_BACKUP_STATE_FILENAME);
    if (stateFile) {
      const payload = validateAndCleanStatePayload(
        await stateFile.async('string')
      );
      return applyAutoBackupState(
        payload,
        async (relPath) => {
          const entry = zip.file(relPath);
          if (!entry) return null;
          return entry.async('base64');
        },
        zipFile.name,
        onProgress
      );
    }

    const manifestEntry = zip.file('manifest.json');
    const storiesEntry = zip.file('stories.json');
    if (!manifestEntry || !storiesEntry) {
      throw new Error('এটি গল্পের বইয়ের বৈধ ব্যাকআপ ZIP নয়।');
    }
    const manifest = JSON.parse(await manifestEntry.async('string')) as {
      format?: string;
      createdAt?: string;
    };
    if (manifest.format !== 'madam-audiobook-backup-v1') {
      throw new Error('এই ব্যাকআপ ফরম্যাটটি সমর্থিত নয়।');
    }
    const stories = stripSensitiveFields(
      JSON.parse(await storiesEntry.async('string')) as AudioStory[]
    );
    const audioIndexEntry = zip.file('audio_index.json');
    const audioIndex: AudioCacheRecord[] = audioIndexEntry
      ? (JSON.parse(await audioIndexEntry.async('string')) as AudioCacheRecord[])
      : [];
    const voiceLocksEntry = zip.file('voice_locks.json');
    const voiceLocks: AllVoiceLocks = voiceLocksEntry
      ? (stripSensitiveFields(
          JSON.parse(await voiceLocksEntry.async('string'))
        ) as AllVoiceLocks)
      : {};
    const playbackEntry = zip.file('playback_history.json');
    const playbackData: {
      history?: PlaybackHistoryMap;
      lastStoryId?: string | null;
    } = playbackEntry
      ? (stripSensitiveFields(
          JSON.parse(await playbackEntry.async('string'))
        ) as { history?: PlaybackHistoryMap; lastStoryId?: string | null })
      : {};

    const payload: AutoBackupStatePayload = {
      format: 'golper-boi-auto-backup-v1',
      updatedAt: manifest.createdAt || new Date().toISOString(),
      apiKeyExcluded: true,
      stories: Array.isArray(stories) ? stories : [],
      voiceLocks,
      playbackHistory: playbackData.history ?? {},
      lastStoryId: playbackData.lastStoryId ?? null,
      audioIndex,
    };

    return applyAutoBackupState(
      payload,
      async (relPath) => {
        const entry = zip.file(relPath);
        if (!entry) return null;
        return entry.async('base64');
      },
      zipFile.name,
      onProgress
    );
  }

  // Case 2: Folder selection or JSON state file (+ optional sibling audio files)
  const fileByRelPath = new Map<string, File>();
  let stateFile: File | null = null;
  for (const f of files) {
    const rawRel =
      (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    const normRel = normalizeRelativeBackupPath(rawRel);
    fileByRelPath.set(normRel, f);

    const slashIdx = normRel.indexOf('/');
    if (slashIdx > 0) {
      fileByRelPath.set(normRel.slice(slashIdx + 1), f);
    }

    if (
      normRel.endsWith(`/${AUTO_BACKUP_STATE_FILENAME}`) ||
      normRel === AUTO_BACKUP_STATE_FILENAME ||
      (!stateFile && f.name.toLowerCase().endsWith('.json'))
    ) {
      stateFile = f;
    }
  }

  if (!stateFile) {
    throw new Error(
      'বাছাই করা ফাইল বা ফোল্ডারে backup_state.json পাওয়া যায়নি।'
    );
  }

  onProgress?.(10, 'ব্যাকআপ তথ্য পড়া হচ্ছে...');
  const rawJson = await stateFile.text();
  const payload = validateAndCleanStatePayload(rawJson);

  return applyAutoBackupState(
    payload,
    async (relPath) => {
      const normalized = normalizeRelativeBackupPath(relPath);
      const match =
        fileByRelPath.get(normalized) ??
        fileByRelPath.get(`${AUTO_BACKUP_FOLDER}/${normalized}`);
      if (!match) return null;
      return arrayBufferToBase64(await match.arrayBuffer());
    },
    files.length > 1 ? `ফোল্ডার (${files.length}টি ফাইল)` : stateFile.name,
    onProgress
  );
}

/**
 * Compatibility helper: restores directly from the saved Android SAF folder
 * (or prompts the user to select a folder if none is saved).
 */
export async function restoreFromNativeDocumentsBackup(
  onProgress?: (percent: number, label: string) => void
): Promise<AutoBackupRestoreResult> {
  return restoreFromSafFolder({ onProgress });
}
