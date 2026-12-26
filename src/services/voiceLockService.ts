import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type {
  AudioStory,
  PrebuiltVoiceName,
  ScriptCharacterDirection,
  SpeakerGender,
} from '../data/madamTypes';
import {
  inferStoryDefaultVoice,
  isFemaleVoiceName,
  resolveVoiceForSpeaker,
} from '../data/storiesRegistry';

export type VoiceLockEngine =
  | 'gemini'
  | 'cartesia'
  | 'gemini_25_flash'
  | 'gemini_25_pro'
  | 'edge';

export interface EngineVoiceOption {
  id: string;
  label: string;
  gender: SpeakerGender;
  language?: string;
}

export interface CharacterVoiceLock {
  speaker: string;
  gender: SpeakerGender;
  lockedByEngine: Partial<Record<VoiceLockEngine, string>>;
  updatedAt: string;
}

export type StoryVoiceLocks = Record<string, CharacterVoiceLock>;
export type AllVoiceLocks = Record<string, StoryVoiceLocks>;

export const VOICE_LOCK_STORAGE_KEY = 'golper_boi_voice_locks_v1';

export const GEMINI_ENGINE_VOICES: EngineVoiceOption[] = [
  { id: 'Puck', label: 'Puck — তরুণ পুরুষ (স্বাভাবিক)', gender: 'male' },
  { id: 'Fenrir', label: 'Fenrir — বন্ধুসুলভ তরুণ পুরুষ', gender: 'male' },
  { id: 'Charon', label: 'Charon — গম্ভীর পরিণত পুরুষ', gender: 'male' },
  { id: 'Kore', label: 'Kore — দৃঢ় ও আবেগময় নারী', gender: 'female' },
  { id: 'Zephyr', label: 'Zephyr — কোমল নারী কণ্ঠ', gender: 'female' },
];

export const EDGE_ENGINE_VOICES: EngineVoiceOption[] = [
  {
    id: 'bn-BD-PradeepNeural',
    label: 'প্রদীপ — পুরুষ (বাংলাদেশ)',
    gender: 'male',
    language: 'bn-BD',
  },
  {
    id: 'bn-BD-NabanitaNeural',
    label: 'নবনীতা — নারী (বাংলাদেশ)',
    gender: 'female',
    language: 'bn-BD',
  },
];

export const VOICE_LOCK_ENGINE_LABELS: Record<VoiceLockEngine, string> = {
  gemini: 'Gemini 3.8',
  cartesia: 'Cartesia Sonic',
  gemini_25_flash: 'Gemini 2.5 Flash',
  gemini_25_pro: 'Gemini 2.5 Pro',
  edge: 'Edge TTS (বাংলা)',
};

const VALID_GEMINI_VOICE_SET = new Set<string>(
  GEMINI_ENGINE_VOICES.map((v) => v.id)
);
const VALID_EDGE_VOICE_SET = new Set<string>(
  EDGE_ENGINE_VOICES.map((v) => v.id)
);

const DEFAULT_NATIVE_API_BASE_URL = 'https://golper-boi.onrender.com';

function getApiBaseUrl(): string {
  try {
    const raw = (import.meta.env?.VITE_API_BASE_URL as string | undefined)?.trim();
    if (raw) return raw.replace(/\/+$/, '');
  } catch {
    // Same-origin on web
  }
  if (Capacitor.isNativePlatform()) {
    return DEFAULT_NATIVE_API_BASE_URL;
  }
  return '';
}

/**
 * Normalizes Bengali speaker names so nukta variants (e.g., ইয়াসির vs ইয়াসির,
 * মেয়ে vs মেয়ে, গফুর মিয়া vs গফুর মিয়া) always resolve to the exact same lock key.
 */
