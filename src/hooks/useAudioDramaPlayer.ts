import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AudioStory,
  PrebuiltVoiceName,
  ScriptCharacterDirection,
  ScriptCue,
  SpeakerId,
  StoryTrack,
} from '../data/madamTypes';
import {
  extractInlineActingDirection,
  inferStoryDefaultVoice,
  isFemaleVoiceName,
  resolveVoiceForSpeaker,
} from '../data/storiesRegistry';
import {
  clearBlockFreshRegenerate,
  createEphemeralAudioObjectUrl,
  deleteStoryAudio,
  deleteTrackAudio,
  isGeminiOrCartesiaModel,
  markBlocksForFreshRegenerate,
  requestPersistentBrowserStorage,
  resolveAnyModeCachedSceneAudio,
  resolveCachedSceneAudio,
  saveSceneAudioToStorage,
  shouldForceRegenerateBlock,
} from '../services/audioStorage';
import { deviceTtsSequencer } from '../services/deviceTtsPlayer';
import {
  AUDIO_LANGUAGE_OPTIONS,
  type AudioLanguageCode,
  detectTextLanguageCode,
  getAudioLanguageOption,
} from '../data/languages';
import {
  checkAutoEnginesAvailable,
  checkServerReachable,
  deleteServerCachedScenes,
  fetchServerFreeApiStatus,
  GeminiQuotaError,
  isNativeMissingBackendUrl,
  OfflineError,
  type SceneSynthesisPart,
  type ServerFreeApiStatus,
  type ServerTtsProviderMode,
  ServerUnavailableError,
  synthesizeSceneViaGeminiDirect,
  translateTextsForDubbing,
} from '../services/geminiTtsClient';
import {
  bindMediaSessionHandlers,
  clearLockScreenNotification,
  updateLockScreenNotification,
} from '../services/mediaSessionBridge';
import {
  ambienceEngine,
  type AtmosphereSnapshot,
} from '../utils/ambienceEngine';
import {
  loadPlaybackHistory,
  type PlaybackHistoryMap,
  removeStoryPlaybackPosition,
  savePlaybackPosition,
} from '../utils/playbackHistory';

const VOICE_SOURCE_PREF_KEY = 'madam_voice_source_pref_v1';
const AUDIO_LANG_PREF_KEY = 'madam_audio_lang_pref_v1';
const AMBIENCE_PREF_KEY = 'madam_ambience_enabled_v1';
const AMBIENCE_VOLUME_PREF_KEY = 'golper_boi_sfx_volume_v2';
const AUDIO_VOLUME_PREF_KEY = 'golper_boi_audio_volume_v1';
const AUTO_BUILD_QUEUE_KEY = 'golper_boi_auto_build_queue_v1';

export type PlaybackState =
  | 'idle'
  | 'loading'
  | 'generating'
  | 'playing'
  | 'paused'
  | 'buffering'
  | 'offline'
  | 'failed'
  | 'completed';

export type SleepTimerMode = 'off' | 5 | 15 | 30 | 60 | 'episode_end';

function loadAudioVolumePref(): number {
  try {
    const raw = localStorage.getItem(AUDIO_VOLUME_PREF_KEY);
    if (raw !== null) {
      const parsed = Number.parseFloat(raw);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage issues
  }
  return 1;
}

function loadAmbiencePref(): boolean {
  try {
    const raw = localStorage.getItem(AMBIENCE_PREF_KEY);
    if (raw === '0' || raw === 'false') return false;
    if (raw === '1' || raw === 'true') return true;
  } catch {
    // Ignore storage issues
  }
  return true;
}

function loadAmbienceVolumePref(): number {
  try {
    const raw = localStorage.getItem(AMBIENCE_VOLUME_PREF_KEY);
    if (raw !== null) {
      const parsed = Number.parseFloat(raw);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage issues
  }
  return 0.15;
}

export type VoiceSourcePreference =
  | 'auto'
  | 'gemini'
  | 'gemini_25_flash'
  | 'gemini_25_pro'
  | 'cartesia'
  | 'edge'
  | 'google_free'
  | 'device';
export type ActivePlaybackEngine =
  | 'cache'
  | 'gemini'
  | 'gemini_25_flash'
  | 'gemini_25_pro'
  | 'cartesia'
  | 'edge'
  | 'google_free'
  | 'device'
  | null;

function loadVoiceSourcePref(): VoiceSourcePreference {
  try {
    const raw = localStorage.getItem(VOICE_SOURCE_PREF_KEY);
    if (
      raw === 'gemini' ||
      raw === 'gemini_25_flash' ||
      raw === 'gemini_25_pro' ||
      raw === 'cartesia' ||
      raw === 'edge' ||
      raw === 'google_free' ||
      raw === 'device' ||
      raw === 'auto'
    ) {
      return raw;
    }
  } catch {
    // Ignore storage issues
  }
  return 'auto';
}

function loadAudioLanguagePref(): AudioLanguageCode {
  try {
    const raw = localStorage.getItem(AUDIO_LANG_PREF_KEY);
    if (raw && AUDIO_LANGUAGE_OPTIONS.some((opt) => opt.code === raw)) {
      return raw as AudioLanguageCode;
    }
  } catch {
    // Ignore storage issues
  }
  return 'auto';
}

export function buildSceneCacheKey(
  blockId: string,
  useExpressive: boolean,
  audioLanguage: AudioLanguageCode = 'auto',
  femaleVoiceOverride?: PrebuiltVoiceName,
  cleanTagVersion?: 'v2',
  modelNamespaceSuffix?: 'g25f' | 'g25p' | 'edge'
): string {
  const mode = useExpressive ? 'exp' : 'lite';
  const voiceSuffix = femaleVoiceOverride ? `::${femaleVoiceOverride}` : '';
  const tagSuffix = cleanTagVersion ? `::${cleanTagVersion}` : '';
  const modelSuffix = modelNamespaceSuffix ? `::${modelNamespaceSuffix}` : '';
  if (audioLanguage === 'auto' || audioLanguage === 'bn-BD') {
    return `${blockId}::${mode}${voiceSuffix}${tagSuffix}${modelSuffix}`;
  }
  return `${blockId}::${mode}::${audioLanguage}${voiceSuffix}${tagSuffix}${modelSuffix}`;
}

const SPEAKER_TAG_MAP: Record<string, string> = {
  ইমু: 'Emu',
  ম্যাডাম: 'Madam',
  তপু: 'Topu',
  তুহিন: 'Tuhin',
  আবীর: 'Abir',
  'আজহার ভাই': 'Azhar',
  আইনা: 'Aina',
  হোটেলবয়: 'HotelBoy',
  'বরগুনার ছেলে': 'BargunaBoy',
  নায়ক: 'Hero',
  'পেত্নীর বাবা': 'PetniFather',
  'পেত্নীর মা': 'PetniMother',
  পেত্নী: 'Petni',
  'ভূত প্রহরী': 'GhostGuard',
  'ভূত ১': 'Ghost1',
  'ভূত ২': 'Ghost2',
  'গফুর মিয়া': 'GafurMia',
  বন্ধু: 'Friend',
  বর্ণনা: 'Narrator',
  বর্ণনাকারী: 'Narrator',
  কথক: 'Narrator',
  'কথক (নারী)': 'Narrator',
  'কথক (পুরুষ)': 'Narrator',
  নায়িকা: 'Heroine',
  নায়িকা: 'Heroine',
  ইয়াসির: 'Yasir',
  ইয়াসির: 'Yasir',
  শাশুড়ি: 'MotherInLaw',
  শাশুড়ি: 'MotherInLaw',
  মা: 'Mother',
  বাবা: 'Father',
  স্বামী: 'Husband',
  স্ত্রী: 'Wife',
  ভাই: 'Brother',
  বোন: 'Sister',
  ডাক্তার: 'Doctor',
  পুলিশ: 'Police',
  মেয়ে: 'Girl',
  মেয়ে: 'Girl',
  ছেলে: 'Boy',
  সুমু: 'Sumu',
  রানা: 'Rana',
  'কালু কাকা': 'KaluKaka',
  'গ্রামের মানুষ': 'Villager',
  বিষ্ণু: 'Bishnu',
  নকুল: 'Nokul',
};

function toSafeSpeakerTag(speaker: string): string {
  const normalized = speaker.trim();
  if (SPEAKER_TAG_MAP[normalized]) return SPEAKER_TAG_MAP[normalized];
  const ascii = normalized.replace(/[^a-zA-Z0-9]/g, '');
  if (ascii.length >= 2) return ascii.slice(0, 20);
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return `Speaker${(hash % 89) + 10}`;
}

export interface SceneBlock {
  id: string;
  blockIndex: number;
  startCueIndex: number;
  endCueIndex: number;
  cues: ScriptCue[];
  speakers: SpeakerId[];
  totalChars: number;
}

const MAX_BLOCK_CHARS = 2600;
const MAX_BLOCK_CUES = 22;

export function buildTrackSceneBlocks(
  track: StoryTrack | undefined,
  defaultVoice: PrebuiltVoiceName,
  storyDirections?: ScriptCharacterDirection[]
): SceneBlock[] {
  if (!track || track.cues.length === 0) return [];
  const cues = track.cues;
  const blocks: SceneBlock[] = [];

  let currentCues: ScriptCue[] = [];
  let currentSpeakers = new Map<SpeakerId, string>();
  let currentChars = 0;
  let blockStartIndex = 0;

  const flush = (endIdx: number) => {
    if (currentCues.length === 0) return;
    blocks.push({
      id: `${track.id}-blk${(blocks.length + 1).toString().padStart(2, '0')}`,
      blockIndex: blocks.length,
      startCueIndex: blockStartIndex,
      endCueIndex: endIdx,
      cues: currentCues,
      speakers: Array.from(currentSpeakers.keys()),
      totalChars: currentChars,
    });
    currentCues = [];
    currentSpeakers = new Map();
    currentChars = 0;
  };

  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i];
    const voice = resolveVoiceForSpeaker(
      cue.speaker,
      defaultVoice,
      undefined,
      storyDirections
    ).prebuiltVoice;
    const cueLen = cue.text.length;

    const alreadyHasSpeaker = currentSpeakers.has(cue.speaker);
    const voiceUsedByAnotherSpeaker = Array.from(currentSpeakers.entries()).some(
      ([sp, v]) => sp !== cue.speaker && v === voice
    );
    const wouldExceedSpeakers = !alreadyHasSpeaker && currentSpeakers.size >= 2;
    const wouldExceedLimits =
      currentCues.length > 0 &&
      (currentCues.length >= MAX_BLOCK_CUES ||
        currentChars + cueLen > MAX_BLOCK_CHARS);

    if (
      currentCues.length > 0 &&
      (wouldExceedSpeakers || voiceUsedByAnotherSpeaker || wouldExceedLimits)
    ) {
      flush(i - 1);
      blockStartIndex = i;
    }

    currentCues.push(cue);
    currentSpeakers.set(cue.speaker, voice);
    currentChars += cueLen;
  }

  flush(cues.length - 1);

  // Avoid tiny orphan trailing blocks (e.g. a 3-char "না।" reply) when the preceding lead-in cue fits cleanly
  if (blocks.length >= 2) {
    const last = blocks[blocks.length - 1];
    const prev = blocks[blocks.length - 2];
    if (
      last &&
      prev &&
      last.cues.length === 1 &&
      last.totalChars < 15 &&
      prev.cues.length > 1
    ) {
      const movedCue = prev.cues[prev.cues.length - 1];
      if (movedCue.speaker !== last.cues[0].speaker) {
        const movedVoice = resolveVoiceForSpeaker(
          movedCue.speaker,
          defaultVoice,
          undefined,
          storyDirections
        ).prebuiltVoice;
        const lastVoice = resolveVoiceForSpeaker(
          last.cues[0].speaker,
          defaultVoice,
          undefined,
          storyDirections
        ).prebuiltVoice;
        if (movedVoice !== lastVoice) {
          prev.cues.pop();
          prev.endCueIndex -= 1;
          prev.totalChars -= movedCue.text.length;
          prev.speakers = Array.from(new Set(prev.cues.map((c) => c.speaker)));

          last.cues.unshift(movedCue);
          last.startCueIndex -= 1;
          last.totalChars += movedCue.text.length;
          last.speakers = [movedCue.speaker, last.cues[1].speaker];
        }
      }
    }
  }

  return blocks;
}

