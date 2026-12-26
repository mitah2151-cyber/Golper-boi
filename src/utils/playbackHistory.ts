import { Preferences } from '@capacitor/preferences';

export interface PlaybackPositionRecord {
  storyId: string;
  trackId: string;
  trackIndex: number;
  blockIndex: number;
  currentTime: number;
  duration: number;
  completed: boolean;
  updatedAt: number;
}

const HISTORY_STORAGE_KEY = 'golper_boi_playback_history_v1';
const LAST_STORY_ID_KEY = 'golper_boi_last_story_id_v1';

export type PlaybackHistoryMap = Record<string, PlaybackPositionRecord>;

function safeParseHistory(raw: string | null | undefined): PlaybackHistoryMap {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as PlaybackHistoryMap;
  } catch {
    return {};
  }
}

function writeLocalHistory(map: PlaybackHistoryMap): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

function writePreferencesHistory(map: PlaybackHistoryMap): void {
  void Preferences.set({
    key: HISTORY_STORAGE_KEY,
    value: JSON.stringify(map),
  }).catch(() => undefined);
}

export function loadPlaybackHistory(): PlaybackHistoryMap {
  try {
    return safeParseHistory(localStorage.getItem(HISTORY_STORAGE_KEY));
  } catch {
    return {};
  }
}

export function loadLastStoryId(): string | null {
  try {
    const val = localStorage.getItem(LAST_STORY_ID_KEY);
    return val && val.trim().length > 0 ? val : null;
  } catch {
    return null;
  }
}

export function saveLastStoryId(storyId: string | null): void {
  const clean = storyId && storyId.trim().length > 0 ? storyId : null;
  try {
    if (clean) {
      localStorage.setItem(LAST_STORY_ID_KEY, clean);
    } else {
      localStorage.removeItem(LAST_STORY_ID_KEY);
    }
  } catch {
    // Ignore storage issues
  }
  if (clean) {
    void Preferences.set({ key: LAST_STORY_ID_KEY, value: clean }).catch(() => undefined);
  } else {
    void Preferences.remove({ key: LAST_STORY_ID_KEY }).catch(() => undefined);
  }
}

/**
 * Loads playback history and last listened story ID from Capacitor Preferences
 * (falling back to localStorage and merging by newest updatedAt per story).
 */
export async function loadPlaybackHistoryAsync(): Promise<{
  history: PlaybackHistoryMap;
  lastStoryId: string | null;
}> {
  const localMap = loadPlaybackHistory();
  let prefMap: PlaybackHistoryMap = {};
  let prefLastStoryId: string | null = null;

  try {
    const [histRes, lastRes] = await Promise.all([
      Preferences.get({ key: HISTORY_STORAGE_KEY }),
      Preferences.get({ key: LAST_STORY_ID_KEY }),
    ]);
    prefMap = safeParseHistory(histRes.value);
    prefLastStoryId =
      lastRes.value && lastRes.value.trim().length > 0
        ? lastRes.value.trim()
        : null;
  } catch {
    // Keep localStorage values if Preferences is unavailable
  }

  const merged: PlaybackHistoryMap = { ...localMap };
  for (const [id, rec] of Object.entries(prefMap)) {
    if (!rec || typeof rec !== 'object') continue;
    const existing = merged[id];
    if (!existing || (rec.updatedAt || 0) >= (existing.updatedAt || 0)) {
      merged[id] = rec;
    }
  }

  writeLocalHistory(merged);
  const resolvedLastStoryId = prefLastStoryId ?? loadLastStoryId();
  if (resolvedLastStoryId) {
    try {
      localStorage.setItem(LAST_STORY_ID_KEY, resolvedLastStoryId);
    } catch {
      // Ignore
    }
  }

  return {
    history: merged,
    lastStoryId: resolvedLastStoryId,
  };
}

function persistPlaybackHistory(map: PlaybackHistoryMap): void {
  writeLocalHistory(map);
  writePreferencesHistory(map);
}

