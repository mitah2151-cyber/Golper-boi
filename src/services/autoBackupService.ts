import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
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
  type AllVoiceLocks,
  exportAllVoiceLocks,
  importVoiceLocks,
} from './voiceLockService';

export const AUTO_BACKUP_META_KEY = 'golper_boi_auto_backup_meta_v1';
export const AUTO_BACKUP_FOLDER = 'GolperBoi';
export const AUTO_BACKUP_STATE_FILENAME = 'backup_state.json';
export const AUTO_BACKUP_STATE_PATH = `${AUTO_BACKUP_FOLDER}/${AUTO_BACKUP_STATE_FILENAME}`;

export interface AutoBackupFileEntry {
  sizeBytes: number;
  backedUpAt: string;
}

export interface AutoBackupMetadata {
  enabled: boolean;
  lastBackupAt: string | null;
  lastError: string | null;
  lastErrorAt: string | null;
  lastAddedAudioCount: number;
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
  skippedAudioCount: number;
  storiesCount: number;
  timestamp: string | null;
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
  enabled: Capacitor.isNativePlatform(),
  lastBackupAt: null,
  lastError: null,
  lastErrorAt: null,
  lastAddedAudioCount: 0,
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
    return {
      enabled:
        typeof parsed.enabled === 'boolean'
          ? parsed.enabled
          : DEFAULT_META.enabled,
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
    const parsed = safeParseMeta(localStorage.getItem(AUTO_BACKUP_META_KEY));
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

export function setAutoBackupEnabled(enabled: boolean): AutoBackupMetadata {
  const current = loadAutoBackupMeta();
  const next: AutoBackupMetadata = {
    ...current,
    enabled,
    ...(enabled ? { lastError: null, lastErrorAt: null } : {}),
  };
  writeMeta(next);
  if (enabled && Capacitor.isNativePlatform()) {
    scheduleIncrementalAutoBackup('enabled');
  }
  return next;
}

function normalizeErrorMessage(err: unknown): string {
  if (err instanceof Error && err.message.trim()) {
    return err.message.trim().slice(0, 220);
  }
  if (typeof err === 'string' && err.trim()) {
    return err.trim().slice(0, 220);
  }
  return 'ব্যাকআপ সংরক্ষণ করা যায়নি।';
}

function normalizeRelativeBackupPath(pathValue: string): string {
  return pathValue.replace(/\\/g, '/').replace(/^\/+/, '');
}

async function ensureDocumentsBackupFolder(): Promise<void> {
  await Filesystem.mkdir({
    path: AUTO_BACKUP_FOLDER,
    directory: Directory.Documents,
    recursive: true,
  }).catch(() => undefined);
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
  if (!meta.enabled) return;
  if (!Capacitor.isNativePlatform()) {
    // Do not attempt silent folder writes in web browsers
    return;
  }
  if (debounceTimer !== null) {
    window.clearTimeout(debounceTimer);
  }
  debounceTimer = window.setTimeout(() => {
    debounceTimer = null;
    void runIncrementalAutoBackup({ reason, forceEvenIfDisabled: false });
  }, 1500);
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
      skippedAudioCount: 0,
      storiesCount: 0,
      timestamp: currentMeta.lastBackupAt,
      error: null,
    };
  }

  if (!Capacitor.isNativePlatform()) {
    const msg =
      'স্বয়ংক্রিয় ফোল্ডার ব্যাকআপ (Documents/GolperBoi/) শুধু Android অ্যাপে চলে। ওয়েবে স্টোরেজ পেজ থেকে ZIP ব্যাকআপ নিতে পারেন।';
    return {
      ok: false,
      skipped: true,
      addedAudioCount: 0,
      totalAudioCount: 0,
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
    const nextBackedUp: Record<string, AutoBackupFileEntry> = {
      ...meta.backedUpFiles,
    };
    let addedAudioCount = 0;
    let skippedAudioCount = 0;
    let totalAudioCount = 0;
    let storiesCount = 0;

    try {
      await ensureDocumentsBackupFolder();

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
        if (existing && existing.sizeBytes === rec.sizeBytes && rec.sizeBytes > 0) {
          skippedAudioCount++;
          continue;
        }
        const base64 = await readSceneAudioBase64ForBackup(rec.filePath);
        if (!base64) {
          continue;
        }
        await Filesystem.writeFile({
          path: `${AUTO_BACKUP_FOLDER}/${relPath}`,
          data: base64,
          directory: Directory.Documents,
          recursive: true,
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

      await Filesystem.writeFile({
        path: AUTO_BACKUP_STATE_PATH,
        data: JSON.stringify(cleanPayload),
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
        recursive: true,
      });

      const updatedMeta: AutoBackupMetadata = {
        ...meta,
        lastBackupAt: nowIso,
        lastError: null,
        lastErrorAt: null,
        lastAddedAudioCount: addedAudioCount,
        backedUpFiles: nextBackedUp,
      };
      writeMeta(updatedMeta);

      return {
        ok: true,
        addedAudioCount,
        totalAudioCount,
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
 * Restores from user-selected file(s) or a selected GolperBoi folder.
 * Supports:
 * - GolperBoi folder via webkitdirectory (backup_state.json + audio/...)
 * - Standalone backup_state.json
 * - Manual backup .zip (manifest.json + stories.json + optional voice_locks.json & playback_history.json)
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
      const payload = validateAndCleanStatePayload(await stateFile.async('string'));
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
    const playbackData: { history?: PlaybackHistoryMap; lastStoryId?: string | null } =
      playbackEntry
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

    // Strip leading folder name (e.g. "GolperBoi/audio/..." -> "audio/...")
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
 * Attempts direct restore from Android Documents/GolperBoi/.
 * On Android 11+ after a fresh reinstall, scoped storage may hide previous
 * installs' files until the user selects the folder/file manually.
 */
export async function restoreFromNativeDocumentsBackup(
  onProgress?: (percent: number, label: string) => void
): Promise<AutoBackupRestoreResult> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('ফোন স্টোরেজ থেকে সরাসরি পুনরুদ্ধার শুধু Android অ্যাপে চলে।');
  }
  onProgress?.(10, 'Documents/GolperBoi/ খোলা হচ্ছে...');
  let rawJson = '';
  try {
    const fileRes = await Filesystem.readFile({
      path: AUTO_BACKUP_STATE_PATH,
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
    });
    rawJson =
      typeof fileRes.data === 'string'
        ? fileRes.data
        : await fileRes.data.text();
  } catch {
    throw new Error(
      'Documents/GolperBoi/backup_state.json সরাসরি পড়া যায়নি। "ফোল্ডার বাছুন" বা "ফাইল বাছুন" ব্যবহার করুন।'
    );
  }

  const payload = validateAndCleanStatePayload(rawJson);
  return applyAutoBackupState(
    payload,
    async (relPath) => {
      try {
        const res = await Filesystem.readFile({
          path: `${AUTO_BACKUP_FOLDER}/${normalizeRelativeBackupPath(relPath)}`,
          directory: Directory.Documents,
        });
        if (typeof res.data === 'string') return res.data;
        const buf = await res.data.arrayBuffer();
        return arrayBufferToBase64(buf);
      } catch {
        return null;
      }
    },
    'Documents/GolperBoi/',
    onProgress
  );
}
