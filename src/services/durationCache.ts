import { Preferences } from '@capacitor/preferences';
import type { AudioStory, StoryTrack } from '../data/madamTypes';
import { inferStoryDefaultVoice } from '../data/storiesRegistry';

const DURATION_CACHE_KEY = 'golper_boi_block_durations_v1';

// Estimated speaking pace fallback for ungenerated Bengali audio (~0.075s per char)
const DEFAULT_SEC_PER_CHAR = 0.075;

export interface BlockDurationMap {
  [blockId: string]: number;
}

export interface TimelineDurationInfo {
  totalSec: number;
  isEstimated: boolean;
  measuredBlocks: number;
  totalBlocks: number;
  blockDurations: number[];
  blockOffsets: number[];
  blockIsExact: boolean[];
}

export interface StoryDurationSummary {
  totalSec: number;
  isEstimated: boolean;
  measuredBlocks: number;
  totalBlocks: number;
  byTrackId: Record<string, TimelineDurationInfo>;
}

let memoryMap: BlockDurationMap | null = null;
let hydratePromise: Promise<BlockDurationMap> | null = null;
let persistTimer: number | null = null;
const listeners = new Set<(map: BlockDurationMap) => void>();

function safeParseMap(raw: string | null | undefined): BlockDurationMap {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const out: BlockDurationMap = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0.1) {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function emit(): void {
  const snapshot = { ...(memoryMap ?? {}) };
  for (const fn of listeners) {
    try {
      fn(snapshot);
    } catch {
      // Ignore listener errors
    }
  }
}

function schedulePersist(): void {
  if (!memoryMap) return;
  const serialized = JSON.stringify(memoryMap);
  try {
    localStorage.setItem(DURATION_CACHE_KEY, serialized);
  } catch {
    // Ignore quota issues
  }
  if (persistTimer !== null) {
    window.clearTimeout(persistTimer);
  }
  persistTimer = window.setTimeout(() => {
    persistTimer = null;
    void Preferences.set({
      key: DURATION_CACHE_KEY,
      value: serialized,
    }).catch(() => undefined);
  }, 400);
}

export function loadBlockDurations(): BlockDurationMap {
  if (memoryMap) return memoryMap;
  try {
    memoryMap = safeParseMap(localStorage.getItem(DURATION_CACHE_KEY));
  } catch {
    memoryMap = {};
  }
  return memoryMap;
}

export async function hydrateBlockDurationsAsync(): Promise<BlockDurationMap> {
  if (hydratePromise) return hydratePromise;
  hydratePromise = (async () => {
    const local = loadBlockDurations();
    try {
      const res = await Preferences.get({ key: DURATION_CACHE_KEY });
      if (res.value) {
        const prefMap = safeParseMap(res.value);
        memoryMap = { ...prefMap, ...local };
        try {
          localStorage.setItem(DURATION_CACHE_KEY, JSON.stringify(memoryMap));
        } catch {
          // Ignore
        }
        emit();
      }
    } catch {
      // Keep local values
    }
    return memoryMap ?? {};
  })();
  return hydratePromise;
}

export function subscribeBlockDurations(
  listener: (map: BlockDurationMap) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setBlockDuration(
  blockId: string,
  durationSec: number,
  options?: { sceneKey?: string }
): void {
  if (!blockId || !Number.isFinite(durationSec) || durationSec <= 0.1) return;
  const map = loadBlockDurations();
  const rounded = Math.round(durationSec * 100) / 100;
  let changed = false;

  if (map[blockId] === undefined || Math.abs(map[blockId] - rounded) >= 0.2) {
    map[blockId] = rounded;
    changed = true;
  }

  if (options?.sceneKey) {
    const keyEntry = `sk:${options.sceneKey}`;
    if (
      map[keyEntry] === undefined ||
      Math.abs(map[keyEntry] - rounded) >= 0.2
    ) {
      map[keyEntry] = rounded;
      changed = true;
    }
  }

  if (changed) {
    schedulePersist();
    emit();
  }
}

export function setBlockDurationsBatch(
  entries: Array<{ blockId?: string; sceneKey?: string; durationSec: number }>
): void {
  if (entries.length === 0) return;
  const map = loadBlockDurations();
  let changed = false;
  for (const item of entries) {
    if (!Number.isFinite(item.durationSec) || item.durationSec <= 0.1) continue;
    const rounded = Math.round(item.durationSec * 100) / 100;
    if (
      item.blockId &&
      (map[item.blockId] === undefined ||
        Math.abs(map[item.blockId] - rounded) >= 0.2)
    ) {
      map[item.blockId] = rounded;
      changed = true;
    }
    if (item.sceneKey) {
      const k = `sk:${item.sceneKey}`;
      if (map[k] === undefined || Math.abs(map[k] - rounded) >= 0.2) {
        map[k] = rounded;
        changed = true;
      }
    }
  }
  if (changed) {
    schedulePersist();
    emit();
  }
}

export function getBlockDuration(
  blockId: string,
  map?: BlockDurationMap,
  sceneKey?: string
): number | undefined {
  const src = map ?? loadBlockDurations();
  const byId = src[blockId];
  if (typeof byId === 'number' && byId > 0) return byId;
  if (sceneKey) {
    const byKey = src[`sk:${sceneKey}`];
    if (typeof byKey === 'number' && byKey > 0) return byKey;
  }
  return undefined;
}

export function buildBlockIdFromTrackAndIndex(
  trackId: string,
  blockIndex: number
): string {
  return `${trackId}-blk${(blockIndex + 1).toString().padStart(2, '0')}`;
}

export function deleteBlockDurationsByTrack(trackId: string): void {
  if (!trackId) return;
  const map = loadBlockDurations();
  const blkPrefix = `${trackId}-blk`;
  let changed = false;
  for (const k of Object.keys(map)) {
    if (k.startsWith(blkPrefix) || k.includes(`::${trackId}::`) || k.includes(`_${trackId}_`)) {
      delete map[k];
      changed = true;
    }
  }
  if (changed) {
    schedulePersist();
    emit();
  }
}

export function clearAllBlockDurations(): void {
  memoryMap = {};
  try {
    localStorage.removeItem(DURATION_CACHE_KEY);
  } catch {
    // Ignore
  }
  void Preferences.remove({ key: DURATION_CACHE_KEY }).catch(() => undefined);
  emit();
}

/**
 * Extracts exact audio duration in seconds from WAV bytes by reading the RIFF header
 * (supports any sample rate, bit depth, and channel count).
 */
export function extractWavDurationSeconds(bytes: Uint8Array): number | null {
  if (
    bytes.length < 44 ||
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== 'RIFF' ||
    String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) !== 'WAVE'
  ) {
    return null;
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let byteRate = 0;
  let dataSize = 0;
  let offset = 12;

  while (offset + 8 <= bytes.length) {
    const chunkId = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
    const chunkSize = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;

    if (chunkId === 'fmt ' && dataStart + 12 <= bytes.length) {
      byteRate = view.getUint32(dataStart + 8, true);
    } else if (chunkId === 'data') {
      dataSize = chunkSize;
      if (dataStart + dataSize > bytes.length) {
        dataSize = Math.max(0, bytes.length - dataStart);
      }
      break;
    }

    offset = dataStart + chunkSize + (chunkSize % 2);
  }

  if (byteRate <= 0 || dataSize <= 0) return null;
  const sec = dataSize / byteRate;
  return Number.isFinite(sec) && sec > 0 ? sec : null;
}

/**
 * Computes exact + estimated timeline for a track's scene blocks.
 * If all blocks have exact measured durations, `isEstimated` is false.
 */
export function computeBlocksTimeline(
  blocks: Array<{ id: string; totalChars: number }>,
  durationMap: BlockDurationMap,
  options?: {
    fallbackEstimatedSeconds?: number;
    activeBlockIndex?: number;
    activeBlockExactSec?: number;
  }
): TimelineDurationInfo {
  const count = blocks.length;
  if (count === 0) {
    const fallback =
      options?.fallbackEstimatedSeconds && options.fallbackEstimatedSeconds > 0
        ? options.fallbackEstimatedSeconds
        : 0;
    return {
      totalSec: fallback,
      isEstimated: fallback > 0,
      measuredBlocks: 0,
      totalBlocks: 0,
      blockDurations: [],
      blockOffsets: [],
      blockIsExact: [],
    };
  }

  let measuredChars = 0;
  let measuredSecs = 0;
  let totalChars = 0;
  let measuredBlocks = 0;

  for (let i = 0; i < count; i++) {
    const blk = blocks[i];
    const chars = Math.max(1, blk.totalChars || 1);
    totalChars += chars;
    const exact =
      options?.activeBlockIndex === i &&
      options.activeBlockExactSec &&
      options.activeBlockExactSec > 0
        ? options.activeBlockExactSec
        : durationMap[blk.id];
    if (typeof exact === 'number' && exact > 0) {
      measuredChars += chars;
      measuredSecs += exact;
      measuredBlocks++;
    }
  }

  const fallbackTotal =
    options?.fallbackEstimatedSeconds && options.fallbackEstimatedSeconds > 0
      ? options.fallbackEstimatedSeconds
      : totalChars * DEFAULT_SEC_PER_CHAR;

  const secPerChar =
    measuredChars > 0 && measuredSecs > 0
      ? measuredSecs / measuredChars
      : fallbackTotal / Math.max(1, totalChars);

  const blockDurations: number[] = [];
  const blockOffsets: number[] = [];
  const blockIsExact: boolean[] = [];
  let acc = 0;

  for (let i = 0; i < count; i++) {
    blockOffsets.push(acc);
    const blk = blocks[i];
    const exact =
      options?.activeBlockIndex === i &&
      options.activeBlockExactSec &&
      options.activeBlockExactSec > 0
        ? options.activeBlockExactSec
        : durationMap[blk.id];
    const hasExact = typeof exact === 'number' && exact > 0;
    const dur = hasExact
      ? exact
      : Math.max(1, Math.max(1, blk.totalChars || 1) * secPerChar);
    blockDurations.push(dur);
    blockIsExact.push(hasExact);
    acc += dur;
  }

  return {
    totalSec: acc,
    isEstimated: measuredBlocks < count,
    measuredBlocks,
    totalBlocks: count,
    blockDurations,
    blockOffsets,
    blockIsExact,
  };
}

export function computeStoryDurationSummary(
  story: AudioStory,
  durationMap: BlockDurationMap,
  buildBlocksFn: (
    track: StoryTrack,
    defaultVoice: ReturnType<typeof inferStoryDefaultVoice>,
    characterDirections?: AudioStory['characterDirections']
  ) => Array<{ id: string; totalChars: number }>
): StoryDurationSummary {
  const defaultVoice = inferStoryDefaultVoice(story);
  let totalSec = 0;
  let measuredBlocks = 0;
  let totalBlocks = 0;
  const byTrackId: Record<string, TimelineDurationInfo> = {};

  for (const track of story.tracks) {
    const blocks = buildBlocksFn(track, defaultVoice, story.characterDirections);
    const info = computeBlocksTimeline(blocks, durationMap, {
      fallbackEstimatedSeconds: track.estimatedSeconds,
    });
    byTrackId[track.id] = info;
    totalSec += info.totalSec;
    measuredBlocks += info.measuredBlocks;
    totalBlocks += info.totalBlocks;
  }

  return {
    totalSec,
    isEstimated: totalBlocks === 0 || measuredBlocks < totalBlocks,
    measuredBlocks,
    totalBlocks,
    byTrackId,
  };
}

/**
 * Formats seconds as H:MM (hours:minutes) with optional "~" prefix when estimated.
 * Always rounds up partial non-zero minutes to at least 0:01 so short tracks never look empty.
 */
export function formatDurationHm(
  seconds: number,
  isEstimated = false
): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return isEstimated ? '~0:00' : '0:00';
  }
  const totalMins = Math.max(1, Math.round(seconds / 60));
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const core = `${hours}:${mins.toString().padStart(2, '0')}`;
  return isEstimated ? `~${core}` : core;
}

/**
 * Formats playback clock as M:SS (or H:MM:SS when >= 1 hour) with optional "~" prefix.
 */
export function formatPlaybackClock(
  seconds: number,
  isEstimated = false
): string {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return isEstimated ? '~0:00' : '0:00';
  }
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const core =
    hours > 0
      ? `${hours}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
      : `${mins}:${secs.toString().padStart(2, '0')}`;
  return isEstimated ? `~${core}` : core;
}
