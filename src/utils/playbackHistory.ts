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

export type PlaybackHistoryMap = Record<string, PlaybackPositionRecord>;

export function loadPlaybackHistory(): PlaybackHistoryMap {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as PlaybackHistoryMap;
  } catch {
    return {};
  }
}

function persistPlaybackHistory(map: PlaybackHistoryMap): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota errors
  }
}

export function savePlaybackPosition(record: PlaybackPositionRecord): PlaybackHistoryMap {
  const map = loadPlaybackHistory();
  map[record.storyId] = {
    ...record,
    currentTime: Number.isFinite(record.currentTime) ? Math.max(0, record.currentTime) : 0,
    duration: Number.isFinite(record.duration) ? Math.max(0, record.duration) : 0,
    updatedAt: record.updatedAt || Date.now(),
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

export function removeStoryPlaybackPosition(storyId: string): PlaybackHistoryMap {
  const map = loadPlaybackHistory();
  if (storyId in map) {
    delete map[storyId];
    persistPlaybackHistory(map);
  }
  return map;
}