export function normalizeSpeakerLockKey(speaker: string): string {
  return speaker
    .normalize('NFC')
    .replace(/\u09AF\u09BC/g, '\u09DF')
    .replace(/\u09A1\u09BC/g, '\u09DC')
    .replace(/\u09A2\u09BC/g, '\u09DD')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function stableHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function isGeminiVoiceMatchingGender(
  voiceId: string | undefined,
  gender: SpeakerGender
): boolean {
  if (!voiceId || !VALID_GEMINI_VOICE_SET.has(voiceId)) return false;
  const entry = GEMINI_ENGINE_VOICES.find((v) => v.id === voiceId);
  return entry?.gender === gender;
}

export function isEdgeVoiceMatchingGender(
  voiceId: string | undefined,
  gender: SpeakerGender
): boolean {
  if (!voiceId || !VALID_EDGE_VOICE_SET.has(voiceId)) return false;
  const entry = EDGE_ENGINE_VOICES.find((v) => v.id === voiceId);
  return entry?.gender === gender;
}

export function getVoicesForEngineByGender(
  engine: VoiceLockEngine,
  gender: SpeakerGender,
  cartesiaVoices: EngineVoiceOption[] = []
): EngineVoiceOption[] {
  if (engine === 'edge') {
    return EDGE_ENGINE_VOICES.filter((v) => v.gender === gender);
  }
  if (engine === 'cartesia') {
    const exactGender = cartesiaVoices.filter((v) => v.gender === gender);
    const bnFirst = exactGender.sort((a, b) => {
      const aBn = (a.language || '').toLowerCase().startsWith('bn') ? 0 : 1;
      const bBn = (b.language || '').toLowerCase().startsWith('bn') ? 0 : 1;
      return aBn - bBn || a.label.localeCompare(b.label);
    });
    return bnFirst;
  }
  return GEMINI_ENGINE_VOICES.filter((v) => v.gender === gender);
}

export function pickDeterministicVoiceForEngine(
  engine: VoiceLockEngine,
  gender: SpeakerGender,
  speakerKey: string,
  cartesiaVoices: EngineVoiceOption[] = []
): string | undefined {
  if (engine === 'edge') {
    return gender === 'female' ? 'bn-BD-NabanitaNeural' : 'bn-BD-PradeepNeural';
  }
  if (engine === 'cartesia') {
    const pool = getVoicesForEngineByGender('cartesia', gender, cartesiaVoices);
    if (pool.length === 0) return undefined;
    const bnPool = pool.filter((v) =>
      (v.language || '').toLowerCase().startsWith('bn')
    );
    const finalPool = bnPool.length > 0 ? bnPool : pool;
    return finalPool[stableHash(speakerKey) % finalPool.length]?.id;
  }
  const pool = GEMINI_ENGINE_VOICES.filter((v) => v.gender === gender);
  if (pool.length === 0) {
    return gender === 'female' ? 'Kore' : 'Puck';
  }
  return pool[stableHash(speakerKey) % pool.length].id;
}

function safeParseLocks(raw: string | null | undefined): AllVoiceLocks {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const clean: AllVoiceLocks = {};
    for (const [storyId, storyMap] of Object.entries(parsed)) {
      if (!storyMap || typeof storyMap !== 'object' || Array.isArray(storyMap)) {
        continue;
      }
      const nextStoryMap: StoryVoiceLocks = {};
      for (const [speakerKey, entry] of Object.entries(
        storyMap as Record<string, unknown>
      )) {
        if (!entry || typeof entry !== 'object') continue;
        const e = entry as Partial<CharacterVoiceLock>;
        const gender: SpeakerGender = e.gender === 'female' ? 'female' : 'male';
        const lockedByEngine: Partial<Record<VoiceLockEngine, string>> = {};
        if (e.lockedByEngine && typeof e.lockedByEngine === 'object') {
          const engines: VoiceLockEngine[] = [
            'gemini',
            'cartesia',
            'gemini_25_flash',
            'gemini_25_pro',
            'edge',
          ];
          for (const eng of engines) {
            const val = e.lockedByEngine[eng];
            if (typeof val === 'string' && val.trim().length > 0) {
              lockedByEngine[eng] = val.trim();
            }
          }
        }
        nextStoryMap[normalizeSpeakerLockKey(speakerKey)] = {
          speaker: typeof e.speaker === 'string' && e.speaker.trim() ? e.speaker.trim() : speakerKey,
          gender,
          lockedByEngine,
          updatedAt:
            typeof e.updatedAt === 'string' ? e.updatedAt : new Date().toISOString(),
        };
      }
      clean[storyId] = nextStoryMap;
    }
    return clean;
  } catch {
    return {};
  }
}

