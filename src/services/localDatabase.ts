import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite } from '@capacitor-community/sqlite';
import {
  BUILTIN_STORIES,
  inferStoryDefaultVoice,
  sanitizeStoryForStoryOnly,
} from '../data/storiesRegistry';
import type {
  AmbienceKind,
  AudioStory,
  PrebuiltVoiceName,
  ScriptCue,
  StoryTrack,
} from '../data/madamTypes';

export interface AudioCacheRecord {
  sceneKey: string;
  storyId: string;
  trackId: string;
  blockIndex: number;
  filePath: string;
  modelUsed: string;
  sizeBytes: number;
  createdAt: string;
  /** Audio format MIME ('audio/wav' or 'audio/mpeg'). Inferred from filePath for older records. */
  mimeType?: string;
  /** Exact source duration in seconds so MP3 encoder delay never drifts displayed length. */
  durationSec?: number;
}

export function inferAudioRecordMime(filePath: string, storedMime?: string | null): string {
  const clean = typeof storedMime === 'string' ? storedMime.trim().toLowerCase() : '';
  if (clean === 'audio/mpeg' || clean === 'audio/wav') return clean;
  if (clean.includes('mp3') || clean.includes('mpeg')) return 'audio/mpeg';
  if (clean.includes('wav')) return 'audio/wav';
  return filePath.toLowerCase().endsWith('.mp3') ? 'audio/mpeg' : 'audio/wav';
}

const DB_NAME = 'madam_audiobook_db';
const WEB_IDB_NAME = 'madam_audiobook_web_v1';
const WEB_IDB_VERSION = 1;
const DELETED_BUILTIN_KEY = 'golper_boi_deleted_builtin_ids_v1';
const EDITED_BUILTIN_KEY = 'golper_boi_edited_builtin_ids_v1';

const BUILTIN_ID_SET = new Set(BUILTIN_STORIES.map((s) => s.id));