export interface QuotaErrorInfo {
  quotaType: 'RPM' | 'RPD';
  retryAfterSeconds: number;
  message: string;
  autoResumePending: boolean;
}

export interface AutoBuildQueueItem {
  storyId: string;
  trackIds?: string[];
  forceRegenerate?: boolean;
  createdAt: string;
}

export function buildSceneSynthesisParts(
  story: AudioStory,
  block: SceneBlock
): SceneSynthesisPart[] {
  const parts: SceneSynthesisPart[] = [];
  const effectiveVoice = inferStoryDefaultVoice(story);
  for (const cue of block.cues) {
    const profile = resolveVoiceForSpeaker(
      cue.speaker,
      effectiveVoice,
      undefined,
      story.characterDirections
    );
    const speakerTag = toSafeSpeakerTag(cue.speaker);
    const { cleanText, direction: inlineDir } = extractInlineActingDirection(
      cue.text
    );
    if (!cleanText) continue;
    const deliveryParts = [cue.delivery, inlineDir].filter(Boolean).join(', ');
    const style = deliveryParts
      ? `${profile.styleDirective}. Delivery: ${deliveryParts}`
      : profile.styleDirective;
    const prev = parts[parts.length - 1];
    if (
      prev &&
      prev.speakerTag === speakerTag &&
      prev.voiceName === profile.prebuiltVoice
    ) {
      prev.text = `${prev.text} ${cleanText}`;
    } else {
      parts.push({
        speakerTag,
        voiceName: profile.prebuiltVoice,
        gender: profile.gender,
        style,
        text: cleanText,
      });
    }
  }
  return parts;
}

export async function invalidateServerCacheForStoryTracks(
  story: AudioStory,
  trackIds?: string[],
  audioLanguage: AudioLanguageCode = 'auto'
): Promise<void> {
  const effectiveVoice = inferStoryDefaultVoice(story);
  const targetTracks =
    trackIds && trackIds.length > 0
      ? story.tracks.filter((t) => trackIds.includes(t.id))
      : story.tracks;
  const scenes: Array<{
    parts: SceneSynthesisPart[];
    targetLanguageCode: AudioLanguageCode;
  }> = [];
  const blockIds: string[] = [];

  for (const track of targetTracks) {
    const blocks = buildTrackSceneBlocks(
      track,
      effectiveVoice,
      story.characterDirections
    );
    for (const block of blocks) {
      blockIds.push(block.id);
      const parts = buildSceneSynthesisParts(story, block);
      if (parts.length > 0) {
        scenes.push({ parts, targetLanguageCode: audioLanguage });
      }
    }
  }

  markBlocksForFreshRegenerate(blockIds);
  if (scenes.length > 0) {
    await deleteServerCachedScenes(scenes);
  }
}

export interface FailedSegmentInfo {
  blockId: string;
  trackId: string;
  trackTitle: string;
  blockIndex: number;
  error: string;
}

export interface AutoBuildState {
  active: boolean;
  storyId: string | null;
  storyTitle: string | null;
  completedBlocks: number;
  totalBlocks: number;
  queuedStories: number;
  currentTrackTitle: string | null;
  currentProvider: string | null;
  failedSegments: FailedSegmentInfo[];
  statusMessage: string | null;
  errorMessage: string | null;
}

function loadAutoBuildQueue(): AutoBuildQueueItem[] {
  try {
    const raw = localStorage.getItem(AUTO_BUILD_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AutoBuildQueueItem =>
        Boolean(item) && typeof item.storyId === 'string'
    );
  } catch {
    return [];
  }
}