let memoryLocksCache: AllVoiceLocks | null = null;
let cachedCartesiaVoices: { fetchedAt: number; voices: EngineVoiceOption[] } | null =
  null;

function writeLocalLocks(locks: AllVoiceLocks): void {
  memoryLocksCache = locks;
  try {
    localStorage.setItem(VOICE_LOCK_STORAGE_KEY, JSON.stringify(locks));
  } catch {
    // Ignore storage quota errors
  }
}

function persistLocks(locks: AllVoiceLocks): void {
  writeLocalLocks(locks);
  void Preferences.set({
    key: VOICE_LOCK_STORAGE_KEY,
    value: JSON.stringify(locks),
  }).catch(() => undefined);
}

export function loadVoiceLocks(): AllVoiceLocks {
  if (memoryLocksCache) return memoryLocksCache;
  try {
    const parsed = safeParseLocks(localStorage.getItem(VOICE_LOCK_STORAGE_KEY));
    memoryLocksCache = parsed;
    return parsed;
  } catch {
    return {};
  }
}

export async function loadVoiceLocksAsync(): Promise<AllVoiceLocks> {
  const local = loadVoiceLocks();
  let pref: AllVoiceLocks = {};
  try {
    const res = await Preferences.get({ key: VOICE_LOCK_STORAGE_KEY });
    pref = safeParseLocks(res.value);
  } catch {
    // Keep localStorage copy
  }

  const merged: AllVoiceLocks = { ...local };
  for (const [storyId, prefStoryMap] of Object.entries(pref)) {
    const target: StoryVoiceLocks = { ...(merged[storyId] ?? {}) };
    for (const [spKey, prefLock] of Object.entries(prefStoryMap)) {
      const existing = target[spKey];
      if (!existing || prefLock.updatedAt >= existing.updatedAt) {
        target[spKey] = prefLock;
      }
    }
    merged[storyId] = target;
  }

  writeLocalLocks(merged);
  return merged;
}

export function getStoryVoiceLocks(storyId: string): StoryVoiceLocks {
  const all = loadVoiceLocks();
  return all[storyId] ? { ...all[storyId] } : {};
}

