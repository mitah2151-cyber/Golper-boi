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
  requestPersistentBrowserStorage,
  resolveAnyModeCachedSceneAudio,
  resolveCachedSceneAudio,
  saveSceneAudioToStorage,
} from '../services/audioStorage';
import { deviceTtsSequencer } from '../services/deviceTtsPlayer';
import {
  AUDIO_LANGUAGE_OPTIONS,
  type AudioLanguageCode,
  detectTextLanguageCode,
  getAudioLanguageOption,
} from '../data/languages';
import {
  checkServerReachable,
  fetchServerFreeApiStatus,
  GeminiQuotaError,
  OfflineError,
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

const VOICE_SOURCE_PREF_KEY = 'madam_voice_source_pref_v1';
const AUDIO_LANG_PREF_KEY = 'madam_audio_lang_pref_v1';
const AMBIENCE_PREF_KEY = 'madam_ambience_enabled_v1';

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

export type VoiceSourcePreference =
  | 'auto'
  | 'gemini'
  | 'cartesia'
  | 'google_free'
  | 'device';
export type ActivePlaybackEngine =
  | 'cache'
  | 'gemini'
  | 'cartesia'
  | 'google_free'
  | 'device'
  | null;

function loadVoiceSourcePref(): VoiceSourcePreference {
  try {
    const raw = localStorage.getItem(VOICE_SOURCE_PREF_KEY);
    if (
      raw === 'gemini' ||
      raw === 'cartesia' ||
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
  cleanTagVersion?: 'v2'
): string {
  const mode = useExpressive ? 'exp' : 'lite';
  const voiceSuffix = femaleVoiceOverride ? `::${femaleVoiceOverride}` : '';
  const tagSuffix = cleanTagVersion ? `::${cleanTagVersion}` : '';
  if (audioLanguage === 'auto' || audioLanguage === 'bn-BD') {
    return `${blockId}::${mode}${voiceSuffix}${tagSuffix}`;
  }
  return `${blockId}::${mode}::${audioLanguage}${voiceSuffix}${tagSuffix}`;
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

export function useAudioDramaPlayer(
  stories: AudioStory[],
  onStorageMutated?: () => void
) {
  const [storyId, setStoryId] = useState<string>(stories[0]?.id ?? '');
  const [trackIndex, setTrackIndex] = useState<number>(0);
  const [activeBlockIndex, setActiveBlockIndex] = useState<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [error, setError] = useState<string | null>(null);
  const [quotaError, setQuotaError] = useState<QuotaErrorInfo | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  const [playbackRate, setPlaybackRate] = useState(1);
  const [expressive, setExpressive] = useState(true);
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
  const [serverCartesiaAvailable, setServerCartesiaAvailable] = useState(false);
  const [freeApisStatus, setFreeApisStatus] =
    useState<ServerFreeApiStatus | null>(null);
  const [activePlaybackEngine, setActivePlaybackEngine] =
    useState<ActivePlaybackEngine>(null);
  const [activeProviderUsed, setActiveProviderUsed] = useState<string | null>(
    null
  );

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

  useEffect(() => {
    void requestPersistentBrowserStorage();
    void fetchServerFreeApiStatus(true).then((status) => {
      setFreeApisStatus(status);
      setServerGeminiAvailable(status.serverGeminiAvailable);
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
      story: AudioStory | undefined = activeStory
    ) =>
      buildSceneCacheKey(
        block.id,
        useExpressive,
        lang,
        story ? getStoryFemaleVoiceOverride(story) : undefined,
        story && !story.isBuiltIn ? 'v2' : undefined
      ),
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
      audio.pause();
      audio.currentTime = 0;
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
      preferredProvider: ServerTtsProviderMode = 'auto'
    ): Promise<{
      url: string;
      isObjectUrl: boolean;
      fromCache: boolean;
      translated: boolean;
      providerUsed: string;
    }> => {
      const mode = useExpressive ? 'exp' : 'lite';
      const sceneKey = getSceneCacheKey(block, useExpressive, targetLang, story);
      const altSceneKey = getSceneCacheKey(block, !useExpressive, targetLang, story);

      // 1. Offline local cache first (checks both exp & lite so already-listened Gemini 3.8 clips NEVER spend another credit)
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
          providerUsed: 'offline-cache',
        };
      }

      // 2. Concurrent synthesis dedup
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
            providerUsed: 'offline-cache',
          };
        }
      }

      // 3. Multi-provider Free Multi-Language TTS + Translation cascade
      const parts: Array<{
        speakerTag: string;
        voiceName: string;
        gender: 'male' | 'female';
        style: string;
        text: string;
      }> = [];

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

      let wasTranslated = false;
      let resolvedProviderUsed = 'gemini-3.8-flash-tts';
      let wasFromServerCache = false;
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
        });
        wasTranslated = translated;
        resolvedProviderUsed = providerUsed;
        wasFromServerCache = fromServerCache;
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
        onStorageMutated?.();
        return sceneKey;
      })();

      inflightRef.current.set(sceneKey, synthPromise);
      try {
        await synthPromise;
      } finally {
        inflightRef.current.delete(sceneKey);
      }

      const saved = await resolveCachedSceneAudio(sceneKey);
      if (!saved) {
        throw new Error('অডিও ফাইলটি ডিভাইসে সংরক্ষণ বা পড়া যায়নি।');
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

      setIsPlaying(false);
      setIsLoading(false);
      void clearLockScreenNotification();
    },
    []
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
      setError(null);
      setQuotaError(null);
      setFallbackNotice(null);
      setActiveProviderUsed(null);
      setStoryId(targetStory.id);
      setTrackIndex(targetTrackIdx);
      setActiveBlockIndex(targetBlockIdx);
      setCurrentTime(0);
      setDuration(0);
      setIsLoading(true);
      setIsPlaying(true);

      ambienceEngine.resetCueTrigger();
      ambienceEngine.setScene(track.ambience, {
        storyId: targetStory.id,
        storyTitle: targetStory.title,
        cue: block.cues[0],
      });
      ambienceEngine.setPlaybackActive(true);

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

      // Check local offline cache first across both Drama & Lite modes so already-saved clips never call the API
      const sceneKey = getSceneCacheKey(
        block,
        useExpressive,
        audioLanguage,
        targetStory
      );
      const altSceneKey = getSceneCacheKey(
        block,
        !useExpressive,
        audioLanguage,
        targetStory
      );
      const preCached = await resolveAnyModeCachedSceneAudio(
        sceneKey,
        altSceneKey
      );
      if (sessionTokenRef.current !== token) {
        if (preCached?.isObjectUrl) URL.revokeObjectURL(preCached.url);
        return;
      }
      if (preCached?.isObjectUrl) {
        // Release temporary check URL; synthesizeAndCacheBlock will resolve cleanly
        URL.revokeObjectURL(preCached.url);
      }

      // Refresh free server status & check whether server multi-provider endpoint is reachable
      const status = await fetchServerFreeApiStatus();
      setFreeApisStatus(status);
      setServerGeminiAvailable(status.serverGeminiAvailable);
      setServerCartesiaAvailable(status.serverCartesiaAvailable);
      const serverReachable = await checkServerReachable();

      if (!preCached && !serverReachable) {
        if (
          voiceSourcePreference === 'auto' ||
          voiceSourcePreference === 'google_free'
        ) {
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
            'ফ্রি ডিভাইস ভয়েসে চলছে (সার্ভার সংযোগ পাওয়া যায়নি)।'
          );
          return;
        }
        setIsLoading(false);
        setIsPlaying(false);
        setError(
          'সার্ভারের সাথে সংযোগ পাওয়া যাচ্ছে না। অফলাইন ক্যাশ বা ফ্রি ডিভাইস ভয়েস ব্যবহার করুন।'
        );
        return;
      }

      const preferredProvider: ServerTtsProviderMode =
        voiceSourcePreference === 'google_free'
          ? 'google_free'
          : voiceSourcePreference === 'cartesia'
            ? 'cartesia'
            : voiceSourcePreference === 'gemini'
              ? 'gemini'
              : 'auto';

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
        const isCartesia =
          providerUsed === 'cartesia-sonic' ||
          providerUsed.toLowerCase().startsWith('cartesia');
        setActivePlaybackEngine(
          fromCache
            ? 'cache'
            : isGoogleFree
              ? 'google_free'
              : isCartesia
                ? 'cartesia'
                : 'gemini'
        );
        setActiveProviderUsed(
          fromCache
            ? 'স্টোরে সংরক্ষিত (০ ক্রেডিট)'
            : isGoogleFree
              ? 'Google Free TTS'
              : isCartesia
                ? 'Cartesia Sonic TTS'
                : providerUsed
        );

        if (!fromCache && translated) {
          const langLabel = getAudioLanguageOption(audioLanguage).nativeLabel;
          const engineTag = isGoogleFree
            ? 'Google Free MP3 TTS'
            : isCartesia
              ? 'Cartesia Sonic TTS'
              : 'Gemini TTS';
          setFallbackNotice(
            `মাল্টি-ল্যাঙ্গুয়েজ ডাবিং (${langLabel}) তৈরি ও সংরক্ষণ হয়েছে · ${engineTag}`
          );
        } else if (!fromCache && isCartesia && voiceSourcePreference === 'auto') {
          setFallbackNotice(
            'Cartesia Sonic TTS দিয়ে অডিও তৈরি ও স্থায়ীভাবে সংরক্ষণ হয়েছে।'
          );
        } else if (!fromCache && isGoogleFree && voiceSourcePreference === 'auto') {
          setFallbackNotice(
            'ফ্রি Google Multi-Language MP3 TTS দিয়ে অডিও তৈরি ও সংরক্ষণ হয়েছে।'
          );
        }

        if (!audioRef.current) {
          audioRef.current = new Audio();
        }
        const audio = audioRef.current;
        audio.src = url;
        audio.playbackRate = rate;

        audio.onloadedmetadata = () => {
          if (sessionTokenRef.current === token && Number.isFinite(audio.duration)) {
            setDuration(audio.duration);
          }
        };

        audio.ontimeupdate = () => {
          if (sessionTokenRef.current === token) {
            setCurrentTime(audio.currentTime);
            if (Number.isFinite(audio.duration) && audio.duration > 0) {
              setDuration(audio.duration);
            }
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
          setError('অডিও ফাইলটি চালানো যায়নি।');
          void clearLockScreenNotification();
        };

        await audio.play();
        if (sessionTokenRef.current === token) {
          setIsLoading(false);
          void updateLockScreenNotification({
            title: track.title,
            subtitle: `${targetStory.title} · অংশ ${targetBlockIdx + 1}/${blocks.length}`,
            isPlaying: true,
          });
        }
      } catch (err) {
        if (sessionTokenRef.current !== token) return;

        // Automatic non-blocking Device TTS fallback on server unavailable, offline uncached, or quota limit in 'auto' mode
        if (
          voiceSourcePreference === 'auto' &&
          (err instanceof OfflineError ||
            err instanceof ServerUnavailableError ||
            err instanceof GeminiQuotaError)
        ) {
          const reasonMsg =
            err instanceof OfflineError
              ? 'ইন্টারনেট সংযোগ না থাকায় ফ্রি ডিভাইস ভয়েসে চলছে।'
              : err instanceof ServerUnavailableError
                ? 'সার্ভার সংযোগ না থাকায় ফ্রি ডিভাইস ভয়েসে চলছে।'
                : err instanceof GeminiQuotaError
                  ? 'ফ্রি টিয়ার সীমা পূর্ণ হওয়ায় ফ্রি ডিভাইস ভয়েসে চলছে।'
                  : 'ফ্রি ডিভাইস ভয়েসে চলছে।';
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
            reasonMsg
          );
          return;
        }

        setIsLoading(false);
        setIsPlaying(false);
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

        setError(
          err instanceof Error
            ? err.message
            : 'অডিও তৈরি করা সম্ভব হয়নি।'
        );
      }
    },
    [
      audioLanguage,
      getSceneCacheKey,
      scheduleNextAfterBlock,
      startDeviceTtsBlock,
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

      sessionTokenRef.current++;
      stopAudioElement();
      setActivePlaybackEngine(null);
      setStoryId(target.id);
      setTrackIndex(0);
      setActiveBlockIndex(0);
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
      setIsLoading(false);
      setError(null);
      setQuotaError(null);
      setFallbackNotice(null);
      void clearLockScreenNotification();

      if (target.tracks[0]) {
        ambienceEngine.resetCueTrigger();
        ambienceEngine.setScene(target.tracks[0].ambience, {
          storyId: target.id,
          storyTitle: target.title,
          cue: target.tracks[0].cues[0],
        });
      }
      if (autoStart) {
        void playBlockAt(target, 0, 0, expressive, playbackRate, autoAdvance);
      }
    },
    [autoAdvance, expressive, playBlockAt, playbackRate, stopAudioElement, stories]
  );

  const selectTrack = useCallback(
    (nextTrackIdx: number, autoStart = true) => {
      if (!activeStory) return;
      const clamped = Math.max(
        0,
        Math.min(activeStory.tracks.length - 1, nextTrackIdx)
      );
      if (!autoStart) {
        sessionTokenRef.current++;
        stopAudioElement();
        setActivePlaybackEngine(null);
        setTrackIndex(clamped);
        setActiveBlockIndex(0);
        setCurrentTime(0);
        setDuration(0);
        setIsPlaying(false);
        setIsLoading(false);
        setError(null);
        setQuotaError(null);
        setFallbackNotice(null);
        void clearLockScreenNotification();
        return;
      }
      void playBlockAt(
        activeStory,
        clamped,
        0,
        expressive,
        playbackRate,
        autoAdvance
      );
    },
    [
      activeStory,
      autoAdvance,
      expressive,
      playBlockAt,
      playbackRate,
      stopAudioElement,
    ]
  );

  const togglePlayPause = useCallback(() => {
    if (!activeStory || !activeTrack) return;

    if (activePlaybackEngine === 'device' && !isLoading) {
      if (isPlaying) {
        void deviceTtsSequencer.pause();
        setIsPlaying(false);
        ambienceEngine.setPlaybackActive(false);
        void updateLockScreenNotification({
          title: activeTrack.title,
          subtitle: `${activeStory.title} · বিরতি`,
          isPlaying: false,
        });
        return;
      }
      if (deviceTtsSequencer.getDuration() > 0) {
        void deviceTtsSequencer.resume();
        setIsPlaying(true);
        ambienceEngine.setPlaybackActive(true);
        void updateLockScreenNotification({
          title: activeTrack.title,
          subtitle: `${activeStory.title} · ডিভাইস ভয়েস`,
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
        ambienceEngine.setPlaybackActive(false);
        void updateLockScreenNotification({
          title: activeTrack.title,
          subtitle: `${activeStory.title} · বিরতি`,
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
        ambienceEngine.setPlaybackActive(true);
        void updateLockScreenNotification({
          title: activeTrack.title,
          subtitle: `${activeStory.title} · অংশ ${activeBlockIndex + 1}/${trackBlocks.length}`,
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
      void clearLockScreenNotification();
      return;
    }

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
    activePlaybackEngine,
    activeStory,
    activeTrack,
    autoAdvance,
    expressive,
    isLoading,
    isPlaying,
    playBlockAt,
    playbackRate,
    stopAudioElement,
    trackBlocks.length,
    trackIndex,
  ]);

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

  const toggleAmbience = useCallback(() => {
    if (!activeTrack) return;
    setAmbienceEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AMBIENCE_PREF_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage issues
      }
      ambienceEngine.setEnabled(next, activeTrack.ambience);
      return next;
    });
  }, [activeTrack]);

  useEffect(() => {
    return ambienceEngine.subscribe(setAtmosphereSnapshot);
  }, []);

  // Dynamically sync background music mood & SFX to the active scene cue as audio progresses
  useEffect(() => {
    if (!activeTrack) return;
    const block = trackBlocks[activeBlockIndex];
    if (!block || block.cues.length === 0) {
      ambienceEngine.setScene(activeTrack.ambience, {
        storyId: activeStory?.id,
        storyTitle: activeStory?.title,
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
      fallbackAmbience: activeTrack.ambience,
      storyId: activeStory?.id,
      storyTitle: activeStory?.title,
      cue: estimatedCue,
      isPlaying: isPlaying && ambienceEnabled,
    });
  }, [
    activeBlockIndex,
    activeStory?.id,
    activeStory?.title,
    activeTrack,
    ambienceEnabled,
    currentTime,
    duration,
    isPlaying,
    trackBlocks,
  ]);

  useEffect(() => {
    let cleanup: (() => void) | null = null;
    void bindMediaSessionHandlers({
      onPlay: () => {
        if (!isPlaying) togglePlayPause();
      },
      onPause: () => {
        if (isPlaying) togglePlayPause();
      },
      onNext: () => {
        if (activeBlockIndex + 1 < trackBlocks.length) {
          stepBlock(1);
        } else {
          stepTrack(1);
        }
      },
      onPrevious: () => {
        if (activeBlockIndex > 0) {
          stepBlock(-1);
        } else {
          stepTrack(-1);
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
    isPlaying,
    skipSeconds,
    stepBlock,
    stepTrack,
    togglePlayPause,
    trackBlocks.length,
  ]);

  useEffect(() => {
    return () => {
      sessionTokenRef.current++;
      stopAudioElement();
      ambienceEngine.stop();
      void clearLockScreenNotification();
    };
  }, [stopAudioElement]);

  return {
    activeStory,
    activeTrack,
    trackIndex,
    trackBlocks,
    activeBlock,
    activeBlockIndex,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    error,
    quotaError,
    fallbackNotice,
    activePlaybackEngine,
    activeProviderUsed,
    voiceSourcePreference,
    audioLanguage,
    serverGeminiAvailable,
    serverCartesiaAvailable,
    freeApisStatus,
    playbackRate,
    expressive,
    ambienceEnabled,
    atmosphereSnapshot,
    autoAdvance,
    setVoiceSourcePreference,
    setAudioLanguage,
    setExpressive,
    setAutoAdvance,
    updatePlaybackRate,
    toggleAmbience,
    selectStory,
    selectTrack,
    togglePlayPause,
    playActiveBlockWithDeviceTts,
    stepTrack,
    stepBlock,
    seekTo,
    skipSeconds,
    dismissFallbackNotice: () => setFallbackNotice(null),
    clearError: () => {
      pendingResumeRef.current = null;
      setError(null);
      setQuotaError(null);
    },
  };
}
