import type { AudioStory, ScriptCue, StoryTrack } from '../data/madamTypes';
import type { PauseLengthMode } from './userLibraryService';

export interface PausePresetConfig {
  id: PauseLengthMode;
  labelBn: string;
  commaMs: number;
  periodMs: number;
  dramaticMs: number;
  summaryBn: string;
}

export const GEMINI_CHUNK_CHAR_PRESETS = [1000, 1500, 2000, 3000, 4000] as const;

export const PAUSE_LENGTH_PRESETS: Record<PauseLengthMode, PausePresetConfig> = {
  short: {
    id: 'short',
    labelBn: 'ছোট',
    commaMs: 120,
    periodMs: 250,
    dramaticMs: 500,
    summaryBn: 'কমা ১২০ms · দাঁড়ি ২৫০ms · নাটকীয় ৫০০ms',
  },
  normal: {
    id: 'normal',
    labelBn: 'স্বাভাবিক',
    commaMs: 200,
    periodMs: 400,
    dramaticMs: 800,
    summaryBn: 'কমা ২০০ms · দাঁড়ি ৪০০ms · নাটকীয় ৮০০ms',
  },
  large: {
    id: 'large',
    labelBn: 'বড়',
    commaMs: 300,
    periodMs: 600,
    dramaticMs: 1000,
    summaryBn: 'কমা ৩০০ms · দাঁড়ি ৬০০ms · নাটকীয় ১০০০ms',
  },
};

const DRAMATIC_EMOTION_KEYWORDS = [
  'ভয়',
  'কান্না',
  'ফিসফিস',
  'বিষণ্ণ',
  'বিস্ময়',
  'রাগ',
  'উত্তেজনা',
  'আতঙ্ক',
  'বেদনা',
  'দীর্ঘশ্বাস',
  'স্তব্ধ',
  'whispers',
  'sobs',
  'gasps',
  'sighs',
];

/**
 * Computes pure app-generated silence (ms) to insert AFTER a cue/line.
 * Zero TTS credits used and never sends any break tag to any TTS engine.
 */
export function computeCueSilenceMs(
  cue: Pick<ScriptCue, 'text' | 'emotion' | 'intensity' | 'inlineTags'>,
  pauseLength: PauseLengthMode = 'normal'
): number {
  const preset = PAUSE_LENGTH_PRESETS[pauseLength] ?? PAUSE_LENGTH_PRESETS.normal;
  const text = (cue.text || '').trim();
  if (!text) return 0;

  const emotionBlob = [
    cue.emotion ?? '',
    ...(cue.inlineTags ?? []),
  ]
    .join(' ')
    .toLowerCase();

  const isDramatic =
    cue.intensity === 'high' ||
    text.includes('...') ||
    text.includes('…') ||
    text.includes('—') ||
    DRAMATIC_EMOTION_KEYWORDS.some((kw) => emotionBlob.includes(kw));

  if (isDramatic) {
    return preset.dramaticMs;
  }

  const lastChar = text.slice(-1);
  if (lastChar === '।' || lastChar === '?' || lastChar === '!' || lastChar === '.') {
    return preset.periodMs;
  }
  if (lastChar === ',' || lastChar === ';' || lastChar === ':' || lastChar === '—') {
    return preset.commaMs;
  }
  return preset.periodMs;
}

/**
 * Fast, deterministic 64-bit sync string hash (FNV-1a pair in hex) so React UI
 * and pre-build estimates can check line cache status synchronously without flicker.
 */