export function ensureStoryVoiceLocks(
  story: AudioStory,
  cartesiaVoices: EngineVoiceOption[] = []
): StoryVoiceLocks {
  const all = loadVoiceLocks();
  const existingMap: StoryVoiceLocks = { ...(all[story.id] ?? {}) };
  const effectiveVoice = inferStoryDefaultVoice(story);
  const now = new Date().toISOString();
  let changed = false;

  const seenSpeakers: string[] = [];
  const seenKeys = new Set<string>();
  for (const dir of story.characterDirections ?? []) {
    const k = normalizeSpeakerLockKey(dir.speaker);
    if (k && !seenKeys.has(k)) {
      seenKeys.add(k);
      seenSpeakers.push(dir.speaker.trim());
    }
  }
  for (const track of story.tracks) {
    for (const cue of track.cues) {
      const sp = cue.speaker.trim();
      const k = normalizeSpeakerLockKey(sp);
      if (k && !seenKeys.has(k)) {
        seenKeys.add(k);
        seenSpeakers.push(sp);
      }
    }
  }

  for (const speaker of seenSpeakers) {
    const key = normalizeSpeakerLockKey(speaker);
    const existing = existingMap[key];
    const resolved = resolveVoiceForSpeaker(
      speaker,
      effectiveVoice,
      undefined,
      story.characterDirections
    );
    const inferredGender: SpeakerGender =
      existing?.gender ??
      resolved.gender ??
      (isFemaleVoiceName(resolved.prebuiltVoice) ? 'female' : 'male');
    const geminiDefault: PrebuiltVoiceName = isGeminiVoiceMatchingGender(
      resolved.prebuiltVoice,
      inferredGender
    )
      ? resolved.prebuiltVoice
      : (pickDeterministicVoiceForEngine(
          'gemini',
          inferredGender,
          `${story.id}::${key}`
        ) as PrebuiltVoiceName);

    const prevEngines = existing?.lockedByEngine ?? {};
    const nextEngines: Partial<Record<VoiceLockEngine, string>> = {
      ...prevEngines,
    };

    let entryChanged = !existing;
    if (!isGeminiVoiceMatchingGender(nextEngines.gemini, inferredGender)) {
      nextEngines.gemini = geminiDefault;
      entryChanged = true;
    }
    if (
      !isGeminiVoiceMatchingGender(nextEngines.gemini_25_flash, inferredGender)
    ) {
      nextEngines.gemini_25_flash = nextEngines.gemini;
      entryChanged = true;
    }
    if (
      !isGeminiVoiceMatchingGender(nextEngines.gemini_25_pro, inferredGender)
    ) {
      nextEngines.gemini_25_pro = nextEngines.gemini;
      entryChanged = true;
    }
    if (!isEdgeVoiceMatchingGender(nextEngines.edge, inferredGender)) {
      nextEngines.edge = pickDeterministicVoiceForEngine(
        'edge',
        inferredGender,
        `${story.id}::${key}`
      );
      entryChanged = true;
    }
    if (!nextEngines.cartesia && cartesiaVoices.length > 0) {
      const picked = pickDeterministicVoiceForEngine(
        'cartesia',
        inferredGender,
        `${story.id}::${key}`,
        cartesiaVoices
      );
      if (picked) {
        nextEngines.cartesia = picked;
        entryChanged = true;
      }
    }

    if (entryChanged) {
      existingMap[key] = {
        speaker: existing?.speaker ?? speaker,
        gender: inferredGender,
        lockedByEngine: nextEngines,
        updatedAt: now,
      };
      changed = true;
    }
  }

  if (changed) {
    const nextAll: AllVoiceLocks = {
      ...all,
      [story.id]: existingMap,
    };
    persistLocks(nextAll);
  }

  return existingMap;
}

export function getEngineVoiceMapForSpeaker(
  storyId: string,
  speaker: string,
  gender: SpeakerGender,
  fallbackGeminiVoice: PrebuiltVoiceName,
  characterDirections?: ScriptCharacterDirection[]
): {
  gender: SpeakerGender;
  geminiVoice: PrebuiltVoiceName;
  engineVoices: Partial<Record<VoiceLockEngine, string>>;
} {
  const all = loadVoiceLocks();
  const key = normalizeSpeakerLockKey(speaker);
  const lock = all[storyId]?.[key];

  // Match gender strictly from lock first, then provided gender
  const dirMatch = characterDirections?.find(
    (d) => normalizeSpeakerLockKey(d.speaker) === key
  );
  const effectiveGender: SpeakerGender =
    lock?.gender ?? dirMatch?.gender ?? gender;

  const geminiVoice: PrebuiltVoiceName = isGeminiVoiceMatchingGender(
    lock?.lockedByEngine.gemini,
    effectiveGender
  )
    ? (lock!.lockedByEngine.gemini as PrebuiltVoiceName)
    : isGeminiVoiceMatchingGender(fallbackGeminiVoice, effectiveGender)
      ? fallbackGeminiVoice
      : (pickDeterministicVoiceForEngine(
          'gemini',
          effectiveGender,
          `${storyId}::${key}`
        ) as PrebuiltVoiceName);

  const gemini25Flash = isGeminiVoiceMatchingGender(
    lock?.lockedByEngine.gemini_25_flash,
    effectiveGender
  )
    ? lock!.lockedByEngine.gemini_25_flash!
    : geminiVoice;

  const gemini25Pro = isGeminiVoiceMatchingGender(
    lock?.lockedByEngine.gemini_25_pro,
    effectiveGender
  )
    ? lock!.lockedByEngine.gemini_25_pro!
    : geminiVoice;

  const edgeVoice = isEdgeVoiceMatchingGender(
    lock?.lockedByEngine.edge,
    effectiveGender
  )
    ? lock!.lockedByEngine.edge!
    : (pickDeterministicVoiceForEngine(
        'edge',
        effectiveGender,
        `${storyId}::${key}`
      ) as string);

  const engineVoices: Partial<Record<VoiceLockEngine, string>> = {
    gemini: geminiVoice,
    gemini_25_flash: gemini25Flash,
    gemini_25_pro: gemini25Pro,
    edge: edgeVoice,
  };
  if (lock?.lockedByEngine.cartesia) {
    engineVoices.cartesia = lock.lockedByEngine.cartesia;
  }

  return {
    gender: effectiveGender,
    geminiVoice,
    engineVoices,
  };
}

