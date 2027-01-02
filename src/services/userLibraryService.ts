/**
 * Lightweight localStorage-backed store for user library organization,
 * bookmarks & notes, listening statistics, audio polish options,
 * and Wi-Fi-only audio build preference.
 */

import type { AudioStory } from '../data/madamTypes';

export type StoryFolderCategory =
  | 'horror'
  | 'comedy'
  | 'romantic'
  | 'drama'
  | 'thriller'
  | 'mystery'
  | 'other';

export const STORY_FOLDER_CATEGORIES: Array<{
  id: StoryFolderCategory;
  label: string;
}> = [
  { id: 'horror', label: 'হরর' },
  { id: 'comedy', label: 'কমেডি' },
  { id: 'romantic', label: 'রোমান্টিক' },
  { id: 'drama', label: 'ড্রামা' },
  { id: 'thriller', label: 'থ্রিলার' },
  { id: 'mystery', label: 'রহস্য' },
  { id: 'other', label: 'অন্যান্য' },
];

export function getStoryCategoryLabel(cat?: string | null): string {
  const found = STORY_FOLDER_CATEGORIES.find((c) => c.id === cat);
  return found?.label ?? 'অন্যান্য';
}

export interface BookmarkItem {
  id: string;
  storyId: string;
  trackId: string;
  trackTitle: string;
  trackIndex: number;
  blockIndex: number;
  timeSec: number;
  episodeTimeSec: number;
  note: string;
  snippet: string;
  createdAt: string;
}

export interface ListeningStatsSnapshot {
  dailySeconds: Record<string, number>;
  totalSeconds: number;
}

export type SfxLevelMode = 'off' | 'low' | 'medium';
export type PauseLengthMode = 'short' | 'normal' | 'large';

export type AudioCompressionBitrate = 48 | 64 | 96;

export interface AudioPolishPrefs {
  normalizeVolume: boolean;
  trimSilence: boolean;
  wifiOnlyBuild: boolean;
  sfxLevel: SfxLevelMode;
  pauseLength: PauseLengthMode;
  /** Enable merging adjacent Gemini TTS lines (default true; off = line-by-line). */
  geminiMergeEnabled: boolean;
  /** Max characters per merged Gemini TTS request chunk (default 1500). */
  geminiChunkMaxChars: number;
  /** Compress final WAV clips to mono MP3 before saving to offline storage (default true). */
  audioCompressionEnabled: boolean;
  /** MP3 compression bitrate in kbps (default 64). */
  audioCompressionBitrate: AudioCompressionBitrate;
}

const BOOKMARKS_KEY = 'golper_boi_bookmarks_v1';
const FAVORITES_KEY = 'golper_boi_favorites_v1';
const CATEGORIES_KEY = 'golper_boi_story_categories_v1';
const STATS_KEY = 'golper_boi_listening_stats_v1';
const POLISH_PREFS_KEY = 'golper_boi_audio_polish_prefs_v1';

type Listener = () => void;
const listeners = new Set<Listener>();

function emitChange(): void {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // Ignore subscriber error
    }
  }
}

export function subscribeUserLibrary(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota / private browsing errors
  }
}

// ---------------------------------------------------------------------------
// Bookmarks & Notes
// ---------------------------------------------------------------------------

export function loadBookmarks(storyId?: string): BookmarkItem[] {
  const all = safeReadJson<BookmarkItem[]>(BOOKMARKS_KEY, []);
  const list = Array.isArray(all) ? all : [];
  const filtered = storyId ? list.filter((b) => b.storyId === storyId) : list;
  return filtered.sort((a, b) =>
    String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
  );
}