export function savePlaybackPosition(
  record: PlaybackPositionRecord,
  options?: { updateLastStoryId?: boolean }
): PlaybackHistoryMap {
  const map = loadPlaybackHistory();
  map[record.storyId] = {
    ...record,
    currentTime: Number.isFinite(record.currentTime)
      ? Math.max(0, record.currentTime)
      : 0,
    duration: Number.isFinite(record.duration)
      ? Math.max(0, record.duration)
      : 0,
    updatedAt: record.updatedAt || Date.now(),
  };
  persistPlaybackHistory(map);
  if (options?.updateLastStoryId !== false && record.storyId) {
    saveLastStoryId(record.storyId);
  }
  return map;
}

export function resetStoryPlaybackPosition(
  storyId: string,
  firstTrackId: string
): PlaybackHistoryMap {
  const map = loadPlaybackHistory();
  map[storyId] = {
    storyId,
    trackId: firstTrackId,
    trackIndex: 0,
    blockIndex: 0,
    currentTime: 0,
    duration: 0,
    completed: false,
    updatedAt: Date.now(),
  };
  persistPlaybackHistory(map);
  return map;
}

export function getStoryPlaybackPosition(
  storyId: string,
  map?: PlaybackHistoryMap
): PlaybackPositionRecord | null {
  const source = map ?? loadPlaybackHistory();
  return source[storyId] ?? null;
}

export function getSortedRecentHistory(
  map: PlaybackHistoryMap,
  validStoryIds?: Set<string>
): PlaybackPositionRecord[] {
  return Object.values(map)
    .filter((entry) => !validStoryIds || validStoryIds.has(entry.storyId))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function removeStoryPlaybackPosition(
  storyId: string
): PlaybackHistoryMap {
  const map = loadPlaybackHistory();
  if (storyId in map) {
    delete map[storyId];
    persistPlaybackHistory(map);
  }
  if (loadLastStoryId() === storyId) {
    saveLastStoryId(null);
  }
  return map;
}

export function exportAllPlaybackHistoryState(): {
  history: PlaybackHistoryMap;
  lastStoryId: string | null;
} {
  return {
    history: loadPlaybackHistory(),
    lastStoryId: loadLastStoryId(),
  };
}

export function importPlaybackHistoryState(incoming: {
  history?: unknown;
  lastStoryId?: unknown;
}): number {
  const current = loadPlaybackHistory();
  const next: PlaybackHistoryMap = { ...current };
  let restoredCount = 0;

  if (
    incoming.history &&
    typeof incoming.history === 'object' &&
    !Array.isArray(incoming.history)
  ) {
    for (const [storyId, rawRec] of Object.entries(
      incoming.history as Record<string, unknown>
    )) {
      if (!rawRec || typeof rawRec !== 'object') continue;
      const rec = rawRec as Partial<PlaybackPositionRecord>;
      if (typeof rec.trackId !== 'string' || !rec.trackId) continue;
      const existing = next[storyId];
      const incomingUpdatedAt =
        typeof rec.updatedAt === 'number' && Number.isFinite(rec.updatedAt)
          ? rec.updatedAt
          : 0;
      if (!existing || incomingUpdatedAt >= (existing.updatedAt || 0)) {
        next[storyId] = {
          storyId,
          trackId: rec.trackId,
          trackIndex:
            typeof rec.trackIndex === 'number' && Number.isFinite(rec.trackIndex)
              ? Math.max(0, Math.floor(rec.trackIndex))
              : 0,
          blockIndex:
            typeof rec.blockIndex === 'number' && Number.isFinite(rec.blockIndex)
              ? Math.max(0, Math.floor(rec.blockIndex))
              : 0,
          currentTime:
            typeof rec.currentTime === 'number' &&
            Number.isFinite(rec.currentTime)
              ? Math.max(0, rec.currentTime)
              : 0,
          duration:
            typeof rec.duration === 'number' && Number.isFinite(rec.duration)
              ? Math.max(0, rec.duration)
              : 0,
          completed: Boolean(rec.completed),
          updatedAt: incomingUpdatedAt || Date.now(),
        };
        restoredCount++;
      }
    }
    persistPlaybackHistory(next);
  }

  if (
    typeof incoming.lastStoryId === 'string' &&
    incoming.lastStoryId.trim().length > 0
  ) {
    saveLastStoryId(incoming.lastStoryId.trim());
  }

  return restoredCount;
}