export function saveStoryVoiceLocks(
  storyId: string,
  storyLocks: StoryVoiceLocks
): void {
  const all = loadVoiceLocks();
  const nextAll: AllVoiceLocks = {
    ...all,
    [storyId]: storyLocks,
  };
  persistLocks(nextAll);
}

export function removeStoryVoiceLocks(storyId: string): void {
  const all = loadVoiceLocks();
  if (!(storyId in all)) return;
  const nextAll: AllVoiceLocks = { ...all };
  delete nextAll[storyId];
  persistLocks(nextAll);
}

export function exportAllVoiceLocks(): AllVoiceLocks {
  return loadVoiceLocks();
}

export function importVoiceLocks(
  incoming: unknown,
  merge = true
): { importedStories: number; importedCharacters: number } {
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    return { importedStories: 0, importedCharacters: 0 };
  }
  const parsed = safeParseLocks(JSON.stringify(incoming));
  const current = merge ? { ...loadVoiceLocks() } : {};
  let importedStories = 0;
  let importedCharacters = 0;

  for (const [storyId, storyMap] of Object.entries(parsed)) {
    const entries = Object.entries(storyMap);
    if (entries.length === 0) continue;
    const mergedStory: StoryVoiceLocks = { ...(current[storyId] ?? {}) };
    for (const [spKey, lock] of entries) {
      mergedStory[spKey] = lock;
      importedCharacters++;
    }
    current[storyId] = mergedStory;
    importedStories++;
  }

  persistLocks(current);
  return { importedStories, importedCharacters };
}

/**
 * Fetches real available voices from the backend (including live Cartesia voices
 * when configured). Returns empty array for Cartesia honestly when offline or unconfigured.
 */
export async function fetchAvailableCartesiaVoices(
  forceRefresh = false
): Promise<EngineVoiceOption[]> {
  if (
    !forceRefresh &&
    cachedCartesiaVoices &&
    Date.now() - cachedCartesiaVoices.fetchedAt < 30 * 60_000
  ) {
    return cachedCartesiaVoices.voices;
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return cachedCartesiaVoices?.voices ?? [];
  }

  try {
    const apiBase = getApiBaseUrl();
    const controller = new AbortController();
    const tid = window.setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`${apiBase}/api/tts-voices`, {
      signal: controller.signal,
    });
    window.clearTimeout(tid);
    if (!res.ok) return cachedCartesiaVoices?.voices ?? [];
    const data = (await res.json()) as {
      cartesia?: Array<{
        id?: string;
        name?: string;
        language?: string;
        gender?: string;
      }>;
    };
    const list = Array.isArray(data.cartesia) ? data.cartesia : [];
    const mapped: EngineVoiceOption[] = [];
    for (const item of list) {
      if (!item || typeof item.id !== 'string' || !item.id.trim()) continue;
      const gRaw = String(item.gender || '').toLowerCase();
      const gender: SpeakerGender =
        gRaw === 'feminine' || gRaw === 'female' ? 'female' : 'male';
      const lang = typeof item.language === 'string' ? item.language : '';
      const rawName = typeof item.name === 'string' && item.name.trim()
        ? item.name.trim()
        : item.id.slice(0, 8);
      mapped.push({
        id: item.id.trim(),
        label: lang ? `${rawName} (${lang})` : rawName,
        gender,
        language: lang,
      });
    }
    cachedCartesiaVoices = { fetchedAt: Date.now(), voices: mapped };
    return mapped;
  } catch {
    return cachedCartesiaVoices?.voices ?? [];
  }
}