export function computeDeterministicHash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((h1 >>> 1) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${part1}${part2}`;
}

export interface LineCacheKeyInput {
  text: string;
  style?: string;
  emotion?: string;
  intensity?: string;
  pace?: string;
  inlineTags?: string[];
  voiceName: string;
  engine: string;
  lang?: string;
}

/**
 * Per-line cache key strictly based on (text + style + voice + engine + lang).
 * Deliberately excludes pauseLength/pauseAfterMs so changing pause presets never invalidates cache.
 */
export function computeLineAudioHash(input: LineCacheKeyInput): string {
  const normalized = JSON.stringify({
    t: (input.text || '').replace(/\s+/g, ' ').trim(),
    s: (input.style || '').trim(),
    em: (input.emotion || '').trim(),
    in: (input.intensity || '').trim(),
    pa: (input.pace || '').trim(),
    it: Array.isArray(input.inlineTags)
      ? [...input.inlineTags].sort()
      : [],
    v: (input.voiceName || 'Puck').trim(),
    e: (input.engine || 'auto').trim(),
    l: (input.lang || 'bn-BD').trim(),
  });
  return `ln_${computeDeterministicHash(normalized)}`;
}

// ---------------------------------------------------------------------------
// Persistent per-line cache index (tracks which line hashes already have audio)
// ---------------------------------------------------------------------------

const LINE_HASH_INDEX_KEY = 'golper_boi_line_hash_index_v1';

export function loadCachedLineHashes(): Set<string> {
  try {
    const raw = localStorage.getItem(LINE_HASH_INDEX_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.filter((x): x is string => typeof x === 'string'));
  } catch {
    return new Set();
  }
}

export function markLineHashesCached(hashes: string[]): void {
  if (hashes.length === 0) return;
  try {
    const current = loadCachedLineHashes();
    let changed = false;
    for (const h of hashes) {
      if (h && !current.has(h)) {
        current.add(h);
        changed = true;
      }
    }
    if (!changed) return;
    // Keep bounded (latest ~8000 hashes)
    const arr = Array.from(current);
    const trimmed = arr.length > 8000 ? arr.slice(arr.length - 8000) : arr;
    localStorage.setItem(LINE_HASH_INDEX_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

// ---------------------------------------------------------------------------
// Gemini merged-chunk cache index (distinct from Cartesia line-level cache)
// ---------------------------------------------------------------------------

const GEMINI_CHUNK_HASH_INDEX_KEY = 'golper_boi_gemini_chunk_hash_v1';

export function computeGeminiChunkHash(input: {
  parts: Array<{
    speakerTag: string;
    voiceName: string;
    style?: string;
    emotion?: string;
    intensity?: string;
    pace?: string;
    inlineTags?: string[];
    text: string;
  }>;
  engine: string;
  lang?: string;
}): string {
  const canonical = JSON.stringify({
    e: (input.engine || 'auto').trim(),
    l: (input.lang || 'bn-BD').trim(),
    p: input.parts.map((pt) => ({
      s: pt.speakerTag,
      v: pt.voiceName,
      st: (pt.style || '').trim(),
      em: (pt.emotion || '').trim(),
      in: (pt.intensity || '').trim(),
      pa: (pt.pace || '').trim(),
      it: Array.isArray(pt.inlineTags) ? [...pt.inlineTags].sort() : [],
      t: (pt.text || '').replace(/\s+/g, ' ').trim(),
    })),
  });
  return `gchk_${computeDeterministicHash(canonical)}`;
}

export function loadCachedGeminiChunkHashes(): Set<string> {
  try {
    const raw = localStorage.getItem(GEMINI_CHUNK_HASH_INDEX_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return new Set();
    return new Set(arr.filter((x): x is string => typeof x === 'string'));
  } catch {
    return new Set();
  }
}

export function markGeminiChunkHashCached(hash: string): void {
  if (!hash) return;
  try {
    const current = loadCachedGeminiChunkHashes();
    if (current.has(hash)) return;
    current.add(hash);
    const arr = Array.from(current);
    const trimmed = arr.length > 4000 ? arr.slice(arr.length - 4000) : arr;
    localStorage.setItem(GEMINI_CHUNK_HASH_INDEX_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

// ---------------------------------------------------------------------------
// Permanent Once-Per-Episode Director Cache
// ---------------------------------------------------------------------------

const DIRECTOR_CACHE_KEY = 'golper_boi_director_cache_v1';

export interface DirectorCacheRecord {
  trackId: string;
  scriptHash: string;
  analyzedAt: string;
  linesCount: number;
  modelUsed: string;
}

export function computeEpisodeScriptHash(track: StoryTrack): string {
  const canonical = track.cues
    .map((c) => `${c.speaker}|${c.text.replace(/\s+/g, ' ').trim()}`)
    .join('\n');
  return `dir_${computeDeterministicHash(canonical)}`;
}

function readAllDirectorRecords(): Record<string, DirectorCacheRecord> {
  try {
    const raw = localStorage.getItem(DIRECTOR_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function loadDirectorCacheRecord(
  trackId: string
): DirectorCacheRecord | null {
  const all = readAllDirectorRecords();
  return all[trackId] ?? null;
}

export function hasSavedDirectorResult(track: StoryTrack): boolean {
  const rec = loadDirectorCacheRecord(track.id);
  if (!rec) return false;
  return rec.scriptHash === computeEpisodeScriptHash(track);
}

export function saveDirectorCacheRecord(record: DirectorCacheRecord): void {
  try {
    const all = readAllDirectorRecords();
    all[record.trackId] = record;
    localStorage.setItem(DIRECTOR_CACHE_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
}

// ---------------------------------------------------------------------------
// Pre-Build Cost & Duration Estimate Calculator
// ---------------------------------------------------------------------------

export interface GenerationEstimate {
  storyTitle: string;
  trackCount: number;
  trackTitles: string[];
  totalLines: number;
  cachedLines: number;
  pendingLines: number;
  /** Total characters that will actually be synthesized (Cartesia credit basis). */
  pendingChars: number;
  /** Estimated Gemini audio duration in minutes (~850 Bengali chars per min). */
  estimatedGeminiMinutes: number;
  /** Number of merged Gemini TTS requests needed (max 2 speakers & max N chars each). */
  geminiRequestCount: number;
  /** Total merged chunks across selected tracks. */
  totalGeminiChunks: number;
  /** Already-cached merged chunks skipped at zero cost. */
  cachedGeminiChunks: number;
  /** Whether Gemini merge mode is enabled (false = line-by-line). */
  geminiMergeEnabled: boolean;
  /** Configured max characters per merged Gemini request. */
  geminiChunkMaxChars: number;
  engineLabel: string;
  forceRegenerate: boolean;
}

export function getNextTtsProviderOption(current: string): {
  id: 'gemini_25_flash' | 'gemini_25_pro' | 'cartesia' | 'google_free';
  labelBn: string;
} {
  switch (current) {
    case 'gemini':
      return { id: 'gemini_25_flash', labelBn: 'Gemini 2.5 Flash' };
    case 'gemini_25_flash':
      return { id: 'gemini_25_pro', labelBn: 'Gemini 2.5 Pro' };
    case 'gemini_25_pro':
      return { id: 'cartesia', labelBn: 'Cartesia Sonic' };
    case 'cartesia':
      return { id: 'google_free', labelBn: 'Google Free TTS' };
    default:
      return { id: 'cartesia', labelBn: 'Cartesia Sonic' };
  }
}

const CHARS_PER_MINUTE_BENGALI = 850;

export function formatBengaliDigits(num: number): string {
  const map = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/\d/g, (d) => map[Number(d)] ?? d);
}

export function getEngineDisplayLabel(engine: string): string {
  switch (engine) {
    case 'cartesia':
      return 'Cartesia Sonic';
    case 'gemini':
    case 'gemini_25_flash':
      return 'Gemini 3.8 / 2.5 Flash';
    case 'gemini_25_pro':
      return 'Gemini 2.5 Pro';
    case 'google_free':
      return 'Google Free TTS';
    default:
      return 'অটো (Gemini → Cartesia)';
  }
}

export function estimateAudioGeneration(params: {
  story: AudioStory;
  trackIds?: string[];
  cachedBlockCountByTrackId?: Map<string, number>;
  engine: string;
  lang: string;
  forceRegenerate?: boolean;
  geminiMergeEnabled?: boolean;
  geminiChunkMaxChars?: number;
}): GenerationEstimate {
  const {
    story,
    trackIds,
    cachedBlockCountByTrackId,
    engine,
    lang,
    forceRegenerate = false,
    geminiMergeEnabled = true,
    geminiChunkMaxChars = 1500,
  } = params;
  const maxChunkChars = Math.min(6000, Math.max(500, Math.round(geminiChunkMaxChars)));
  const targetTracks =
    trackIds && trackIds.length > 0
      ? story.tracks.filter((t) => trackIds.includes(t.id))
      : story.tracks;

  const cachedLineHashes = forceRegenerate
    ? new Set<string>()
    : loadCachedLineHashes();
  const cachedChunkHashes = forceRegenerate
    ? new Set<string>()
    : loadCachedGeminiChunkHashes();

  let totalLines = 0;
  let cachedLines = 0;
  let pendingLines = 0;
  let pendingChars = 0;
  let totalGeminiChunks = 0;
  let cachedGeminiChunks = 0;
  let geminiRequestCount = 0;

  for (const track of targetTracks) {
    const trackHasCachedBlocks =
      !forceRegenerate && (cachedBlockCountByTrackId?.get(track.id) ?? 0) > 0;

    // Group cues into merged Gemini chunks (max 2 speakers, max N chars)
    let chunkCues: ScriptCue[] = [];
    let chunkSpeakers = new Map<string, string>();
    let chunkChars = 0;

    const flushChunk = () => {
      if (chunkCues.length === 0) return;
      totalGeminiChunks++;
      const chunkHash = computeGeminiChunkHash({
        parts: chunkCues.map((c) => ({
          speakerTag: c.speaker,
          voiceName:
            story.characterDirections?.find((ch) => ch.speaker === c.speaker)
              ?.prebuiltVoice ?? story.defaultVoice,
          style: c.delivery ?? '',
          emotion: c.emotion,
          intensity: c.intensity,
          pace: c.pace,
          inlineTags: c.inlineTags,
          text: c.text,
        })),
        engine,
        lang,
      });
      const allLinesAlreadyCached =
        !forceRegenerate &&
        chunkCues.every((c) => {
          const lh = computeLineAudioHash({
            text: (c.text || '').trim(),
            style: c.delivery ?? '',
            emotion: c.emotion,
            intensity: c.intensity,
            pace: c.pace,
            inlineTags: c.inlineTags,
            voiceName:
              story.characterDirections?.find((ch) => ch.speaker === c.speaker)
                ?.prebuiltVoice ?? story.defaultVoice,
            engine,
            lang,
          });
          return cachedLineHashes.has(lh);
        });
      if (!forceRegenerate && (cachedChunkHashes.has(chunkHash) || allLinesAlreadyCached)) {
        cachedGeminiChunks++;
      } else {
        geminiRequestCount++;
      }
      chunkCues = [];
      chunkSpeakers = new Map();
      chunkChars = 0;
    };

    for (const cue of track.cues) {
      const clean = (cue.text || '').trim();
      if (!clean) continue;
      totalLines++;
      const voice =
        story.characterDirections?.find((c) => c.speaker === cue.speaker)
          ?.prebuiltVoice ?? story.defaultVoice;
      const hash = computeLineAudioHash({
        text: clean,
        style: cue.delivery ?? '',
        emotion: cue.emotion,
        intensity: cue.intensity,
        pace: cue.pace,
        inlineTags: cue.inlineTags,
        voiceName: voice,
        engine,
        lang,
      });
      if (!forceRegenerate && (cachedLineHashes.has(hash) || trackHasCachedBlocks)) {
        if (cachedLineHashes.has(hash)) {
          cachedLines++;
        } else {
          pendingLines++;
          pendingChars += clean.length;
        }
      } else {
        pendingLines++;
        pendingChars += clean.length;
      }

      if (!geminiMergeEnabled) {
        // Line-by-line mode: every cue is its own request
        chunkCues.push(cue);
        chunkSpeakers.set(cue.speaker, voice);
        chunkChars += clean.length;
        flushChunk();
        continue;
      }

      const alreadyHasSpeaker = chunkSpeakers.has(cue.speaker);
      const voiceConflict = Array.from(chunkSpeakers.entries()).some(
        ([sp, v]) => sp !== cue.speaker && v === voice
      );
      const wouldExceedSpeakers = !alreadyHasSpeaker && chunkSpeakers.size >= 2;
      const wouldExceedChars =
        chunkCues.length > 0 && chunkChars + clean.length > maxChunkChars;
      const isHighIntensityStart =
        chunkCues.length > 0 && cue.intensity === 'high';
      if (
        chunkCues.length > 0 &&
        (wouldExceedSpeakers ||
          voiceConflict ||
          wouldExceedChars ||
          isHighIntensityStart)
      ) {
        flushChunk();
      }
      chunkCues.push(cue);
      chunkSpeakers.set(cue.speaker, voice);
      chunkChars += clean.length;
    }
    flushChunk();
  }

  const estimatedGeminiMinutes =
    pendingChars > 0
      ? Math.max(0.1, Number((pendingChars / CHARS_PER_MINUTE_BENGALI).toFixed(1)))
      : 0;

  return {
    storyTitle: story.title,
    trackCount: targetTracks.length,
    trackTitles: targetTracks.map((t) => t.title),
    totalLines,
    cachedLines,
    pendingLines,
    pendingChars,
    estimatedGeminiMinutes,
    geminiRequestCount,
    totalGeminiChunks,
    cachedGeminiChunks,
    geminiMergeEnabled,
    geminiChunkMaxChars: maxChunkChars,
    engineLabel: getEngineDisplayLabel(engine),
    forceRegenerate,
  };
}

/**
 * Generates pure PCM 16-bit mono silence bytes wrapped as a base64 WAV chunk
 * so the app can inject pauses without paying any TTS credits.
 */
export function generateSilenceWavBase64(
  durationMs: number,
  sampleRate = 24000
): string {
  const safeMs = Math.max(0, Math.min(2000, Math.round(durationMs)));
  const numSamples = Math.floor((sampleRate * safeMs) / 1000);
  const dataSize = numSamples * 2;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  writeStr(32, '');
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  // PCM data is already zero-filled (pure silence)

  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}