export function addBookmark(
  item: Omit<BookmarkItem, 'id' | 'createdAt'>
): BookmarkItem {
  const all = loadBookmarks();
  const created: BookmarkItem = {
    ...item,
    id: `bm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    note: item.note.trim().slice(0, 240),
    snippet: item.snippet.trim().slice(0, 140),
    createdAt: new Date().toISOString(),
  };
  safeWriteJson(BOOKMARKS_KEY, [created, ...all].slice(0, 300));
  emitChange();
  return created;
}

export function updateBookmarkNote(id: string, note: string): void {
  const all = loadBookmarks();
  const next = all.map((b) =>
    b.id === id ? { ...b, note: note.trim().slice(0, 240) } : b
  );
  safeWriteJson(BOOKMARKS_KEY, next);
  emitChange();
}

export function deleteBookmark(id: string): void {
  const all = loadBookmarks();
  safeWriteJson(
    BOOKMARKS_KEY,
    all.filter((b) => b.id !== id)
  );
  emitChange();
}

export function deleteBookmarksForStory(storyId: string): void {
  const all = loadBookmarks();
  safeWriteJson(
    BOOKMARKS_KEY,
    all.filter((b) => b.storyId !== storyId)
  );
  emitChange();
}

// ---------------------------------------------------------------------------
// Favorites
// ---------------------------------------------------------------------------

export function loadFavoriteStoryIds(): Set<string> {
  const arr = safeReadJson<string[]>(FAVORITES_KEY, []);
  return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : []);
}

export function toggleFavoriteStory(storyId: string): boolean {
  const set = loadFavoriteStoryIds();
  let isFav = false;
  if (set.has(storyId)) {
    set.delete(storyId);
    isFav = false;
  } else {
    set.add(storyId);
    isFav = true;
  }
  safeWriteJson(FAVORITES_KEY, Array.from(set));
  emitChange();
  return isFav;
}

// ---------------------------------------------------------------------------
// Story Categories / Folders
// ---------------------------------------------------------------------------

export function loadStoryCategories(): Record<string, StoryFolderCategory> {
  const raw = safeReadJson<Record<string, StoryFolderCategory>>(CATEGORIES_KEY, {});
  return raw && typeof raw === 'object' ? raw : {};
}

export function setStoryCategory(
  storyId: string,
  category: StoryFolderCategory
): void {
  const map = loadStoryCategories();
  map[storyId] = category;
  safeWriteJson(CATEGORIES_KEY, map);
  emitChange();
}

// Curated script-verified defaults for built-in stories
const BUILTIN_STORY_CATEGORIES: Record<string, StoryFolderCategory> = {
  'story-oshoriri': 'horror',
  'story-nokul': 'horror',
  'story-petnir-jamai': 'drama',
  'story-ek-mutho-bhalobasha': 'romantic',
  'story-madam': 'drama',
  'story-solaimaner-pora': 'drama',
  'story-himu-dhrubotara': 'mystery',
};

const GENRE_PATTERNS: Array<{
  id: Exclude<StoryFolderCategory, 'other'>;
  regex: RegExp;
  minScore: number;
}> = [
  {
    id: 'horror',
    regex:
      /(ভৌতিক|অশরীরী|পেত্নী|পেতনি|ভূত|ভুতুড়ে|ভুতুড়ে|কবরস্থান|কবর|শ্মশান|অতৃপ্ত\s*আত্মা|আত্মা|জিন|শয়তান|শয়তান|ডাইনি|পিশাচ|আতঙ্ক|ভয়ংকর|ভয়ঙ্কর|ভয়ংকর|ভয়ঙ্কর|ভয়াবহ|ভয়াবহ|অলৌকিক|রক্তাক্ত|কঙ্কাল|প্রেত|মড়া|মড়া|horror|ghost|haunted|paranormal)/g,
    minScore: 2,
  },
  {
    id: 'comedy',
    regex:
      /(হাস্যরসাত্মক|হাস্যরস|কমেডি|হাওয়াই\s*মিঠাই|হাওয়াই\s*মিঠাই|দুষ্টামি|বলদ|পাগল\s*শ্বশুর|ফাজলাম[িী]|কৌতুক|রসিকতা|হাসির\s*গল্প|ঠাট্টা|মজার\s*ঘটনা|comedy|funny|humor)/g,
    minScore: 2,
  },
  {
    id: 'mystery',
    regex:
      /(রহস্যময়|রহস্যময়|রহস্য|খুনের|খুন|গোয়েন্দা|গোয়েন্দা|তদন্ত|সন্দেহ|সাক্ষী|গোপন\s*সত্য|লাশ|সাসপেন্স|mystery|detective|investigation|clue|suspense)/g,
    minScore: 2,
  },
  {
    id: 'thriller',
    regex:
      /(থ্রিলার|শ্বাসরুদ্ধ|অপহরণ|পলায়ন|পলায়ন|বন্দুক|পিস্তল|হুমকি|ব্ল্যাকমেইল|খুনি|অপরাধ|ছিনতাই|ডাকাত|গুম|সন্ত্রাস|জিম্মি|thriller|crime|kidnap|blackmail)/g,
    minScore: 2,
  },
  {
    id: 'romantic',
    regex:
      /(ভালোবাসা|ভালবাসা|ভালোবাসি|ভালবাসি|প্রেমিকা|প্রেমিক|প্রেম|রোমান্টিক|অভিমান|হৃদয়|হৃদয়|মনের\s*মানুষ|বিয়ের\s*প্রস্তাব|প্রণয়|প্রণয়|চুমু|ডেটিং|romantic|romance|love\s*story)/g,
    minScore: 2,
  },
  {
    id: 'drama',
    regex:
      /(অডিও\s*ড্রামা|অডিও\s*নাটক|পারিবারিক|সংসার|জীবনযুদ্ধ|কষ্ট|যন্ত্রণা|অপেক্ষা|বিচ্ছেদ|স্বপ্ন|সংগ্রাম|চাকরি|বিশ্ববিদ্যালয়|ভার্সিটি|ক্লাসরুম|ম্যাডাম|কলেজ|drama|emotional)/g,
    minScore: 2,
  },
];

function countMatches(text: string, regex: RegExp): number {
  const re = new RegExp(regex.source, regex.flags);
  const matches = text.match(re);
  return matches ? matches.length : 0;
}

export function classifyStoryFromScript(story: AudioStory): StoryFolderCategory {
  if (BUILTIN_STORY_CATEGORIES[story.id]) {
    return BUILTIN_STORY_CATEGORIES[story.id];
  }
  if (story.id.startsWith('story-hm-')) {
    return 'comedy';
  }

  // High-signal metadata: title, subtitle, author, episode titles/subtitles, character names
  const speakerNames = new Set<string>();
  const sampleCues: string[] = [];
  const trackMeta: string[] = [];

  for (const track of story.tracks) {
    trackMeta.push(`${track.title} ${track.subtitle ?? ''}`);
    for (const cue of track.cues) {
      if (cue.speaker) speakerNames.add(cue.speaker);
      if (sampleCues.length < 180 && cue.text) {
        sampleCues.push(cue.text);
      }
    }
  }

  const metaText = [
    story.title,
    story.subtitle,
    story.author,
    ...trackMeta,
    ...Array.from(speakerNames),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const bodyText = sampleCues.join(' ').toLowerCase();

  // Compute weighted score (metadata/speakers weighted 4x stronger than body hits)
  let bestCat: StoryFolderCategory = 'other';
  let bestScore = 0;

  for (const g of GENRE_PATTERNS) {
    const metaHits = countMatches(metaText, g.regex);
    const bodyHits = countMatches(bodyText, g.regex);
    const score = metaHits * 4 + Math.min(bodyHits, 18);
    if (score >= g.minScore && score > bestScore) {
      bestScore = score;
      bestCat = g.id;
    }
  }

  // Subtle tie-breaker: if subtitle explicitly says 'হাস্যরসাত্মক' -> comedy
  if (metaText.includes('হাস্যরসাত্মক') || metaText.includes('হাওয়াই মিঠাই')) {
    return 'comedy';
  }
  if (metaText.includes('ভৌতিক') || metaText.includes('পেত্নী') || metaText.includes('অশরীরী')) {
    return 'horror';
  }

  return bestCat;
}

export function resolveStoryCategory(
  storyOrId: string | AudioStory,
  fallbackText?: string
): StoryFolderCategory {
  const storyId = typeof storyOrId === 'string' ? storyOrId : storyOrId.id;
  const saved = loadStoryCategories()[storyId];
  if (saved) return saved;

  if (typeof storyOrId !== 'string') {
    return classifyStoryFromScript(storyOrId);
  }

  if (BUILTIN_STORY_CATEGORIES[storyId]) {
    return BUILTIN_STORY_CATEGORIES[storyId];
  }
  if (storyId.startsWith('story-hm-')) {
    return 'comedy';
  }

  const hay = (fallbackText ?? '').toLowerCase();
  for (const g of GENRE_PATTERNS) {
    if (countMatches(hay, g.regex) > 0) return g.id;
  }
  return 'other';
}

// ---------------------------------------------------------------------------
// Listening Stats
// ---------------------------------------------------------------------------

function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadListeningStats(): ListeningStatsSnapshot {
  const raw = safeReadJson<ListeningStatsSnapshot>(STATS_KEY, {
    dailySeconds: {},
    totalSeconds: 0,
  });
  return {
    dailySeconds:
      raw?.dailySeconds && typeof raw.dailySeconds === 'object'
        ? raw.dailySeconds
        : {},
    totalSeconds: Number.isFinite(raw?.totalSeconds) ? Math.max(0, raw.totalSeconds) : 0,
  };
}

let pendingListeningSec = 0;
let lastStatsFlushAt = 0;

export function recordListeningSeconds(deltaSec: number, forceFlush = false): void {
  if (!Number.isFinite(deltaSec) || deltaSec <= 0 || deltaSec > 30) return;
  pendingListeningSec += deltaSec;
  const now = Date.now();
  if (!forceFlush && pendingListeningSec < 10 && now - lastStatsFlushAt < 15000) {
    return;
  }
  const add = pendingListeningSec;
  pendingListeningSec = 0;
  lastStatsFlushAt = now;

  const stats = loadListeningStats();
  const todayKey = getTodayDateKey();
  stats.dailySeconds[todayKey] = (stats.dailySeconds[todayKey] ?? 0) + add;
  stats.totalSeconds += add;

  // Keep rolling 35 days of daily history
  const keys = Object.keys(stats.dailySeconds).sort();
  if (keys.length > 35) {
    for (const oldKey of keys.slice(0, keys.length - 35)) {
      delete stats.dailySeconds[oldKey];
    }
  }
  safeWriteJson(STATS_KEY, stats);
  emitChange();
}

export function getListeningSummary(stats: ListeningStatsSnapshot = loadListeningStats()): {
  todayMinutes: number;
  weekMinutes: number;
  totalMinutes: number;
} {
  const today = new Date();
  const todayKey = getTodayDateKey(today);
  const todaySec = stats.dailySeconds[todayKey] ?? 0;

  let weekSec = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    weekSec += stats.dailySeconds[getTodayDateKey(d)] ?? 0;
  }

  return {
    todayMinutes: Math.round(todaySec / 60),
    weekMinutes: Math.round(weekSec / 60),
    totalMinutes: Math.round(stats.totalSeconds / 60),
  };
}

// ---------------------------------------------------------------------------
// Audio Polish & Wi-Fi-Only Build Preferences
// ---------------------------------------------------------------------------

export function loadAudioPolishPrefs(): AudioPolishPrefs {
  const raw = safeReadJson<Partial<AudioPolishPrefs>>(POLISH_PREFS_KEY, {});
  const sfxLevel: SfxLevelMode =
    raw?.sfxLevel === 'off' || raw?.sfxLevel === 'medium' || raw?.sfxLevel === 'low'
      ? raw.sfxLevel
      : 'low';
  const pauseLength: PauseLengthMode =
    raw?.pauseLength === 'short' ||
    raw?.pauseLength === 'large' ||
    raw?.pauseLength === 'normal'
      ? raw.pauseLength
      : 'normal';
  const geminiMergeEnabled =
    typeof raw?.geminiMergeEnabled === 'boolean' ? raw.geminiMergeEnabled : true;
  const rawChunkChars = Number(raw?.geminiChunkMaxChars);
  const geminiChunkMaxChars = Number.isFinite(rawChunkChars)
    ? Math.min(6000, Math.max(500, Math.round(rawChunkChars)))
    : 1500;
  const audioCompressionEnabled =
    typeof raw?.audioCompressionEnabled === 'boolean'
      ? raw.audioCompressionEnabled
      : true;
  const rawBitrate = Number(raw?.audioCompressionBitrate);
  const audioCompressionBitrate: AudioCompressionBitrate =
    rawBitrate === 48 || rawBitrate === 64 || rawBitrate === 96 ? rawBitrate : 64;
  return {
    normalizeVolume:
      typeof raw?.normalizeVolume === 'boolean' ? raw.normalizeVolume : true,
    trimSilence: typeof raw?.trimSilence === 'boolean' ? raw.trimSilence : true,
    wifiOnlyBuild:
      typeof raw?.wifiOnlyBuild === 'boolean' ? raw.wifiOnlyBuild : false,
    sfxLevel,
    pauseLength,
    geminiMergeEnabled,
    geminiChunkMaxChars,
    audioCompressionEnabled,
    audioCompressionBitrate,
  };
}

export function saveAudioPolishPrefs(next: AudioPolishPrefs): void {
  safeWriteJson(POLISH_PREFS_KEY, next);
  emitChange();
}