function getEditedBuiltinIds(): string[] {
  try {
    const raw = localStorage.getItem(EDITED_BUILTIN_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function markBuiltinEdited(storyId: string): void {
  if (!BUILTIN_ID_SET.has(storyId)) return;
  try {
    const next = Array.from(new Set([...getEditedBuiltinIds(), storyId]));
    localStorage.setItem(EDITED_BUILTIN_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage issues
  }
}

export function getDeletedBuiltinIds(): string[] {
  try {
    const raw = localStorage.getItem(DELETED_BUILTIN_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

function markBuiltinDeleted(storyId: string): void {
  if (!BUILTIN_ID_SET.has(storyId)) return;
  try {
    const next = new Set(getDeletedBuiltinIds());
    next.add(storyId);
    localStorage.setItem(DELETED_BUILTIN_KEY, JSON.stringify(Array.from(next)));
  } catch {
    // Ignore storage issues
  }
}

function clearDeletedBuiltinIds(): void {
  try {
    localStorage.removeItem(DELETED_BUILTIN_KEY);
  } catch {
    // Ignore storage issues
  }
}

let nativeDbReadyPromise: Promise<void> | null = null;
let webIdbPromise: Promise<IDBDatabase> | null = null;

function openWebIdb(): Promise<IDBDatabase> {
  if (webIdbPromise) return webIdbPromise;
  webIdbPromise = new Promise((resolve, reject) => {
    let settled = false;
    const finishErr = (err: unknown) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(tid);
      webIdbPromise = null;
      reject(err instanceof Error ? err : new Error(String(err ?? 'IndexedDB error')));
    };
    const tid = window.setTimeout(() => {
      finishErr(new Error('IndexedDB open timeout'));
    }, 5000);
    try {
      const req = indexedDB.open(WEB_IDB_NAME, WEB_IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('stories')) {
          db.createObjectStore('stories', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('audio_cache')) {
          const store = db.createObjectStore('audio_cache', {
            keyPath: 'sceneKey',
          });
          store.createIndex('storyId', 'storyId', { unique: false });
          store.createIndex('trackId', 'trackId', { unique: false });
        }
        if (!db.objectStoreNames.contains('audio_blobs')) {
          db.createObjectStore('audio_blobs', { keyPath: 'filePath' });
        }
      };
      req.onblocked = () => finishErr(new Error('IndexedDB blocked'));
      req.onsuccess = () => {
        if (settled) {
          req.result.close();
          return;
        }
        settled = true;
        window.clearTimeout(tid);
        req.result.onclose = () => {
          webIdbPromise = null;
        };
        req.result.onversionchange = () => {
          req.result.close();
          webIdbPromise = null;
        };
        resolve(req.result);
      };
      req.onerror = () => finishErr(req.error);
    } catch (err) {
      finishErr(err);
    }
  });
  return webIdbPromise;
}

async function ensureNativeSqliteReady(): Promise<void> {
  if (nativeDbReadyPromise) return nativeDbReadyPromise;

  nativeDbReadyPromise = (async () => {
    const check = await CapacitorSQLite.isDBOpen({ database: DB_NAME }).catch(
      () => ({ result: false })
    );

    if (!check.result) {
      await CapacitorSQLite.createConnection({
        database: DB_NAME,
        encrypted: false,
        mode: 'no-encryption',
        version: 1,
        readonly: false,
      });
      await CapacitorSQLite.open({ database: DB_NAME });
    }

    await CapacitorSQLite.execute({
      database: DB_NAME,
      statements: `
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS stories (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          author TEXT NOT NULL,
          subtitle TEXT NOT NULL,
          default_voice TEXT NOT NULL,
          is_builtin INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS tracks (
          id TEXT PRIMARY KEY NOT NULL,
          story_id TEXT NOT NULL,
          track_number INTEGER NOT NULL,
          title TEXT NOT NULL,
          subtitle TEXT NOT NULL,
          ambience TEXT NOT NULL,
          estimated_seconds INTEGER NOT NULL,
          cues_json TEXT NOT NULL,
          FOREIGN KEY (story_id) REFERENCES stories(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_tracks_story
          ON tracks(story_id, track_number);

        CREATE TABLE IF NOT EXISTS audio_cache (
          scene_key TEXT PRIMARY KEY NOT NULL,
          story_id TEXT NOT NULL,
          track_id TEXT NOT NULL,
          block_index INTEGER NOT NULL,
          file_path TEXT NOT NULL,
          model_used TEXT NOT NULL,
          size_bytes INTEGER NOT NULL,
          created_at TEXT NOT NULL,
          mime_type TEXT,
          duration_sec REAL
        );

        CREATE INDEX IF NOT EXISTS idx_audio_story_track
          ON audio_cache(story_id, track_id, block_index);
      `,
    });

    // Safe idempotent column additions for existing Android installs (never wipes data)
    await CapacitorSQLite.execute({
      database: DB_NAME,
      statements: 'ALTER TABLE audio_cache ADD COLUMN mime_type TEXT;',
    }).catch(() => undefined);
    await CapacitorSQLite.execute({
      database: DB_NAME,
      statements: 'ALTER TABLE audio_cache ADD COLUMN duration_sec REAL;',
    }).catch(() => undefined);

    // Sync built-in stories that the user has not deleted or manually edited
    const deletedSet = new Set(getDeletedBuiltinIds());
    const editedSet = new Set(getEditedBuiltinIds());
    for (const story of BUILTIN_STORIES) {
      if (!deletedSet.has(story.id) && !editedSet.has(story.id)) {
        await upsertNativeStory(story);
      }
    }
  })().catch((err) => {
    // Allow a later call to retry instead of caching the failure
    nativeDbReadyPromise = null;
    throw err;
  });

  return nativeDbReadyPromise;
}

async function upsertNativeStory(story: AudioStory): Promise<void> {
  const now = new Date().toISOString();
  await CapacitorSQLite.beginTransaction({ database: DB_NAME });
  try {
    await CapacitorSQLite.run({
      database: DB_NAME,
      transaction: false,
      statement: `
        INSERT OR REPLACE INTO stories (
          id, title, author, subtitle, default_voice, is_builtin, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);
      `,
      values: [
        story.id,
        story.title,
        story.author,
        story.subtitle,
        story.defaultVoice,
        story.isBuiltIn ? 1 : 0,
        story.createdAt || now,
        now,
      ],
    });

    await CapacitorSQLite.run({
      database: DB_NAME,
      transaction: false,
      statement: 'DELETE FROM tracks WHERE story_id = ?;',
      values: [story.id],
    });

    for (const track of story.tracks) {
      await CapacitorSQLite.run({
        database: DB_NAME,
        transaction: false,
        statement: `
          INSERT INTO tracks (
            id, story_id, track_number, title, subtitle, ambience, estimated_seconds, cues_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);
        `,
        values: [
          track.id,
          story.id,
          track.number,
          track.title,
          track.subtitle,
          track.ambience,
          track.estimatedSeconds,
          JSON.stringify(track.cues),
        ],
      });
    }

    await CapacitorSQLite.commitTransaction({ database: DB_NAME });
  } catch (err) {
    await CapacitorSQLite.rollbackTransaction({ database: DB_NAME }).catch(
      () => undefined
    );
    throw err;
  }
}

export async function initDatabaseAndLoadStories(): Promise<AudioStory[]> {
  if (Capacitor.isNativePlatform()) {
    await ensureNativeSqliteReady();
  } else {
    const db = await openWebIdb();
    const deletedSet = new Set(getDeletedBuiltinIds());
    const editedSet = new Set(getEditedBuiltinIds());
    for (const story of BUILTIN_STORIES) {
      if (!deletedSet.has(story.id) && !editedSet.has(story.id)) {
        await idbPut(db, 'stories', story);
      }
    }
  }

  // Clear previously cached Ep 9-11 clips once when online so updated voices & speaker fixes take effect
  try {
    const flagKey = 'madam_ep9_11_voice_fix_v1';
    const isOnline =
      typeof navigator === 'undefined' || navigator.onLine !== false;
    if (isOnline && !localStorage.getItem(flagKey)) {
      for (const epId of ['madam-ep-09', 'madam-ep-10', 'madam-ep-11']) {
        await deleteAudioCacheRecordsByTrack(epId);
      }
      localStorage.setItem(flagKey, '1');
    }
  } catch {
    // Ignore storage flag issues
  }

  return getAllStories();
}

export async function getAllStories(): Promise<AudioStory[]> {
  if (Capacitor.isNativePlatform()) {
    await ensureNativeSqliteReady();
    const storyRows = await CapacitorSQLite.query({
      database: DB_NAME,
      statement:
        'SELECT id, title, author, subtitle, default_voice, is_builtin, created_at FROM stories ORDER BY is_builtin DESC, created_at ASC;',
      values: [],
    });

    const trackRows = await CapacitorSQLite.query({
      database: DB_NAME,
      statement:
        'SELECT id, story_id, track_number, title, subtitle, ambience, estimated_seconds, cues_json FROM tracks ORDER BY story_id, track_number ASC;',
      values: [],
    });

    const tracksByStory = new Map<string, StoryTrack[]>();
    for (const row of trackRows.values ?? []) {
      const sId = String(row.story_id);
      let cues: ScriptCue[] = [];
      try {
        cues = JSON.parse(String(row.cues_json || '[]')) as ScriptCue[];
      } catch {
        cues = [];
      }
      const list = tracksByStory.get(sId) ?? [];
      list.push({
        id: String(row.id),
        number: Number(row.track_number),
        title: String(row.title),
        subtitle: String(row.subtitle),
        ambience: (row.ambience as AmbienceKind) || 'hotel_night',
        estimatedSeconds: Number(row.estimated_seconds) || 60,
        cues,
      });
      tracksByStory.set(sId, list);
    }

    const loadedStories = (storyRows.values ?? []).map((row) => {
      const id = String(row.id);
      const builtinMatch = BUILTIN_STORIES.find((b) => b.id === id);
      const story: AudioStory = {
        id,
        title: String(row.title),
        author: String(row.author),
        subtitle: String(row.subtitle),
        defaultVoice: (row.default_voice as PrebuiltVoiceName) || 'Puck',
        isBuiltIn: Number(row.is_builtin) === 1,
        createdAt: String(row.created_at),
        characterDirections: builtinMatch?.characterDirections,
        tracks: tracksByStory.get(id) ?? [],
      };
      return {
        ...story,
        defaultVoice: inferStoryDefaultVoice(story),
      };
    });

    const sanitizedStories: AudioStory[] = [];
    for (const st of loadedStories) {
      const { story: cleanStory, changedTrackIds } = sanitizeStoryForStoryOnly(st);
      if (changedTrackIds.length > 0) {
        await upsertNativeStory(cleanStory).catch(() => undefined);
        for (const trId of changedTrackIds) {
          await deleteAudioCacheRecordsByTrack(trId).catch(() => undefined);
        }
      }
      sanitizedStories.push({
        ...cleanStory,
        defaultVoice: inferStoryDefaultVoice(cleanStory),
      });
    }
    return sanitizedStories;
  }

  const db = await openWebIdb();
  const stories = await idbGetAll<AudioStory>(db, 'stories');
  const sanitizedWebStories: AudioStory[] = [];
  for (const st of stories) {
    const { story: cleanStory, changedTrackIds } = sanitizeStoryForStoryOnly(st);
    const normalized: AudioStory = {
      ...cleanStory,
      defaultVoice: inferStoryDefaultVoice(cleanStory),
    };
    if (changedTrackIds.length > 0) {
      await idbPut(db, 'stories', normalized).catch(() => undefined);
      for (const trId of changedTrackIds) {
        await deleteAudioCacheRecordsByTrack(trId).catch(() => undefined);
      }
    }
    sanitizedWebStories.push(normalized);
  }
  return sanitizedWebStories.sort((a, b) => {
    if (a.isBuiltIn !== b.isBuiltIn) return a.isBuiltIn ? -1 : 1;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export async function saveStoryToDb(story: AudioStory): Promise<void> {
  markBuiltinEdited(story.id);
  if (Capacitor.isNativePlatform()) {
    await ensureNativeSqliteReady();
    await upsertNativeStory(story);
    return;
  }
  const db = await openWebIdb();
  await idbPut(db, 'stories', story);
}

export async function deleteStoryFromDb(storyId: string): Promise<void> {
  markBuiltinDeleted(storyId);
  if (Capacitor.isNativePlatform()) {
    await ensureNativeSqliteReady();
    await CapacitorSQLite.run({
      database: DB_NAME,
      statement: 'DELETE FROM stories WHERE id = ?;',
      values: [storyId],
    });
    return;
  }
  const db = await openWebIdb();
  await idbDelete(db, 'stories', storyId);
}

export async function restoreDeletedBuiltinStories(): Promise<void> {
  const deletedIds = getDeletedBuiltinIds();
  if (deletedIds.length === 0) return;
  clearDeletedBuiltinIds();
  const toRestore = BUILTIN_STORIES.filter((s) => deletedIds.includes(s.id));
  if (Capacitor.isNativePlatform()) {
    await ensureNativeSqliteReady();
    for (const story of toRestore) {
      await upsertNativeStory(story);
    }
    return;
  }
  const db = await openWebIdb();
  for (const story of toRestore) {
    await idbPut(db, 'stories', story);
  }
}

export async function getAudioCacheRecord(
  sceneKey: string
): Promise<AudioCacheRecord | null> {
  if (Capacitor.isNativePlatform()) {
    await ensureNativeSqliteReady();
    const res = await CapacitorSQLite.query({
      database: DB_NAME,
      statement:
        'SELECT scene_key, story_id, track_id, block_index, file_path, model_used, size_bytes, created_at, mime_type, duration_sec FROM audio_cache WHERE scene_key = ? LIMIT 1;',
      values: [sceneKey],
    });
    const row = res.values?.[0];
    if (!row) return null;
    const filePath = String(row.file_path);
    const durRaw = row.duration_sec !== null && row.duration_sec !== undefined ? Number(row.duration_sec) : NaN;
    return {
      sceneKey: String(row.scene_key),
      storyId: String(row.story_id),
      trackId: String(row.track_id),
      blockIndex: Number(row.block_index),
      filePath,
      modelUsed: String(row.model_used),
      sizeBytes: Number(row.size_bytes),
      createdAt: String(row.created_at),
      mimeType: inferAudioRecordMime(filePath, row.mime_type as string | null | undefined),
      ...(Number.isFinite(durRaw) && durRaw > 0.1 ? { durationSec: durRaw } : {}),
    };
  }

  const db = await openWebIdb();
  const rec = await idbGet<AudioCacheRecord>(db, 'audio_cache', sceneKey);
  if (!rec) return null;
  return {
    ...rec,
    mimeType: inferAudioRecordMime(rec.filePath, rec.mimeType),
  };
}

export async function upsertAudioCacheRecord(
  record: AudioCacheRecord
): Promise<void> {
  const normalizedMime = inferAudioRecordMime(record.filePath, record.mimeType);
  const normalizedDur =
    typeof record.durationSec === 'number' &&
    Number.isFinite(record.durationSec) &&
    record.durationSec > 0.1
      ? Math.round(record.durationSec * 1000) / 1000
      : null;

  if (Capacitor.isNativePlatform()) {
    await ensureNativeSqliteReady();
    await CapacitorSQLite.run({
      database: DB_NAME,
      statement: `
        INSERT OR REPLACE INTO audio_cache (
          scene_key, story_id, track_id, block_index, file_path, model_used, size_bytes, created_at, mime_type, duration_sec
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
      `,
      values: [
        record.sceneKey,
        record.storyId,
        record.trackId,
        record.blockIndex,
        record.filePath,
        record.modelUsed,
        record.sizeBytes,
        record.createdAt,
        normalizedMime,
        normalizedDur,
      ],
    });
    return;
  }

  const db = await openWebIdb();
  await idbPut(db, 'audio_cache', {
    ...record,
    mimeType: normalizedMime,
    ...(normalizedDur !== null ? { durationSec: normalizedDur } : {}),
  });
}

export async function listAudioCacheRecords(
  storyId?: string
): Promise<AudioCacheRecord[]> {
  if (Capacitor.isNativePlatform()) {
    await ensureNativeSqliteReady();
    const res = await CapacitorSQLite.query({
      database: DB_NAME,
      statement: storyId
        ? 'SELECT scene_key, story_id, track_id, block_index, file_path, model_used, size_bytes, created_at, mime_type, duration_sec FROM audio_cache WHERE story_id = ? ORDER BY track_id, block_index;'
        : 'SELECT scene_key, story_id, track_id, block_index, file_path, model_used, size_bytes, created_at, mime_type, duration_sec FROM audio_cache ORDER BY story_id, track_id, block_index;',
      values: storyId ? [storyId] : [],
    });
    return (res.values ?? []).map((row) => {
      const filePath = String(row.file_path);
      const durRaw = row.duration_sec !== null && row.duration_sec !== undefined ? Number(row.duration_sec) : NaN;
      return {
        sceneKey: String(row.scene_key),
        storyId: String(row.story_id),
        trackId: String(row.track_id),
        blockIndex: Number(row.block_index),
        filePath,
        modelUsed: String(row.model_used),
        sizeBytes: Number(row.size_bytes),
        createdAt: String(row.created_at),
        mimeType: inferAudioRecordMime(filePath, row.mime_type as string | null | undefined),
        ...(Number.isFinite(durRaw) && durRaw > 0.1 ? { durationSec: durRaw } : {}),
      };
    });
  }

  const db = await openWebIdb();
  const all = await idbGetAll<AudioCacheRecord>(db, 'audio_cache');
  const normalized = all.map((r) => ({
    ...r,
    mimeType: inferAudioRecordMime(r.filePath, r.mimeType),
  }));
  return storyId ? normalized.filter((r) => r.storyId === storyId) : normalized;
}

export async function deleteAudioCacheRecordsByTrack(
  trackId: string
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await ensureNativeSqliteReady();
    await CapacitorSQLite.run({
      database: DB_NAME,
      statement: 'DELETE FROM audio_cache WHERE track_id = ?;',
      values: [trackId],
    });
    return;
  }
  const db = await openWebIdb();
  const all = await idbGetAll<AudioCacheRecord>(db, 'audio_cache');
  for (const r of all) {
    if (r.trackId === trackId) await idbDelete(db, 'audio_cache', r.sceneKey);
  }
}

export async function deleteAudioCacheRecordsByStory(
  storyId: string
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await ensureNativeSqliteReady();
    await CapacitorSQLite.run({
      database: DB_NAME,
      statement: 'DELETE FROM audio_cache WHERE story_id = ?;',
      values: [storyId],
    });
    return;
  }
  const db = await openWebIdb();
  const all = await idbGetAll<AudioCacheRecord>(db, 'audio_cache');
  for (const r of all) {
    if (r.storyId === storyId) await idbDelete(db, 'audio_cache', r.sceneKey);
  }
}

export async function clearAudioCacheRecords(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await ensureNativeSqliteReady();
    await CapacitorSQLite.run({
      database: DB_NAME,
      statement: 'DELETE FROM audio_cache;',
      values: [],
    });
    return;
  }
  const db = await openWebIdb();
  await idbClear(db, 'audio_cache');
}

// IndexedDB Binary Blob Helpers for Web Preview
export async function saveWebAudioBlob(
  filePath: string,
  base64: string
): Promise<void> {
  const db = await openWebIdb();
  await idbPut(db, 'audio_blobs', { filePath, base64 });
}

export async function loadWebAudioBlob(
  filePath: string
): Promise<string | null> {
  const db = await openWebIdb();
  const rec = await idbGet<{ filePath: string; base64: string }>(
    db,
    'audio_blobs',
    filePath
  );
  return rec?.base64 ?? null;
}

export async function deleteWebAudioBlob(filePath: string): Promise<void> {
  const db = await openWebIdb();
  await idbDelete(db, 'audio_blobs', filePath);
}

export async function clearWebAudioBlobs(): Promise<void> {
  const db = await openWebIdb();
  await idbClear(db, 'audio_blobs');
}

// Generic IndexedDB Promisified Utilities
function idbGet<T>(
  db: IDBDatabase,
  storeName: string,
  key: IDBValidKey
): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => reject(req.error);
  });
}

function idbGetAll<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

function idbPut(
  db: IDBDatabase,
  storeName: string,
  value: unknown
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbDelete(
  db: IDBDatabase,
  storeName: string,
  key: IDBValidKey
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function idbClear(db: IDBDatabase, storeName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