function persistAutoBuildQueue(items: AutoBuildQueueItem[]): void {
  try {
    if (items.length === 0) {
      localStorage.removeItem(AUTO_BUILD_QUEUE_KEY);
    } else {
      localStorage.setItem(AUTO_BUILD_QUEUE_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore storage issues
  }
}

const INITIAL_AUTO_BUILD_STATE: AutoBuildState = {
  active: false,
  storyId: null,
  storyTitle: null,
  completedBlocks: 0,
  totalBlocks: 0,
  queuedStories: 0,
  currentTrackTitle: null,
  currentProvider: null,
  failedSegments: [],
  statusMessage: null,
  errorMessage: null,
};

export function useAudioDramaPlayer(
  stories: AudioStory[],
  onStorageMutated?: () => void
) {
  // Viewing state ("দেখছি যে গল্প")
  const [storyId, setStoryId] = useState<string>(stories[0]?.id ?? '');
  const [trackIndex, setTrackIndex] = useState<number>(0);
  const [activeBlockIndex, setActiveBlockIndex] = useState<number>(0);

  // Playing state ("বাজছে যে গল্প") — kept separate so browsing other stories doesn't stop playback
  const [playingStoryId, setPlayingStoryId] = useState<string>('');
  const [playingTrackIndex, setPlayingTrackIndex] = useState<number>(0);
  const [playingBlockIndex, setPlayingBlockIndex] = useState<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioVolume, setAudioVolumeState] = useState<number>(() =>
    loadAudioVolumePref()
  );
  const [sleepTimerMode, setSleepTimerMode] = useState<SleepTimerMode>('off');
  const [sleepTimerRemainingSec, setSleepTimerRemainingSec] = useState<
    number | null
  >(null);
  const [playbackHistory, setPlaybackHistory] = useState<PlaybackHistoryMap>(
    () => loadPlaybackHistory()
  );
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine !== false
  );

  const [error, setError] = useState<string | null>(null);
  const [quotaError, setQuotaError] = useState<QuotaErrorInfo | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  const [playbackRate, setPlaybackRate] = useState(1);
  const [expressive, setExpressive] = useState(true);
  const [ambienceVolume, setAmbienceVolume] = useState<number>(() => {
    const initial = loadAmbienceVolumePref();
    ambienceEngine.setVolume(initial);
    ambienceEngine.setVoiceVolume(loadAudioVolumePref());
    return initial;
  });
  const [ambienceEnabled, setAmbienceEnabled] = useState<boolean>(() => {
    const initial = loadAmbiencePref();
    ambienceEngine.setEnabled(initial, 'hotel_night');
    return initial;
  });
  const [atmosphereSnapshot, setAtmosphereSnapshot] =
    useState<AtmosphereSnapshot>(() => ambienceEngine.getSnapshot());
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [voiceSourcePreference, setVoiceSourcePreferenceState] =
    useState<VoiceSourcePreference>(() => loadVoiceSourcePref());
  const [audioLanguage, setAudioLanguageState] = useState<AudioLanguageCode>(
    () => loadAudioLanguagePref()
  );
  const [serverGeminiAvailable, setServerGeminiAvailable] = useState(false);
  const [serverEdgeAvailable, setServerEdgeAvailable] = useState(true);
  const [serverCartesiaAvailable, setServerCartesiaAvailable] = useState(false);
  const [freeApisStatus, setFreeApisStatus] =
    useState<ServerFreeApiStatus | null>(null);
  const [activePlaybackEngine, setActivePlaybackEngine] =
    useState<ActivePlaybackEngine>(null);
  const [activeProviderUsed, setActiveProviderUsed] = useState<string | null>(
    null
  );
  const lastSavedPosAtRef = useRef<number>(0);
  const sleepTimerModeRef = useRef<SleepTimerMode>('off');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const inflightRef = useRef<Map<string, Promise<string>>>(new Map());
  const sessionTokenRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const pendingResumeRef = useRef<{
    targetStory: AudioStory;
    targetTrackIdx: number;
    targetBlockIdx: number;
    useExpressive: boolean;
    rate: number;
    autoNext: boolean;
    token: number;
  } | null>(null);

  const [autoBuildState, setAutoBuildState] = useState<AutoBuildState>(
    INITIAL_AUTO_BUILD_STATE
  );
  const storiesRef = useRef<AudioStory[]>(stories);
  const autoBuildQueueRef = useRef<AutoBuildQueueItem[]>(loadAutoBuildQueue());
  const autoBuildRunningRef = useRef(false);
  const autoBuildCancelRef = useRef(false);
  const autoBuildActiveStoryIdRef = useRef<string | null>(null);
  const autoBuildStoryMapRef = useRef<Map<string, AudioStory>>(new Map());
  const autoBuildBootedRef = useRef(false);
  const autoBuildResumeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    storiesRef.current = stories;
  }, [stories]);

  useEffect(() => {
    void requestPersistentBrowserStorage();
    void fetchServerFreeApiStatus(true).then((status) => {
      setFreeApisStatus(status);
      setServerGeminiAvailable(status.serverGeminiAvailable);
      setServerEdgeAvailable(status.serverEdgeAvailable !== false);
      setServerCartesiaAvailable(status.serverCartesiaAvailable);
    });
  }, []);

  const setVoiceSourcePreference = useCallback(
    (pref: VoiceSourcePreference) => {
      setVoiceSourcePreferenceState(pref);
      try {
        localStorage.setItem(VOICE_SOURCE_PREF_KEY, pref);
      } catch {
        // Ignore storage issues
      }
    },
    []
  );

  const activeStory = useMemo(
    () => stories.find((s) => s.id === storyId) ?? stories[0],
    [stories, storyId]
  );

  const activeTrack = useMemo(
    () => activeStory?.tracks[trackIndex] ?? activeStory?.tracks[0],
    [activeStory, trackIndex]
  );

  const effectiveDefaultVoice = useMemo<PrebuiltVoiceName>(
    () => (activeStory ? inferStoryDefaultVoice(activeStory) : 'Puck'),
    [activeStory]
  );

  const trackBlocks = useMemo(
    () =>
      buildTrackSceneBlocks(
        activeTrack,
        effectiveDefaultVoice,
        activeStory?.characterDirections
      ),
    [activeStory?.characterDirections, activeTrack, effectiveDefaultVoice]
  );

  const activeBlock = trackBlocks[activeBlockIndex] ?? trackBlocks[0] ?? null;

  const playingStory = useMemo(
    () => (playingStoryId ? stories.find((s) => s.id === playingStoryId) ?? null : null),
    [stories, playingStoryId]
  );

  const playingTrack = useMemo(
    () => (playingStory ? playingStory.tracks[playingTrackIndex] ?? playingStory.tracks[0] ?? null : null),
    [playingStory, playingTrackIndex]
  );

  const playingTrackBlocks = useMemo(
    () =>
      playingStory && playingTrack
        ? buildTrackSceneBlocks(
            playingTrack,
            inferStoryDefaultVoice(playingStory),
            playingStory.characterDirections
          )
        : [],
    [playingStory, playingTrack]
  );

  const isViewingPlayingTrack = Boolean(
    playingStory &&
      activeStory &&
      playingStory.id === activeStory.id &&
      playingTrack &&
      activeTrack &&
      playingTrack.id === activeTrack.id
  );

  const viewingStoryIdRef = useRef(storyId);
  const viewingTrackIndexRef = useRef(trackIndex);
  useEffect(() => {
    viewingStoryIdRef.current = storyId;
    viewingTrackIndexRef.current = trackIndex;
  }, [storyId, trackIndex]);

  const getStoryFemaleVoiceOverride = useCallback(
    (story: AudioStory): PrebuiltVoiceName | undefined => {
      if (story.isBuiltIn) return undefined;
      const inferred = inferStoryDefaultVoice(story);
      return isFemaleVoiceName(inferred) ? inferred : undefined;
    },
    []
  );

  const getSceneCacheKey = useCallback(
    (
      block: SceneBlock,
      useExpressive: boolean,
      lang: AudioLanguageCode = audioLanguage,
      story: AudioStory | undefined = activeStory,
      preferredProvider?: ServerTtsProviderMode
    ) => {
      const modelSuffix =
        preferredProvider === 'gemini_25_flash'
          ? 'g25f'
          : preferredProvider === 'gemini_25_pro'
            ? 'g25p'
            : preferredProvider === 'edge'
              ? 'edge'
              : undefined;
      return buildSceneCacheKey(
        block.id,
        useExpressive,
        lang,
        story ? getStoryFemaleVoiceOverride(story) : undefined,
        story && !story.isBuiltIn ? 'v2' : undefined,
        modelSuffix
      );
    },
    [activeStory, audioLanguage, getStoryFemaleVoiceOverride]
  );

  const revokeActiveObjectUrl = useCallback(() => {
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  }, []);

  const clearScheduledPause = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const persistPosition = useCallback(
    (params: {
      storyId: string;
      trackId: string;
      trackIndex: number;
      blockIndex: number;
      currentTime: number;
      duration: number;
      completed?: boolean;
      force?: boolean;
    }) => {
      const now = Date.now();
      if (!params.force && now - lastSavedPosAtRef.current < 2000) return;
      lastSavedPosAtRef.current = now;
      const updated = savePlaybackPosition({
        storyId: params.storyId,
        trackId: params.trackId,
        trackIndex: params.trackIndex,
        blockIndex: params.blockIndex,
        currentTime: params.currentTime,
        duration: params.duration,
        completed: Boolean(params.completed),
        updatedAt: now,
      });
      setPlaybackHistory(updated);
    },
    []
  );

  useEffect(() => {
    sleepTimerModeRef.current = sleepTimerMode;
  }, [sleepTimerMode]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeUnload = () => {
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, []);

  const stopAudioElement = useCallback(() => {
    clearScheduledPause();
    pendingResumeRef.current = null;
    void deviceTtsSequencer.stop();
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      audio.onloadedmetadata = null;
      audio.onwaiting = null;
      audio.onplaying = null;
      audio.onpause = null;
      audio.pause();
      audio.currentTime = 0;
      audio.removeAttribute('src');
      audio.load();
    }
    revokeActiveObjectUrl();
    ambienceEngine.setPlaybackActive(false);
    ambienceEngine.resetCueTrigger();
  }, [clearScheduledPause, revokeActiveObjectUrl]);

  const setAudioLanguage = useCallback(
    (nextLang: AudioLanguageCode) => {
      setAudioLanguageState(nextLang);
      try {
        localStorage.setItem(AUDIO_LANG_PREF_KEY, nextLang);
      } catch {
        // Ignore storage issues
      }
      sessionTokenRef.current++;
      stopAudioElement();
      setIsPlaying(false);
      setIsLoading(false);
      setCurrentTime(0);
      setDuration(0);
      setActivePlaybackEngine(null);
      setFallbackNotice(null);
      void clearLockScreenNotification();
    },
    [stopAudioElement]
  );

  const synthesizeAndCacheBlock = useCallback(
    async (
      story: AudioStory,
      track: StoryTrack,
      block: SceneBlock,
      useExpressive: boolean,
      targetLang: AudioLanguageCode,
      preferredProvider: ServerTtsProviderMode = 'auto',
      forceRegenerate = false
    ): Promise<{
      url: string;
      isObjectUrl: boolean;
      fromCache: boolean;
      translated: boolean;
      providerUsed: string;
    }> => {
      const mode = useExpressive ? 'exp' : 'lite';
      const isOnlineOnlyProvider = preferredProvider === 'google_free';
      const sceneKey = getSceneCacheKey(
        block,
        useExpressive,
        targetLang,
        story,
        preferredProvider
      );
      const altSceneKey = getSceneCacheKey(
        block,
        !useExpressive,
        targetLang,
        story,
        preferredProvider
      );
      const mustForceRegen =
        forceRegenerate || shouldForceRegenerateBlock(block.id);

      // 1. Offline local cache first (only Gemini + Gemini 2.5 + Cartesia clips are ever saved offline)
      if (!mustForceRegen && !isOnlineOnlyProvider) {
        const localCached = await resolveAnyModeCachedSceneAudio(
          sceneKey,
          altSceneKey
        );

        if (localCached) {
          return {
            url: localCached.url,
            isObjectUrl: localCached.isObjectUrl,
            fromCache: true,
            translated: false,
            providerUsed: localCached.record.modelUsed || 'offline-cache',
          };
        }

        // 2. Concurrent synthesis dedup (for offline-persisted Gemini/Cartesia clips)
        const existingPromise = inflightRef.current.get(sceneKey);
        if (existingPromise) {
          await existingPromise;
          const resolved = await resolveCachedSceneAudio(sceneKey);
          if (resolved) {
            return {
              url: resolved.url,
              isObjectUrl: resolved.isObjectUrl,
              fromCache: true,
              translated: false,
              providerUsed: resolved.record.modelUsed || 'offline-cache',
            };
          }
        }
      }

      // 3. Build canonical synthesis parts
      const parts = buildSceneSynthesisParts(story, block);

      // Online-only engines (Google Free / Meta / Agora) stream in-memory and are NEVER stored offline
      if (isOnlineOnlyProvider) {
        const {
          base64Wav,
          mimeType,
          providerUsed,
          translated,
        } = await synthesizeSceneViaGeminiDirect({
          parts,
          useLiteForSingle: !useExpressive,
          audioLanguage: targetLang,
          sceneCachePrefix: block.id,
          preferredTtsProvider: preferredProvider,
          forceRegenerate: mustForceRegen,
        });
        return {
          url: createEphemeralAudioObjectUrl(base64Wav, mimeType),
          isObjectUrl: true,
          fromCache: false,
          translated,
          providerUsed,
        };
      }

      let wasTranslated = false;
      let resolvedProviderUsed = 'gemini-3.8-flash-tts';
      let wasFromServerCache = false;
      let ephemeralResult: {
        url: string;
        isObjectUrl: boolean;
        fromCache: boolean;
        translated: boolean;
        providerUsed: string;
      } | null = null;
      const synthPromise = (async () => {
        const {
          base64Wav,
          mimeType,
          modelUsed,
          providerUsed,
          translated,
          fromServerCache,
        } = await synthesizeSceneViaGeminiDirect({
          parts,
          useLiteForSingle: !useExpressive,
          audioLanguage: targetLang,
          sceneCachePrefix: block.id,
          preferredTtsProvider: preferredProvider,
          forceRegenerate: mustForceRegen,
        });
        wasTranslated = translated;
        resolvedProviderUsed = providerUsed;
        wasFromServerCache = fromServerCache;

        // Save Gemini, Edge TTS, and Cartesia voices offline; keep Google Free / other engines online-only
        if (
          !isGeminiOrCartesiaModel(modelUsed) &&
          !isGeminiOrCartesiaModel(providerUsed)
        ) {
          ephemeralResult = {
            url: createEphemeralAudioObjectUrl(base64Wav, mimeType),
            isObjectUrl: true,
            fromCache: false,
            translated,
            providerUsed,
          };
          return sceneKey;
        }

        try {
          await saveSceneAudioToStorage({
            sceneKey,
            storyId: story.id,
            trackId: track.id,
            blockIndex: block.blockIndex,
            mode,
            modelUsed,
            base64Wav,
            mimeType,
          });
          clearBlockFreshRegenerate(block.id);
          onStorageMutated?.();
        } catch {
          // If phone storage is full/restricted (e.g. private mode or WebView quota),
          // still play the freshly generated audio in-memory instead of failing or hanging.
          ephemeralResult = {
            url: createEphemeralAudioObjectUrl(base64Wav, mimeType),
            isObjectUrl: true,
            fromCache: false,
            translated,
            providerUsed,
          };
        }
        return sceneKey;
      })();

      inflightRef.current.set(sceneKey, synthPromise);
      try {
        await synthPromise;
      } finally {
        inflightRef.current.delete(sceneKey);
      }

      if (ephemeralResult) {
        return ephemeralResult;
      }

      const saved = await resolveCachedSceneAudio(sceneKey);
      if (!saved) {
        throw new Error('অডিও ফাইলটি ডিভাইসে সংরক্ষণ বা পড়া যায়নি।');
      }
      return {
        url: saved.url,
        isObjectUrl: saved.isObjectUrl,
        fromCache: wasFromServerCache,
        translated: wasTranslated,
        providerUsed: wasFromServerCache ? 'server-cache' : resolvedProviderUsed,
      };
    },
    [getSceneCacheKey, onStorageMutated]
  );

  const playBlockAtRef = useRef<
    (
      targetStory: AudioStory,
      targetTrackIdx: number,
      targetBlockIdx: number,
      useExpressive: boolean,
      rate: number,
      autoNext: boolean,
      forceDeviceTts?: boolean
    ) => Promise<void>
  >(async () => undefined);

  const scheduleNextAfterBlock = useCallback(
    (
      token: number,
      targetStory: AudioStory,
      targetTrackIdx: number,
      targetBlockIdx: number,
      blocksLength: number,
      useExpressive: boolean,
      rate: number,
      autoNext: boolean
    ) => {
      if (targetBlockIdx + 1 < blocksLength) {
        timerRef.current = window.setTimeout(() => {
          if (sessionTokenRef.current !== token) return;
          void playBlockAtRef.current(
            targetStory,
            targetTrackIdx,
            targetBlockIdx + 1,
            useExpressive,
            rate,
            autoNext
          );
        }, 450);
        return;
      }

      if (sleepTimerModeRef.current === 'episode_end') {
        setSleepTimerMode('off');
        setSleepTimerRemainingSec(null);
        setIsPlaying(false);
        setIsLoading(false);
        setPlaybackState('paused');
        ambienceEngine.setPlaybackActive(false);
        void clearLockScreenNotification();
        return;
      }

      if (autoNext && targetTrackIdx + 1 < targetStory.tracks.length) {
        timerRef.current = window.setTimeout(() => {
          if (sessionTokenRef.current !== token) return;
          void playBlockAtRef.current(
            targetStory,
            targetTrackIdx + 1,
            0,
            useExpressive,
            rate,
            autoNext
          );
        }, 900);
        return;
      }

      const finalTrack = targetStory.tracks[targetTrackIdx];
      if (finalTrack) {
        persistPosition({
          storyId: targetStory.id,
          trackId: finalTrack.id,
          trackIndex: targetTrackIdx,
          blockIndex: targetBlockIdx,
          currentTime: 0,
          duration: 0,
          completed: true,
          force: true,
        });
      }
      setIsPlaying(false);
      setIsLoading(false);
      setPlaybackState('completed');
      void clearLockScreenNotification();
    },
    [persistPosition]
  );

  const startDeviceTtsBlock = useCallback(
    async (
      token: number,
      targetStory: AudioStory,
      targetTrackIdx: number,
      targetBlockIdx: number,
      blocksLength: number,
      track: StoryTrack,
      block: SceneBlock,
      useExpressive: boolean,
      rate: number,
      autoNext: boolean,
      notice: string | null
    ) => {
      if (sessionTokenRef.current !== token) return;
      setActivePlaybackEngine('device');
      setActiveProviderUsed('Device / Browser Native TTS');

      let playbackCues = block.cues;
      const sampleText = block.cues.map((c) => c.text).join(' ');
      const detectedLang = detectTextLanguageCode(sampleText);

      if (
        audioLanguage !== 'auto' &&
        audioLanguage !== detectedLang &&
        (typeof navigator === 'undefined' || navigator.onLine !== false)
      ) {
        try {
          const translated = await translateTextsForDubbing({
            texts: block.cues.map((c) => c.text),
            speakerTags: block.cues.map((c) => toSafeSpeakerTag(c.speaker)),
            targetLanguageCode: audioLanguage,
            cacheKeyPrefix: block.id,
          });
          if (sessionTokenRef.current !== token) return;
          playbackCues = block.cues.map((cue, idx) => ({
            ...cue,
            text: translated[idx] ?? cue.text,
          }));
        } catch {
          // Keep original cues if offline translation fails
        }
      }

      setFallbackNotice(notice);
      setError(null);
      setQuotaError(null);
      setIsLoading(false);
      setIsPlaying(true);
      ambienceEngine.setPlaybackActive(true);

      await updateLockScreenNotification({
        title: track.title,
        subtitle: `${targetStory.title} · ডিভাইস ভয়েস (${targetBlockIdx + 1}/${blocksLength})`,
        isPlaying: true,
      });

      await deviceTtsSequencer.startBlock(
        playbackCues,
        rate,
        {
          onProgress: (cur, tot) => {
            if (sessionTokenRef.current === token) {
              setCurrentTime(cur);
              setDuration(tot);
            }
          },
          onComplete: () => {
            if (sessionTokenRef.current !== token) return;
            scheduleNextAfterBlock(
              token,
              targetStory,
              targetTrackIdx,
              targetBlockIdx,
              blocksLength,
              useExpressive,
              rate,
              autoNext
            );
          },
          onError: (msg) => {
            if (sessionTokenRef.current !== token) return;
            setIsPlaying(false);
            setIsLoading(false);
            ambienceEngine.setPlaybackActive(false);
            setError(msg);
            void clearLockScreenNotification();
          },
        },
        audioLanguage,
        inferStoryDefaultVoice(targetStory),
        targetStory.characterDirections
      );
    },
    [audioLanguage, scheduleNextAfterBlock]
  );

  const playBlockAt = useCallback(
    async (
      targetStory: AudioStory,
      targetTrackIdx: number,
      targetBlockIdx: number,
      useExpressive: boolean,
      rate: number,
      autoNext: boolean,
      forceDeviceTts = false
    ) => {
      const track = targetStory.tracks[targetTrackIdx];
      if (!track) {
        setIsPlaying(false);
        setIsLoading(false);
        return;
      }
      const effectiveVoice = inferStoryDefaultVoice(targetStory);
      const blocks = buildTrackSceneBlocks(
        track,
        effectiveVoice,
        targetStory.characterDirections
      );
      const block = blocks[targetBlockIdx];
      if (!block) {
        setIsPlaying(false);
        setIsLoading(false);
        return;
      }

      const token = ++sessionTokenRef.current;
      stopAudioElement();
      // Synchronously prime HTMLAudioElement inside the user tap gesture so
      // mobile Chrome / iOS Safari / Android WebView allow playback after async TTS fetch.
      if (!forceDeviceTts && voiceSourcePreference !== 'device') {
        try {
          if (!audioRef.current) {
            audioRef.current = new Audio();
          }
          const el = audioRef.current;
          el.preload = 'auto';
          el.setAttribute('playsinline', 'true');
          el.setAttribute('webkit-playsinline', 'true');
          el.src =
            'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
          el.volume = 0;
          const p = el.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => undefined);
          }
        } catch {
          // Ignore synchronous unlock issues
        }
      }
      setError(null);
      setQuotaError(null);
      setFallbackNotice(null);
      setActiveProviderUsed(null);
      // Update playing story pointer
      setPlayingStoryId(targetStory.id);
      setPlayingTrackIndex(targetTrackIdx);
      setPlayingBlockIndex(targetBlockIdx);
      // Update viewing pointer unless the user has navigated to browse another story/track
      const wasViewingSameTarget =
        !playingStoryId ||
        (viewingStoryIdRef.current === playingStoryId &&
          viewingTrackIndexRef.current === playingTrackIndex) ||
        (viewingStoryIdRef.current === targetStory.id &&
          viewingTrackIndexRef.current === targetTrackIdx);
      if (wasViewingSameTarget) {
        setStoryId(targetStory.id);
        setTrackIndex(targetTrackIdx);
        setActiveBlockIndex(targetBlockIdx);
      }
      setCurrentTime(0);
      setDuration(0);
      setIsLoading(true);
      setIsPlaying(true);
      setPlaybackState('loading');

      persistPosition({
        storyId: targetStory.id,
        trackId: track.id,
        trackIndex: targetTrackIdx,
        blockIndex: targetBlockIdx,
        currentTime: 0,
        duration: track.estimatedSeconds,
        completed: false,
        force: true,
      });

      ambienceEngine.resetCueTrigger();
      ambienceEngine.setScene(track.ambience, {
        storyId: targetStory.id,
        storyTitle: targetStory.title,
        cue: block.cues[0],
      });

      // Direct Device TTS mode or forced zero-key fallback
      if (forceDeviceTts || voiceSourcePreference === 'device') {
        await startDeviceTtsBlock(
          token,
          targetStory,
          targetTrackIdx,
          targetBlockIdx,
          blocks.length,
          track,
          block,
          useExpressive,
          rate,
          autoNext,
          forceDeviceTts
            ? 'ফ্রি ডিভাইস ভয়েসে চলছে — সেটিংস থেকে সব ফ্রি মাল্টি-ল্যাঙ্গুয়েজ API চালু রাখতে পারেন।'
            : null
        );
        return;
      }

      const preferredProvider: ServerTtsProviderMode =
        voiceSourcePreference === 'google_free'
          ? 'google_free'
          : voiceSourcePreference === 'edge'
            ? 'edge'
            : voiceSourcePreference === 'cartesia'
              ? 'cartesia'
              : voiceSourcePreference === 'gemini'
                ? 'gemini'
                : voiceSourcePreference === 'gemini_25_flash'
                  ? 'gemini_25_flash'
                  : voiceSourcePreference === 'gemini_25_pro'
                    ? 'gemini_25_pro'
                    : 'auto';

      const isOnlineOnlyPref = preferredProvider === 'google_free';

      // Check local offline cache first across both Drama & Lite modes so already-saved clips never call the API
      const sceneKey = getSceneCacheKey(
        block,
        useExpressive,
        audioLanguage,
        targetStory,
        preferredProvider
      );
      const altSceneKey = getSceneCacheKey(
        block,
        !useExpressive,
        audioLanguage,
        targetStory,
        preferredProvider
      );
      const blockMustRegen = shouldForceRegenerateBlock(block.id);
      const preCached =
        blockMustRegen || isOnlineOnlyPref
          ? null
          : await resolveAnyModeCachedSceneAudio(sceneKey, altSceneKey).catch(
              () => null
            );
      if (sessionTokenRef.current !== token) {
        if (preCached?.isObjectUrl) URL.revokeObjectURL(preCached.url);
        return;
      }
      if (preCached?.isObjectUrl) {
        // Release temporary check URL; synthesizeAndCacheBlock will resolve cleanly
        URL.revokeObjectURL(preCached.url);
      }

      // Play offline-cached audio immediately with zero server ping or extra loading delay
      if (!preCached) {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          setIsLoading(false);
          setIsPlaying(false);
          setPlaybackState('offline');
          void clearLockScreenNotification();
          setError(
            'ইন্টারনেট সংযোগ নেই। এই পর্বের Gemini/Edge/Cartesia অডিও আগে থেকে সংরক্ষিত না থাকায় চালানো যাচ্ছে না।'
          );
          return;
        }
        if (isNativeMissingBackendUrl()) {
          setIsLoading(false);
          setIsPlaying(false);
          setPlaybackState('failed');
          void clearLockScreenNotification();
          setError(
            'এই Android APK-তে লাইভ সার্ভার URL (VITE_API_BASE_URL) যুক্ত করা হয়নি, তাই নতুন অনলাইন অডিও (Gemini / Edge TTS / Cartesia) তৈরি করা যাচ্ছে না। আগে সেভ করা অডিও অফলাইনেই চলবে, অথবা সেটিংস থেকে ডিভাইস ভয়েস বেছে নিন কিংবা পাবলিশড সার্ভার URL দিয়ে APK নতুন করে বিল্ড করুন।'
          );
          return;
        }
        setPlaybackState('generating');
        const status = await fetchServerFreeApiStatus(true);
        setFreeApisStatus(status);
        setServerGeminiAvailable(status.serverGeminiAvailable);
        setServerEdgeAvailable(status.serverEdgeAvailable !== false);
        setServerCartesiaAvailable(status.serverCartesiaAvailable);

        if (voiceSourcePreference === 'auto') {
          const autoReady = Boolean(
            status.serverGeminiAvailable || status.serverCartesiaAvailable
          );
          if (!autoReady) {
            setIsLoading(false);
            setIsPlaying(false);
            setPlaybackState('failed');
            void clearLockScreenNotification();
            setError(
              'সার্ভার থেকে Gemini বা Cartesia ইঞ্জিন সাড়া দিচ্ছে না (নেটওয়ার্ক ধীর বা API কী অনুপস্থিত থাকতে পারে)। আবার চেষ্টা করুন অথবা সেটিংস থেকে ম্যানুয়াল ইঞ্জিন বেছে নিন।'
            );
            return;
          }
        } else {
          const serverReachable = Boolean(
            status.serverGeminiAvailable ||
              status.serverEdgeAvailable !== false ||
              status.serverCartesiaAvailable ||
              status.freeApis.tts.some((t) => t.id === 'google-free-tts')
          );
          if (!serverReachable) {
            setIsLoading(false);
            setIsPlaying(false);
            setPlaybackState('failed');
            void clearLockScreenNotification();
            setError(
              voiceSourcePreference === 'google_free'
                ? 'Google Free TTS সার্ভারের সাথে সংযোগ পাওয়া যাচ্ছে না। আবার চেষ্টা করুন।'
                : 'সার্ভারের সাথে সংযোগ পাওয়া যাচ্ছে না। আবার চেষ্টা করুন অথবা সেটিংস থেকে ম্যানুয়াল ইঞ্জিন বেছে নিন।'
            );
            return;
          }
        }
      }

      try {
        const { url, isObjectUrl, fromCache, translated, providerUsed } =
          await synthesizeAndCacheBlock(
            targetStory,
            track,
            block,
            useExpressive,
            audioLanguage,
            preferredProvider
          );
        if (sessionTokenRef.current !== token) {
          if (isObjectUrl) URL.revokeObjectURL(url);
          return;
        }

        if (isObjectUrl) {
          activeObjectUrlRef.current = url;
        }

        const isGoogleFree = providerUsed === 'google-free-tts';
        const isEdge =
          providerUsed === 'edge-tts' ||
          providerUsed.toLowerCase().includes('edge');
        const isGemini25Flash = providerUsed === 'gemini-2.5-flash-preview-tts';
        const isGemini25Pro = providerUsed === 'gemini-2.5-pro-preview-tts';
        const isCartesia =
          providerUsed === 'cartesia-sonic' ||
          providerUsed.toLowerCase().startsWith('cartesia');
        setActivePlaybackEngine(
          fromCache
            ? 'cache'
            : isGoogleFree
              ? 'google_free'
              : isEdge
                ? 'edge'
                : isGemini25Flash
                  ? 'gemini_25_flash'
                  : isGemini25Pro
                    ? 'gemini_25_pro'
                    : isCartesia
                      ? 'cartesia'
                      : 'gemini'
        );
        setActiveProviderUsed(
          fromCache
            ? providerUsed === 'server-cache'
              ? 'সার্ভার ক্যাশ (০ ক্রেডিট)'
              : `${providerUsed} · অফলাইন ক্যাশ`
            : isGoogleFree
              ? 'Google Free TTS (অনলাইন · সেভ হয়নি)'
              : isEdge
                ? 'Edge TTS (বাংলা)'
                : isGemini25Flash
                  ? 'Gemini 2.5 Flash TTS (Experimental)'
                  : isGemini25Pro
                    ? 'Gemini 2.5 Pro TTS (Experimental)'
                    : isCartesia
                      ? 'Cartesia Sonic TTS'
                      : providerUsed
        );

        if (!fromCache && translated) {
          const langLabel = getAudioLanguageOption(audioLanguage).nativeLabel;
          const engineTag = isGoogleFree
            ? 'Google Free MP3 TTS (অনলাইন)'
            : isEdge
              ? 'Edge TTS'
              : isCartesia
                ? 'Cartesia Sonic TTS'
                : 'Gemini TTS';
          setFallbackNotice(
            isGoogleFree
              ? `মাল্টি-ল্যাঙ্গুয়েজ ডাবিং (${langLabel}) অনলাইনে চলছে — ফোনে সেভ করা হয়নি · ${engineTag}`
              : `মাল্টি-ল্যাঙ্গুয়েজ ডাবিং (${langLabel}) তৈরি ও সংরক্ষণ হয়েছে · ${engineTag}`
          );
        } else if (!fromCache && isEdge && voiceSourcePreference === 'auto') {
          setFallbackNotice(null);
        } else if (!fromCache && isCartesia && voiceSourcePreference === 'auto') {
          setFallbackNotice(null);
        }

        if (!audioRef.current) {
          audioRef.current = new Audio();
        }
        const audio = audioRef.current;
        audio.preload = 'auto';
        audio.setAttribute('playsinline', 'true');
        audio.setAttribute('webkit-playsinline', 'true');
        audio.src = url;
        audio.playbackRate = rate;
        audio.volume = audioVolume;
        try {
          audio.load();
        } catch {
          // Ignore load errors on WebViews that auto-load on src assignment
        }

        audio.onloadedmetadata = () => {
          if (sessionTokenRef.current === token && Number.isFinite(audio.duration)) {
            setDuration(audio.duration);
          }
        };

        audio.onwaiting = () => {
          if (sessionTokenRef.current === token) {
            setPlaybackState('buffering');
          }
        };

        audio.onplaying = () => {
          if (sessionTokenRef.current === token) {
            setPlaybackState('playing');
            if (ambienceEngine.isEnabled()) {
              ambienceEngine.setPlaybackActive(true);
            }
          }
        };

        audio.onpause = () => {
          if (sessionTokenRef.current === token && !audio.ended) {
            ambienceEngine.setPlaybackActive(false);
            setPlaybackState((prev) =>
              prev === 'loading' || prev === 'generating' || prev === 'failed'
                ? prev
                : 'paused'
            );
          }
        };

        audio.ontimeupdate = () => {
          if (sessionTokenRef.current === token) {
            setCurrentTime(audio.currentTime);
            const dur =
              Number.isFinite(audio.duration) && audio.duration > 0
                ? audio.duration
                : 0;
            if (dur > 0) {
              setDuration(dur);
            }
            persistPosition({
              storyId: targetStory.id,
              trackId: track.id,
              trackIndex: targetTrackIdx,
              blockIndex: targetBlockIdx,
              currentTime: audio.currentTime,
              duration: dur,
              completed: false,
            });
          }
        };

        audio.onended = () => {
          if (sessionTokenRef.current !== token) return;
          scheduleNextAfterBlock(
            token,
            targetStory,
            targetTrackIdx,
            targetBlockIdx,
            blocks.length,
            useExpressive,
            rate,
            autoNext
          );
        };

        audio.onerror = () => {
          if (sessionTokenRef.current !== token) return;
          setIsPlaying(false);
          setIsLoading(false);
          setPlaybackState('failed');
          ambienceEngine.setPlaybackActive(false);
          setError('অডিও ফাইলটি চালানো যায়নি।');
          void clearLockScreenNotification();
        };

        // Guard mobile WebView audio.play() with a timeout so it can never hang forever on "loading".
        await new Promise<void>((resolve, reject) => {
          let settled = false;
          const finish = (err?: unknown) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(playTimer);
            if (err) reject(err);
            else resolve();
          };
          const playTimer = window.setTimeout(() => {
            finish(new Error('AUDIO_PLAY_TIMEOUT'));
          }, 10_000);
          try {
            const playPromise = audio.play();
            if (playPromise && typeof playPromise.then === 'function') {
              playPromise.then(() => finish()).catch((e) => finish(e));
            } else {
              finish();
            }
          } catch (e) {
            finish(e);
          }
        });
        if (sessionTokenRef.current === token) {
          setIsLoading(false);
          setPlaybackState('playing');
          ambienceEngine.setPlaybackActive(true);
          void updateLockScreenNotification({
            title: track.title,
            subtitle: `${targetStory.title} · অংশ ${targetBlockIdx + 1}/${blocks.length}`,
            isPlaying: true,
          });
        }
      } catch (err) {
        if (sessionTokenRef.current !== token) return;

        setIsLoading(false);
        setIsPlaying(false);
        setPlaybackState(err instanceof OfflineError ? 'offline' : 'failed');
        ambienceEngine.setPlaybackActive(false);
        void clearLockScreenNotification();

        if (err instanceof GeminiQuotaError) {
          const canAutoResume =
            err.quotaType === 'RPM' && err.retryAfterSeconds <= 70;
          if (canAutoResume) {
            pendingResumeRef.current = {
              targetStory,
              targetTrackIdx,
              targetBlockIdx,
              useExpressive,
              rate,
              autoNext,
              token,
            };
          }
          setQuotaError({
            quotaType: err.quotaType,
            retryAfterSeconds: err.retryAfterSeconds,
            message: err.message,
            autoResumePending: canAutoResume,
          });
          return;
        }

        if (
          voiceSourcePreference === 'auto' &&
          (err instanceof OfflineError || err instanceof ServerUnavailableError)
        ) {
          setError(
            'Cartesia ও Gemini কোনোটিই এই মুহূর্তে ব্যবহার করা যাচ্ছে না। আবার চেষ্টা করুন অথবা সেটিংস থেকে ম্যানুয়াল ইঞ্জিন বেছে নিন।'
          );
          return;
        }

        const errName = err instanceof Error ? err.name : '';
        const errMsg = err instanceof Error ? err.message : '';
        if (errName === 'NotAllowedError') {
          setError(
            'ফোনের ব্রাউজার অটোপ্লে আটকে দিয়েছে। অডিও তৈরি হয়ে গেছে—আবার প্লে বাটনে ট্যাপ করুন।'
          );
          return;
        }
        if (errMsg === 'AUDIO_PLAY_TIMEOUT') {
          setError(
            'ফোনে অডিও প্লে শুরু হতে বেশি সময় নিচ্ছে। আবার প্লে বাটনে ট্যাপ করুন।'
          );
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : 'অডিও তৈরি করা সম্ভব হয়নি। আবার চেষ্টা করুন।'
        );
      }
    },
    [
      audioLanguage,
      audioVolume,
      getSceneCacheKey,
      persistPosition,
      playingStoryId,
      playingTrackIndex,
      scheduleNextAfterBlock,
      stopAudioElement,
      synthesizeAndCacheBlock,
      voiceSourcePreference,
    ]
  );

  useEffect(() => {
    playBlockAtRef.current = playBlockAt;
  }, [playBlockAt]);

  // RPM countdown & auto-resume
  useEffect(() => {
    if (
      !quotaError ||
      quotaError.quotaType !== 'RPM' ||
      quotaError.retryAfterSeconds <= 0
    ) {
      return;
    }

    const id = window.setInterval(() => {
      setQuotaError((prev) => {
        if (!prev) return null;
        if (prev.retryAfterSeconds <= 1) {
          const resume = pendingResumeRef.current;
          pendingResumeRef.current = null;
          if (resume && sessionTokenRef.current === resume.token) {
            window.setTimeout(() => {
              if (sessionTokenRef.current === resume.token) {
                void playBlockAt(
                  resume.targetStory,
                  resume.targetTrackIdx,
                  resume.targetBlockIdx,
                  resume.useExpressive,
                  resume.rate,
                  resume.autoNext
                );
              }
            }, 50);
          }
          return null;
        }
        return { ...prev, retryAfterSeconds: prev.retryAfterSeconds - 1 };
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [playBlockAt, quotaError]);

  const selectStory = useCallback(
    (nextStoryId: string, autoStart = false) => {
      const target = stories.find((s) => s.id === nextStoryId);
      if (!target) return;

      // Only update the viewed story ("দেখছি যে গল্প"); keep playing audio, ambience & notification uninterrupted!
      setStoryId(target.id);
      setTrackIndex(0);
      setActiveBlockIndex(0);

      if (autoStart) {
        setError(null);
        setQuotaError(null);
        setFallbackNotice(null);
        ambienceEngine.unlock();
        void playBlockAt(target, 0, 0, expressive, playbackRate, autoAdvance);
      }
    },
    [autoAdvance, expressive, playBlockAt, playbackRate, stories]
  );

  const selectTrack = useCallback(
    (nextTrackIdx: number, autoStart = true) => {
      if (!activeStory) return;
      const clamped = Math.max(
        0,
        Math.min(activeStory.tracks.length - 1, nextTrackIdx)
      );
      setTrackIndex(clamped);
      setActiveBlockIndex(0);
      if (!autoStart) {
        return;
      }
      ambienceEngine.unlock();
      void playBlockAt(
        activeStory,
        clamped,
        0,
        expressive,
        playbackRate,
        autoAdvance
      );
    },
    [activeStory, autoAdvance, expressive, playBlockAt, playbackRate]
  );

  const selectStoryAndTrack = useCallback(
    (nextStoryId: string, nextTrackIdx: number, autoStart = true) => {
      const target = stories.find((s) => s.id === nextStoryId);
      if (!target) return;
      const clamped = Math.max(
        0,
        Math.min(target.tracks.length - 1, nextTrackIdx)
      );
      setStoryId(target.id);
      setTrackIndex(clamped);
      setActiveBlockIndex(0);
      if (!autoStart) {
        return;
      }
      ambienceEngine.unlock();
      void playBlockAt(
        target,
        clamped,
        0,
        expressive,
        playbackRate,
        autoAdvance
      );
    },
    [autoAdvance, expressive, playBlockAt, playbackRate, stories]
  );

  const togglePlayingStoryPlayPause = useCallback(() => {
    const targetStory = playingStory ?? activeStory;
    const targetTrack = playingTrack ?? activeTrack;
    const targetTrackIdx = playingStory ? playingTrackIndex : trackIndex;
    const targetBlockIdx = playingStory ? playingBlockIndex : activeBlockIndex;
    const targetBlocksLen = playingStory
      ? playingTrackBlocks.length
      : trackBlocks.length;
    if (!targetStory || !targetTrack) return;
    ambienceEngine.unlock();

    if (activePlaybackEngine === 'device' && !isLoading) {
      if (isPlaying) {
        void deviceTtsSequencer.pause();
        setIsPlaying(false);
        setPlaybackState('paused');
        ambienceEngine.setPlaybackActive(false);
        void updateLockScreenNotification({
          title: targetTrack.title,
          subtitle: `${targetStory.title} · বিরতি`,
          isPlaying: false,
        });
        return;
      }
      if (deviceTtsSequencer.getDuration() > 0) {
        void deviceTtsSequencer.resume();
        setIsPlaying(true);
        setPlaybackState('playing');
        ambienceEngine.setPlaybackActive(true);
        void updateLockScreenNotification({
          title: targetTrack.title,
          subtitle: `${targetStory.title} · ডিভাইস ভয়েস`,
          isPlaying: true,
        });
        return;
      }
    }

    const audio = audioRef.current;
    if (audio && audio.src && !isLoading && activePlaybackEngine !== 'device') {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
        setPlaybackState('paused');
        ambienceEngine.setPlaybackActive(false);
        void updateLockScreenNotification({
          title: targetTrack.title,
          subtitle: `${targetStory.title} · বিরতি`,
          isPlaying: false,
        });
        return;
      }
      if (
        !audio.ended &&
        audio.currentTime > 0 &&
        audio.currentTime < (audio.duration || Infinity)
      ) {
        void audio.play();
        setIsPlaying(true);
        setPlaybackState('playing');
        ambienceEngine.setPlaybackActive(true);
        void updateLockScreenNotification({
          title: targetTrack.title,
          subtitle: `${targetStory.title} · অংশ ${targetBlockIdx + 1}/${targetBlocksLen}`,
          isPlaying: true,
        });
        return;
      }
    }

    if (isLoading) {
      sessionTokenRef.current++;
      stopAudioElement();
      setIsPlaying(false);
      setIsLoading(false);
      setPlaybackState('idle');
      ambienceEngine.setPlaybackActive(false);
      void clearLockScreenNotification();
      return;
    }

    if (isPlaying) {
      audio?.pause();
      setIsPlaying(false);
      setPlaybackState('paused');
    }

    void playBlockAt(
      targetStory,
      targetTrackIdx,
      targetBlockIdx,
      expressive,
      playbackRate,
      autoAdvance
    );
  }, [
    activeBlockIndex,
    activePlaybackEngine,
    activeStory,
    activeTrack,
    autoAdvance,
    expressive,
    isLoading,
    isPlaying,
    playBlockAt,
    playbackRate,
    playingBlockIndex,
    playingStory,
    playingTrack,
    playingTrackBlocks.length,
    playingTrackIndex,
    stopAudioElement,
    trackBlocks.length,
    trackIndex,
  ]);

  const togglePlayPause = useCallback(() => {
    if (!activeStory || !activeTrack) return;
    // If the user is browsing a different story/track, pressing Play stops the old one and starts the viewed one.
    if (playingStory && !isViewingPlayingTrack) {
      ambienceEngine.unlock();
      void playBlockAt(
        activeStory,
        trackIndex,
        activeBlockIndex,
        expressive,
        playbackRate,
        autoAdvance
      );
      return;
    }
    togglePlayingStoryPlayPause();
  }, [
    activeBlockIndex,
    activeStory,
    activeTrack,
    autoAdvance,
    expressive,
    isViewingPlayingTrack,
    playBlockAt,
    playbackRate,
    playingStory,
    togglePlayingStoryPlayPause,
    trackIndex,
  ]);

  const focusPlayingStory = useCallback(() => {
    if (!playingStory) return;
    setStoryId(playingStory.id);
    setTrackIndex(playingTrackIndex);
    setActiveBlockIndex(playingBlockIndex);
  }, [playingBlockIndex, playingStory, playingTrackIndex]);

  const stopAllPlayback = useCallback(() => {
    sessionTokenRef.current++;
    stopAudioElement();
    setIsPlaying(false);
    setIsLoading(false);
    setPlaybackState('idle');
    setCurrentTime(0);
    setDuration(0);
    setPlayingStoryId('');
    setPlayingTrackIndex(0);
    setPlayingBlockIndex(0);
    setActivePlaybackEngine(null);
    setActiveProviderUsed(null);
    ambienceEngine.setPlaybackActive(false);
    void clearLockScreenNotification();
  }, [stopAudioElement]);

  const playActiveBlockWithDeviceTts = useCallback(() => {
    if (!activeStory) return;
    void playBlockAt(
      activeStory,
      trackIndex,
      activeBlockIndex,
      expressive,
      playbackRate,
      autoAdvance,
      true
    );
  }, [
    activeBlockIndex,
    activeStory,
    autoAdvance,
    expressive,
    playBlockAt,
    playbackRate,
    trackIndex,
  ]);

  const stepTrack = useCallback(
    (delta: -1 | 1) => {
      if (!activeStory) return;
      const next = Math.max(
        0,
        Math.min(activeStory.tracks.length - 1, trackIndex + delta)
      );
      void playBlockAt(
        activeStory,
        next,
        0,
        expressive,
        playbackRate,
        autoAdvance
      );
    },
    [activeStory, autoAdvance, expressive, playBlockAt, playbackRate, trackIndex]
  );

  const stepBlock = useCallback(
    (delta: -1 | 1) => {
      if (!activeStory) return;
      const next = Math.max(
        0,
        Math.min(trackBlocks.length - 1, activeBlockIndex + delta)
      );
      void playBlockAt(
        activeStory,
        trackIndex,
        next,
        expressive,
        playbackRate,
        autoAdvance
      );
    },
    [
      activeBlockIndex,
      activeStory,
      autoAdvance,
      expressive,
      playBlockAt,
      playbackRate,
      trackBlocks.length,
      trackIndex,
    ]
  );

  const seekTo = useCallback(
    (seconds: number) => {
      if (activePlaybackEngine === 'device') {
        void deviceTtsSequencer.seekTo(seconds);
        return;
      }
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration)) return;
      const clamped = Math.max(0, Math.min(audio.duration, seconds));
      audio.currentTime = clamped;
      setCurrentTime(clamped);
    },
    [activePlaybackEngine]
  );

  const skipSeconds = useCallback(
    (delta: number) => {
      if (activePlaybackEngine === 'device') {
        void deviceTtsSequencer.seekTo(deviceTtsSequencer.getCurrentTime() + delta);
        return;
      }
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration)) return;
      const clamped = Math.max(0, Math.min(audio.duration, audio.currentTime + delta));
      audio.currentTime = clamped;
      setCurrentTime(clamped);
    },
    [activePlaybackEngine]
  );

  const updatePlaybackRate = useCallback(
    (nextRate: number) => {
      setPlaybackRate(nextRate);
      if (activePlaybackEngine === 'device') {
        void deviceTtsSequencer.setPlaybackRate(nextRate);
      }
      if (audioRef.current) {
        audioRef.current.playbackRate = nextRate;
      }
    },
    [activePlaybackEngine]
  );

  const updateAudioVolume = useCallback((nextVolume: number) => {
    const clamped = Number.isFinite(nextVolume)
      ? Math.max(0, Math.min(1, nextVolume))
      : 1;
    setAudioVolumeState(clamped);
    ambienceEngine.setVoiceVolume(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
    try {
      localStorage.setItem(AUDIO_VOLUME_PREF_KEY, clamped.toFixed(2));
    } catch {
      // Ignore storage issues
    }
  }, []);

  const setSleepTimer = useCallback((mode: SleepTimerMode) => {
    setSleepTimerMode(mode);
    if (typeof mode === 'number') {
      setSleepTimerRemainingSec(mode * 60);
    } else {
      setSleepTimerRemainingSec(null);
    }
  }, []);

  // Sleep timer countdown
  useEffect(() => {
    if (typeof sleepTimerMode !== 'number' || !isPlaying) return;
    const id = window.setInterval(() => {
      setSleepTimerRemainingSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          const audio = audioRef.current;
          if (audio) audio.pause();
          void deviceTtsSequencer.pause();
          setIsPlaying(false);
          setPlaybackState('paused');
          setSleepTimerMode('off');
          ambienceEngine.setPlaybackActive(false);
          void clearLockScreenNotification();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, sleepTimerMode]);

  const resumeStoryFromHistory = useCallback(
    (targetStoryId: string, autoStart = true) => {
      const target = stories.find((s) => s.id === targetStoryId);
      if (!target) return;
      const saved = playbackHistory[targetStoryId];
      const nextTrackIdx = saved
        ? Math.max(0, Math.min(target.tracks.length - 1, saved.trackIndex))
        : 0;
      const targetTrack = target.tracks[nextTrackIdx];
      const blocks = buildTrackSceneBlocks(
        targetTrack,
        inferStoryDefaultVoice(target),
        target.characterDirections
      );
      const nextBlockIdx = saved
        ? Math.max(0, Math.min(Math.max(0, blocks.length - 1), saved.blockIndex))
        : 0;
      if (autoStart) {
        ambienceEngine.unlock();
        void playBlockAt(
          target,
          nextTrackIdx,
          nextBlockIdx,
          expressive,
          playbackRate,
          autoAdvance
        );
      } else {
        setStoryId(target.id);
        setTrackIndex(nextTrackIdx);
        setActiveBlockIndex(nextBlockIdx);
        setPlaybackState('idle');
      }
    },
    [autoAdvance, expressive, playBlockAt, playbackHistory, playbackRate, stories]
  );

  const forgetStoryHistory = useCallback((targetStoryId: string) => {
    setPlaybackHistory(removeStoryPlaybackPosition(targetStoryId));
  }, []);

  const toggleAmbience = useCallback(() => {
    if (!activeTrack) return;
    setAmbienceEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AMBIENCE_PREF_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage issues
      }
      if (next) {
        ambienceEngine.unlock();
      }
      ambienceEngine.setEnabled(next, activeTrack.ambience);
      return next;
    });
  }, [activeTrack]);

  const updateAmbienceVolume = useCallback((nextVolume: number) => {
    const clamped = Number.isFinite(nextVolume)
      ? Math.max(0, Math.min(1, nextVolume))
      : 0.15;
    setAmbienceVolume(clamped);
    ambienceEngine.setVolume(clamped);
    try {
      localStorage.setItem(AMBIENCE_VOLUME_PREF_KEY, clamped.toFixed(2));
    } catch {
      // Ignore storage issues
    }
  }, []);

  const previewAmbience = useCallback(() => {
    ambienceEngine.previewMood(activeTrack?.ambience, {
      storyId: activeStory?.id,
      storyTitle: activeStory?.title,
      cue: trackBlocks[activeBlockIndex]?.cues[0],
    });
  }, [activeBlockIndex, activeStory?.id, activeStory?.title, activeTrack?.ambience, trackBlocks]);

  useEffect(() => {
    return ambienceEngine.subscribe(setAtmosphereSnapshot);
  }, []);

  // Dynamically sync SFX mood to the PLAYING story (so browsing another story never alters ambience)
  useEffect(() => {
    const targetStory = playingStory ?? activeStory;
    const targetTrack = playingTrack ?? activeTrack;
    const targetBlocks = playingStory ? playingTrackBlocks : trackBlocks;
    const targetBlockIdx = playingStory ? playingBlockIndex : activeBlockIndex;
    if (!targetTrack) return;
    const block = targetBlocks[targetBlockIdx];
    if (!block || block.cues.length === 0) {
      ambienceEngine.setScene(targetTrack.ambience, {
        storyId: targetStory?.id,
        storyTitle: targetStory?.title,
      });
      return;
    }

    let estimatedCue = block.cues[0];
    if (duration > 0 && currentTime > 0) {
      const ratio = Math.max(0, Math.min(0.9999, currentTime / duration));
      const targetChar = ratio * Math.max(1, block.totalChars);
      let acc = 0;
      for (const cue of block.cues) {
        acc += cue.text.length;
        if (targetChar <= acc) {
          estimatedCue = cue;
          break;
        }
      }
    }

    ambienceEngine.updateCueContext({
      fallbackAmbience: targetTrack.ambience,
      storyId: targetStory?.id,
      storyTitle: targetStory?.title,
      cue: estimatedCue,
      isPlaying: isPlaying && !isLoading && ambienceEnabled,
    });
  }, [
    activeBlockIndex,
    activeStory,
    activeTrack,
    ambienceEnabled,
    currentTime,
    duration,
    isLoading,
    isPlaying,
    playingBlockIndex,
    playingStory,
    playingTrack,
    playingTrackBlocks,
    trackBlocks,
  ]);

  useEffect(() => {
    let cleanup: (() => void) | null = null;
    void bindMediaSessionHandlers({
      onPlay: () => {
        if (!isPlaying) togglePlayingStoryPlayPause();
      },
      onPause: () => {
        if (isPlaying) togglePlayingStoryPlayPause();
      },
      onStop: () => {
        stopAllPlayback();
      },
      onNext: () => {
        const targetStory = playingStory ?? activeStory;
        const targetTrackIdx = playingStory ? playingTrackIndex : trackIndex;
        const targetBlockIdx = playingStory ? playingBlockIndex : activeBlockIndex;
        const targetBlocks = playingStory ? playingTrackBlocks : trackBlocks;
        if (!targetStory) return;
        if (targetBlockIdx + 1 < targetBlocks.length) {
          void playBlockAt(
            targetStory,
            targetTrackIdx,
            targetBlockIdx + 1,
            expressive,
            playbackRate,
            autoAdvance
          );
        } else if (targetTrackIdx + 1 < targetStory.tracks.length) {
          void playBlockAt(
            targetStory,
            targetTrackIdx + 1,
            0,
            expressive,
            playbackRate,
            autoAdvance
          );
        }
      },
      onPrevious: () => {
        const targetStory = playingStory ?? activeStory;
        const targetTrackIdx = playingStory ? playingTrackIndex : trackIndex;
        const targetBlockIdx = playingStory ? playingBlockIndex : activeBlockIndex;
        if (!targetStory) return;
        if (targetBlockIdx > 0) {
          void playBlockAt(
            targetStory,
            targetTrackIdx,
            targetBlockIdx - 1,
            expressive,
            playbackRate,
            autoAdvance
          );
        } else if (targetTrackIdx > 0) {
          void playBlockAt(
            targetStory,
            targetTrackIdx - 1,
            0,
            expressive,
            playbackRate,
            autoAdvance
          );
        }
      },
      onSeekBackward: () => skipSeconds(-15),
      onSeekForward: () => skipSeconds(15),
    }).then((fn) => {
      cleanup = fn;
    });

    return () => {
      cleanup?.();
    };
  }, [
    activeBlockIndex,
    activeStory,
    autoAdvance,
    expressive,
    isPlaying,
    playBlockAt,
    playbackRate,
    playingBlockIndex,
    playingStory,
    playingTrackBlocks,
    playingTrackIndex,
    skipSeconds,
    stopAllPlayback,
    togglePlayingStoryPlayPause,
    trackBlocks,
    trackIndex,
  ]);

  const clearAutoBuildResumeTimer = useCallback(() => {
    if (autoBuildResumeTimerRef.current !== null) {
      window.clearTimeout(autoBuildResumeTimerRef.current);
      autoBuildResumeTimerRef.current = null;
    }
  }, []);

  const processAutoBuildQueueRef = useRef<() => Promise<void>>(
    async () => undefined
  );

  const processAutoBuildQueue = useCallback(async () => {
    if (autoBuildRunningRef.current) return;
    if (autoBuildQueueRef.current.length === 0) return;

    autoBuildRunningRef.current = true;
    autoBuildCancelRef.current = false;
    clearAutoBuildResumeTimer();

    try {
      while (
        autoBuildQueueRef.current.length > 0 &&
        !autoBuildCancelRef.current
      ) {
        const item = autoBuildQueueRef.current[0];
        const story =
          autoBuildStoryMapRef.current.get(item.storyId) ??
          storiesRef.current.find((s) => s.id === item.storyId);

        if (!story) {
          autoBuildQueueRef.current.shift();
          persistAutoBuildQueue(autoBuildQueueRef.current);
          continue;
        }

        autoBuildActiveStoryIdRef.current = story.id;
        const targetTracks =
          item.trackIds && item.trackIds.length > 0
            ? story.tracks.filter((t) => item.trackIds!.includes(t.id))
            : story.tracks;

        const effectiveVoice = inferStoryDefaultVoice(story);
        const allJobs: Array<{ track: StoryTrack; block: SceneBlock }> = [];
        for (const tr of targetTracks) {
          const blocks = buildTrackSceneBlocks(
            tr,
            effectiveVoice,
            story.characterDirections
          );
          for (const blk of blocks) {
            allJobs.push({ track: tr, block: blk });
          }
        }

        if (allJobs.length === 0) {
          autoBuildQueueRef.current.shift();
          autoBuildStoryMapRef.current.delete(story.id);
          persistAutoBuildQueue(autoBuildQueueRef.current);
          continue;
        }

        // Fast check for server reachability before synthesizing missing clips
        let serverChecked = false;
        let serverReachable = true;
        let completedCount = 0;
        let lastProvider: string | null = null;
        const failedSegments: FailedSegmentInfo[] = [];

        setAutoBuildState({
          active: true,
          storyId: story.id,
          storyTitle: story.title,
          completedBlocks: 0,
          totalBlocks: allJobs.length,
          queuedStories: autoBuildQueueRef.current.length,
          currentTrackTitle: allJobs[0].track.title,
          currentProvider: null,
          failedSegments: [],
          statusMessage: null,
          errorMessage: null,
        });

        // Background automatic generation strictly uses Cartesia -> Gemini only
        const preferredProvider: ServerTtsProviderMode = 'auto';

        let pausedForRetry = false;
        let abortedForConnectivity = false;

        for (const job of allJobs) {
          if (autoBuildCancelRef.current) break;

          const sceneKey = getSceneCacheKey(
            job.block,
            expressive,
            audioLanguage,
            story
          );
          const altSceneKey = getSceneCacheKey(
            job.block,
            !expressive,
            audioLanguage,
            story
          );

          const mustForceJobRegen =
            Boolean(item.forceRegenerate) ||
            shouldForceRegenerateBlock(job.block.id);

          if (!mustForceJobRegen) {
            const existing = await resolveAnyModeCachedSceneAudio(
              sceneKey,
              altSceneKey
            );
            if (existing) {
              if (existing.isObjectUrl) URL.revokeObjectURL(existing.url);
              completedCount += 1;
              setAutoBuildState({
                active: true,
                storyId: story.id,
                storyTitle: story.title,
                completedBlocks: completedCount,
                totalBlocks: allJobs.length,
                queuedStories: autoBuildQueueRef.current.length,
                currentTrackTitle: job.track.title,
                currentProvider: 'অফলাইন ক্যাশ',
                failedSegments: [...failedSegments],
                statusMessage: null,
                errorMessage: null,
              });
              continue;
            }
          }

          if (!serverChecked) {
            serverChecked = true;
            const status = await fetchServerFreeApiStatus();
            setFreeApisStatus(status);
            setServerGeminiAvailable(status.serverGeminiAvailable);
            setServerEdgeAvailable(status.serverEdgeAvailable !== false);
            setServerCartesiaAvailable(status.serverCartesiaAvailable);
            serverReachable = await checkAutoEnginesAvailable();
            if (!serverReachable) {
              abortedForConnectivity = true;
              const errMsg =
                'Gemini বা Cartesia কোনো ইঞ্জিন পাওয়া যায়নি—আবার চেষ্টা করুন।';
              failedSegments.push({
                blockId: job.block.id,
                trackId: job.track.id,
                trackTitle: job.track.title,
                blockIndex: job.block.blockIndex,
                error: errMsg,
              });
              setAutoBuildState({
                active: false,
                storyId: story.id,
                storyTitle: story.title,
                completedBlocks: completedCount,
                totalBlocks: allJobs.length,
                queuedStories: autoBuildQueueRef.current.length,
                currentTrackTitle: job.track.title,
                currentProvider: null,
                failedSegments: [...failedSegments],
                statusMessage: null,
                errorMessage: errMsg,
              });
              break;
            }
          }

          setAutoBuildState({
            active: true,
            storyId: story.id,
            storyTitle: story.title,
            completedBlocks: completedCount,
            totalBlocks: allJobs.length,
            queuedStories: autoBuildQueueRef.current.length,
            currentTrackTitle: job.track.title,
            currentProvider: lastProvider,
            failedSegments: [...failedSegments],
            statusMessage: null,
            errorMessage: null,
          });

          try {
            const synthResult = await synthesizeAndCacheBlock(
              story,
              job.track,
              job.block,
              expressive,
              audioLanguage,
              preferredProvider,
              mustForceJobRegen
            );
            lastProvider = synthResult.providerUsed;
            completedCount += 1;
            setAutoBuildState({
              active: true,
              storyId: story.id,
              storyTitle: story.title,
              completedBlocks: completedCount,
              totalBlocks: allJobs.length,
              queuedStories: autoBuildQueueRef.current.length,
              currentTrackTitle: job.track.title,
              currentProvider: lastProvider,
              failedSegments: [...failedSegments],
              statusMessage: null,
              errorMessage: null,
            });
            // Small polite yield so mobile UI remains silky smooth
            await new Promise((r) => window.setTimeout(r, 280));
          } catch (err) {
            if (err instanceof GeminiQuotaError) {
              if (err.quotaType === 'RPM' && err.retryAfterSeconds <= 70) {
                pausedForRetry = true;
                const waitSecs = Math.max(5, err.retryAfterSeconds);
                setAutoBuildState({
                  active: true,
                  storyId: story.id,
                  storyTitle: story.title,
                  completedBlocks: completedCount,
                  totalBlocks: allJobs.length,
                  queuedStories: autoBuildQueueRef.current.length,
                  currentTrackTitle: job.track.title,
                  currentProvider: lastProvider,
                  failedSegments: [...failedSegments],
                  statusMessage: `রেট লিমিট: ${waitSecs} সেকেন্ড পর অটো অডিও তৈরি আবার শুরু হবে...`,
                  errorMessage: null,
                });
                autoBuildResumeTimerRef.current = window.setTimeout(() => {
                  void processAutoBuildQueueRef.current();
                }, waitSecs * 1000);
                break;
              }
              abortedForConnectivity = true;
              failedSegments.push({
                blockId: job.block.id,
                trackId: job.track.id,
                trackTitle: job.track.title,
                blockIndex: job.block.blockIndex,
                error: err.message,
              });
              setAutoBuildState({
                active: false,
                storyId: story.id,
                storyTitle: story.title,
                completedBlocks: completedCount,
                totalBlocks: allJobs.length,
                queuedStories: autoBuildQueueRef.current.length,
                currentTrackTitle: job.track.title,
                currentProvider: lastProvider,
                failedSegments: [...failedSegments],
                statusMessage: null,
                errorMessage: err.message,
              });
              break;
            }

            if (
              err instanceof OfflineError ||
              err instanceof ServerUnavailableError
            ) {
              abortedForConnectivity = true;
              const errMsg =
                'Cartesia বা Gemini সার্ভারে সংযোগ পাওয়া যায়নি বলে অটো অডিও তৈরি থেমে আছে—আবার চেষ্টা করুন।';
              failedSegments.push({
                blockId: job.block.id,
                trackId: job.track.id,
                trackTitle: job.track.title,
                blockIndex: job.block.blockIndex,
                error: errMsg,
              });
              setAutoBuildState({
                active: false,
                storyId: story.id,
                storyTitle: story.title,
                completedBlocks: completedCount,
                totalBlocks: allJobs.length,
                queuedStories: autoBuildQueueRef.current.length,
                currentTrackTitle: job.track.title,
                currentProvider: lastProvider,
                failedSegments: [...failedSegments],
                statusMessage: null,
                errorMessage: errMsg,
              });
              break;
            }

            abortedForConnectivity = true;
            const errMsg =
              err instanceof Error
                ? err.message
                : 'অটো অডিও তৈরি করতে সমস্যা হয়েছে।';
            failedSegments.push({
              blockId: job.block.id,
              trackId: job.track.id,
              trackTitle: job.track.title,
              blockIndex: job.block.blockIndex,
              error: errMsg,
            });
            setAutoBuildState({
              active: false,
              storyId: story.id,
              storyTitle: story.title,
              completedBlocks: completedCount,
              totalBlocks: allJobs.length,
              queuedStories: autoBuildQueueRef.current.length,
              currentTrackTitle: job.track.title,
              currentProvider: lastProvider,
              failedSegments: [...failedSegments],
              statusMessage: null,
              errorMessage: errMsg,
            });
            break;
          }
        }

        if (pausedForRetry || abortedForConnectivity) {
          break;
        }

        if (autoBuildCancelRef.current) {
          setAutoBuildState({
            ...INITIAL_AUTO_BUILD_STATE,
            queuedStories: autoBuildQueueRef.current.length,
            statusMessage: 'অটো অডিও তৈরি বন্ধ করা হয়েছে।',
          });
          break;
        }

        // Story finished converting! Remove from queue and notify user
        autoBuildQueueRef.current.shift();
        autoBuildStoryMapRef.current.delete(story.id);
        persistAutoBuildQueue(autoBuildQueueRef.current);

        setAutoBuildState({
          active: false,
          storyId: story.id,
          storyTitle: story.title,
          completedBlocks: allJobs.length,
          totalBlocks: allJobs.length,
          queuedStories: autoBuildQueueRef.current.length,
          currentTrackTitle: null,
          currentProvider: lastProvider,
          failedSegments: [],
          statusMessage: `“${story.title}” সম্পূর্ণ অডিও প্রস্তুত ও ফোনে সংরক্ষিত হয়েছে (${allJobs.length}/${allJobs.length}) — এখন সরাসরি অফলাইনে শুনতে পারবেন।`,
          errorMessage: null,
        });
      }
    } finally {
      autoBuildRunningRef.current = false;
      autoBuildActiveStoryIdRef.current = null;
    }
  }, [
    audioLanguage,
    clearAutoBuildResumeTimer,
    expressive,
    getSceneCacheKey,
    synthesizeAndCacheBlock,
  ]);

  useEffect(() => {
    processAutoBuildQueueRef.current = processAutoBuildQueue;
  }, [processAutoBuildQueue]);

  const enqueueStoryAudioBuild = useCallback(
    (
      story: AudioStory,
      onlyTrackIds?: string[],
      options?: { forceRegenerate?: boolean }
    ) => {
      const forceRegenerate = Boolean(options?.forceRegenerate);
      autoBuildStoryMapRef.current.set(story.id, story);
      const existingIdx = autoBuildQueueRef.current.findIndex(
        (q) => q.storyId === story.id
      );
      if (existingIdx >= 0) {
        const existing = autoBuildQueueRef.current[existingIdx];
        if (!onlyTrackIds || onlyTrackIds.length === 0) {
          existing.trackIds = undefined;
        } else if (existing.trackIds && existing.trackIds.length > 0) {
          existing.trackIds = Array.from(
            new Set([...existing.trackIds, ...onlyTrackIds])
          );
        }
        if (forceRegenerate) {
          existing.forceRegenerate = true;
        }
      } else {
        autoBuildQueueRef.current.push({
          storyId: story.id,
          trackIds:
            onlyTrackIds && onlyTrackIds.length > 0 ? onlyTrackIds : undefined,
          forceRegenerate,
          createdAt: new Date().toISOString(),
        });
      }
      persistAutoBuildQueue(autoBuildQueueRef.current);
      autoBuildCancelRef.current = false;
      clearAutoBuildResumeTimer();
      void processAutoBuildQueue();
    },
    [clearAutoBuildResumeTimer, processAutoBuildQueue]
  );

  const resetActiveAudioIfMatching = useCallback(
    (targetStoryId?: string, targetTrackIds?: string[]) => {
      const currentPlayId = playingStory?.id ?? '';
      const currentPlayTrackId = playingTrack?.id ?? '';
      const storyMatch =
        !targetStoryId ||
        (currentPlayId !== '' && currentPlayId === targetStoryId);
      const trackMatch =
        !targetTrackIds ||
        targetTrackIds.length === 0 ||
        (currentPlayTrackId !== '' &&
          targetTrackIds.includes(currentPlayTrackId));
      if (storyMatch && trackMatch) {
        stopAllPlayback();
      }
    },
    [playingStory?.id, playingTrack?.id, stopAllPlayback]
  );

  const regenerateStoryAudio = useCallback(
    async (story: AudioStory, onlyTrackIds?: string[]) => {
      const targetTrackIds =
        onlyTrackIds && onlyTrackIds.length > 0 ? onlyTrackIds : undefined;
      resetActiveAudioIfMatching(story.id, targetTrackIds);
      if (targetTrackIds) {
        for (const tid of targetTrackIds) {
          await deleteTrackAudio(tid);
        }
      } else {
        await deleteStoryAudio(story.id);
      }
      await invalidateServerCacheForStoryTracks(
        story,
        targetTrackIds,
        audioLanguage
      );
      onStorageMutated?.();
      enqueueStoryAudioBuild(story, targetTrackIds, { forceRegenerate: true });
    },
    [
      audioLanguage,
      enqueueStoryAudioBuild,
      onStorageMutated,
      resetActiveAudioIfMatching,
    ]
  );

  const cancelAutoBuild = useCallback(
    (targetStoryId?: string) => {
      clearAutoBuildResumeTimer();
      if (targetStoryId) {
        autoBuildQueueRef.current = autoBuildQueueRef.current.filter(
          (q) => q.storyId !== targetStoryId
        );
        autoBuildStoryMapRef.current.delete(targetStoryId);
        persistAutoBuildQueue(autoBuildQueueRef.current);
        if (autoBuildActiveStoryIdRef.current === targetStoryId) {
          autoBuildCancelRef.current = true;
        }
      } else {
        autoBuildCancelRef.current = true;
        autoBuildQueueRef.current = [];
        autoBuildStoryMapRef.current.clear();
        persistAutoBuildQueue([]);
      }
      setAutoBuildState(INITIAL_AUTO_BUILD_STATE);
    },
    [clearAutoBuildResumeTimer]
  );

  const dismissAutoBuildNotice = useCallback(() => {
    setAutoBuildState((prev) =>
      prev.active
        ? prev
        : {
            ...prev,
            statusMessage: null,
            errorMessage: null,
          }
    );
  }, []);

  // Automatically resume any pending auto-build queue left from a previous session
  useEffect(() => {
    if (autoBuildBootedRef.current) return;
    if (stories.length === 0) return;
    if (autoBuildQueueRef.current.length === 0) {
      autoBuildBootedRef.current = true;
      return;
    }
    autoBuildBootedRef.current = true;
    const tid = window.setTimeout(() => {
      void processAutoBuildQueueRef.current();
    }, 1200);
    return () => window.clearTimeout(tid);
  }, [stories.length]);

  useEffect(() => {
    return () => {
      sessionTokenRef.current++;
      clearAutoBuildResumeTimer();
      stopAudioElement();
      ambienceEngine.stop();
      void clearLockScreenNotification();
    };
  }, [clearAutoBuildResumeTimer, stopAudioElement]);

  const retryActiveBlock = useCallback(() => {
    if (!activeStory) return;
    ambienceEngine.unlock();
    pendingResumeRef.current = null;
    setError(null);
    setQuotaError(null);
    void playBlockAt(
      activeStory,
      trackIndex,
      activeBlockIndex,
      expressive,
      playbackRate,
      autoAdvance
    );
  }, [
    activeBlockIndex,
    activeStory,
    autoAdvance,
    expressive,
    playBlockAt,
    playbackRate,
    trackIndex,
  ]);

  const retryAutoBuild = useCallback(() => {
    clearAutoBuildResumeTimer();
    autoBuildCancelRef.current = false;
    setAutoBuildState((prev) => ({
      ...prev,
      errorMessage: null,
      statusMessage: null,
    }));
    void processAutoBuildQueueRef.current();
  }, [clearAutoBuildResumeTimer]);

  const retryFailedSegmentsOnly = useCallback(
    (story: AudioStory, trackIds?: string[]) => {
      enqueueStoryAudioBuild(story, trackIds, { forceRegenerate: false });
    },
    [enqueueStoryAudioBuild]
  );

  return {
    activeStory,
    activeTrack,
    trackIndex,
    trackBlocks,
    activeBlock,
    activeBlockIndex,
    playingStory,
    playingTrack,
    playingTrackIndex,
    playingBlockIndex,
    isViewingPlayingTrack,
    isPlaying,
    isLoading,
    playbackState,
    isOnline,
    currentTime,
    duration,
    audioVolume,
    sleepTimerMode,
    sleepTimerRemainingSec,
    playbackHistory,
    error,
    quotaError,
    fallbackNotice,
    activePlaybackEngine,
    activeProviderUsed,
    voiceSourcePreference,
    audioLanguage,
    serverGeminiAvailable,
    serverEdgeAvailable,
    serverCartesiaAvailable,
    freeApisStatus,
    playbackRate,
    expressive,
    ambienceEnabled,
    ambienceVolume,
    atmosphereSnapshot,
    autoAdvance,
    setVoiceSourcePreference,
    setAudioLanguage,
    setExpressive,
    setAutoAdvance,
    updatePlaybackRate,
    updateAudioVolume,
    setSleepTimer,
    toggleAmbience,
    updateAmbienceVolume,
    previewAmbience,
    selectStory,
    selectStoryAndTrack,
    resumeStoryFromHistory,
    forgetStoryHistory,
    selectTrack,
    togglePlayPause,
    togglePlayingStoryPlayPause,
    focusPlayingStory,
    stopAllPlayback,
    playActiveBlockWithDeviceTts,
    retryActiveBlock,
    stepTrack,
    stepBlock,
    seekTo,
    skipSeconds,
    autoBuildState,
    enqueueStoryAudioBuild,
    retryFailedSegmentsOnly,
    regenerateStoryAudio,
    resetActiveAudioIfMatching,
    cancelAutoBuild,
    retryAutoBuild,
    dismissAutoBuildNotice,
    dismissFallbackNotice: () => setFallbackNotice(null),
    clearError: () => {
      pendingResumeRef.current = null;
      setError(null);
      setQuotaError(null);
    },
  };
}
