import { App as CapApp } from '@capacitor/app';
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
  isNonStoryMetaOrInstructionLine,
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
  resolveOfflineAudioForBlock,
  saveSceneAudioToStorage,
  shouldForceRegenerateBlock,
} from '../services/audioStorage';
import { deviceTtsSequencer } from '../services/deviceTtsPlayer';
import { enqueueAutoUploadClipToDrive } from '../services/googleDriveAudioSync';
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
  bindNativeAudioEvents,
  clearBuildProgressNotification,
  clearLockScreenNotification,
  isNativeMediaAvailable,
  nativeCheckWifiConnected,
  nativeGetPosition,
  type NativeNextTrackOptions,
  nativePauseTrack,
  nativePlayTrack,
  nativeResumeTrack,
  nativeSeekTo,
  nativeSetNextQueue,
  nativeSetPlaybackRate,
  nativeSetVolume,
  requestNativeNotificationPermission,
  showBuildProgressNotification,
  syncAndroidWidgetState,
  updateLockScreenNotification,
} from '../services/mediaSessionBridge';
import {
  ambienceEngine,
  type AtmosphereSnapshot,
} from '../utils/ambienceEngine';
import {
  loadLastStoryId,
  loadPlaybackHistory,
  loadPlaybackHistoryAsync,
  type PlaybackHistoryMap,
  removeStoryPlaybackPosition,
  resetStoryPlaybackPosition,
  saveLastStoryId,
  savePlaybackPosition,
} from '../utils/playbackHistory';
import { scheduleIncrementalAutoBackup } from '../services/autoBackupService';
import {
  buildBlockIdFromTrackAndIndex,
  setBlockDuration,
} from '../services/durationCache';
import {
  ensureStoryVoiceLocks,
  getEngineVoiceMapForSpeaker,
} from '../services/voiceLockService';
import {
  computeCueSilenceMs,
  computeGeminiChunkHash,
  computeLineAudioHash,
  markGeminiChunkHashCached,
  markLineHashesCached,
} from '../services/creditSaver';
import {
  loadAudioPolishPrefs,
  recordListeningSeconds,
  subscribeUserLibrary,
} from '../services/userLibraryService';

const VOICE_SOURCE_PREF_KEY = 'madam_voice_source_pref_v1';
const AUDIO_LANG_PREF_KEY = 'madam_audio_lang_pref_v1';
const AMBIENCE_PREF_KEY = 'madam_ambience_enabled_v1';
const AMBIENCE_VOLUME_PREF_KEY = 'golper_boi_sfx_volume_v2';
const AUDIO_VOLUME_PREF_KEY = 'golper_boi_audio_volume_v1';
const AUTO_BUILD_QUEUE_KEY = 'golper_boi_auto_build_queue_v1';
const AUTO_BUILD_CONCURRENCY_KEY = 'golper_boi_auto_build_concurrency_v1';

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
  | 'google_free'
  | 'device';
export type ActivePlaybackEngine =
  | 'cache'
  | 'gemini'
  | 'gemini_25_flash'
  | 'gemini_25_pro'
  | 'cartesia'
  | 'google_free'
  | 'device'
  | null;

function inferVoiceSourcePreferenceFromModel(
  modelUsed?: string
): VoiceSourcePreference | null {
  const m = String(modelUsed ?? '').trim().toLowerCase();
  if (!m) return null;
  if (m.includes('cartesia') || m.startsWith('sonic')) return 'cartesia';
  if (m.includes('gemini-2.5-pro') || m.includes('gemini_25_pro')) {
    return 'gemini_25_pro';
  }
  if (m.includes('gemini-2.5-flash') || m.includes('gemini_25_flash')) {
    return 'gemini_25_flash';
  }
  if (m.startsWith('gemini')) return 'gemini';
  return null;
}

function getVoiceEngineShortLabel(pref: VoiceSourcePreference): string {
  switch (pref) {
    case 'cartesia':
      return 'Cartesia Sonic';
    case 'gemini_25_pro':
      return 'Gemini 2.5 Pro';
    case 'gemini_25_flash':
      return 'Gemini 2.5 Flash';
    case 'gemini':
      return 'Gemini TTS';
    case 'google_free':
      return 'Google Free';
    case 'device':
      return 'ডিভাইস TTS';
    default:
      return 'Auto';
  }
}

function loadVoiceSourcePref(): VoiceSourcePreference {
  try {
    const raw = localStorage.getItem(VOICE_SOURCE_PREF_KEY);
    if (
      raw === 'gemini' ||
      raw === 'gemini_25_flash' ||
      raw === 'gemini_25_pro' ||
      raw === 'cartesia' ||
      raw === 'google_free' ||
      raw === 'device' ||
      raw === 'auto'
    ) {
      return raw;
    }
    if (raw === 'edge') {
      localStorage.setItem(VOICE_SOURCE_PREF_KEY, 'auto');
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
  modelNamespaceSuffix?: 'g25f' | 'g25p'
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
  মেসেজ: 'Message',
  স্ট্যাটাস: 'Status',
  দাদাভাই: 'Grandfather',
  রহিমা: 'Rahima',
  'ছোট ভাই': 'YoungerBrother',
  তাসনি: 'Tasni',
  'আপু (কাজিন)': 'CousinSister',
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
  সোলায়মান: 'Solaiman',
  সোলায়মান: 'Solaiman',
  লোকটা: 'Traveler',
  'হাবিব মিয়া': 'HabibMia',
  'হাবিব মিয়া': 'HabibMia',
  জামাই: 'Jamai',
  শ্বশুর: 'FatherInLaw',
  বস: 'Boss',
  'মেয়ে ১': 'Girl1',
  'মেয়ে ১': 'Girl1',
  'মেয়ে ২': 'Girl2',
  'মেয়ে ২': 'Girl2',
  'মেয়ে ৩': 'Girl3',
  'মেয়ে ৩': 'Girl3',
  হেলপার: 'Helper',
  গার্লফ্রেন্ড: 'Girlfriend',
  সাহেব: 'Saheb',
  'এয়ার হোস্টেস': 'AirHostess',
  'এয়ার হোস্টেস': 'AirHostess',
  লোক: 'Man',
  আব্বু: 'Abbu',
  আব্বা: 'Abba',
  অতিথি: 'Guest',
  চাচা: 'Uncle',
  ভদ্রলোক: 'Gentleman',
  সাংবাদিক: 'Journalist',
  'পিচ্চি মেয়ে': 'LittleGirl',
  'পিচ্চি মেয়ে': 'LittleGirl',
  'মেয়ের বাবা': 'GirlsFather',
  'মেয়ের বাবা': 'GirlsFather',
  প্রেমিকা: 'Lover',
  নাবিলা: 'Nabila',
  'নাবিলার মা': 'NabilasMom',
  নাসির: 'Nasir',
  বুয়া: 'Maid',
  বুয়া: 'Maid',
  কুলসুম: 'Kulsum',
  হিমু: 'Himu',
  ওসি: 'OC',
  ছিনতাইকারী: 'Mugger',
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

const DEFAULT_MAX_BLOCK_CHARS = 1500;
const MAX_BLOCK_CUES = 120;

export function buildTrackSceneBlocks(
  track: StoryTrack | undefined,
  defaultVoice: PrebuiltVoiceName,
  storyDirections?: ScriptCharacterDirection[],
  maxBlockCharsOverride?: number,
  mergeEnabledOverride?: boolean,
  storyId?: string
): SceneBlock[] {
  if (!track || track.cues.length === 0) return [];
  const savedPrefs = (() => {
    try {
      return loadAudioPolishPrefs();
    } catch {
      return null;
    }
  })();
  const mergeEnabled =
    typeof mergeEnabledOverride === 'boolean'
      ? mergeEnabledOverride
      : (savedPrefs?.geminiMergeEnabled ?? true);
  const rawMax =
    typeof maxBlockCharsOverride === 'number' && Number.isFinite(maxBlockCharsOverride)
      ? maxBlockCharsOverride
      : (savedPrefs?.geminiChunkMaxChars ?? DEFAULT_MAX_BLOCK_CHARS);
  const maxBlockChars = Math.min(6000, Math.max(500, Math.round(rawMax)));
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

  const resolveCueGeminiVoice = (speaker: string): PrebuiltVoiceName => {
    const resolved = resolveVoiceForSpeaker(
      speaker,
      defaultVoice,
      undefined,
      storyDirections,
      storyId
    );
    if (storyId) {
      return getEngineVoiceMapForSpeaker(
        storyId,
        speaker,
        resolved.gender,
        resolved.prebuiltVoice,
        storyDirections
      ).geminiVoice;
    }
    return resolved.prebuiltVoice;
  };

  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i];
    const voice = resolveCueGeminiVoice(cue.speaker);
    const cueLen = cue.text.length;

    if (!mergeEnabled) {
      // Merge mode OFF: preserve exact line-by-line behavior (1 cue per block)
      currentCues.push(cue);
      currentSpeakers.set(cue.speaker, voice);
      currentChars += cueLen;
      flush(i);
      blockStartIndex = i + 1;
      continue;
    }

    const alreadyHasSpeaker = currentSpeakers.has(cue.speaker);
    const voiceUsedByAnotherSpeaker = Array.from(currentSpeakers.entries()).some(
      ([sp, v]) => sp !== cue.speaker && v === voice
    );
    const wouldExceedSpeakers = !alreadyHasSpeaker && currentSpeakers.size >= 2;
    const wouldExceedLimits =
      currentCues.length > 0 &&
      (currentCues.length >= MAX_BLOCK_CUES ||
        currentChars + cueLen > maxBlockChars);
    const isHighIntensityStart =
      currentCues.length > 0 && cue.intensity === 'high';

    if (
      currentCues.length > 0 &&
      (wouldExceedSpeakers ||
        voiceUsedByAnotherSpeaker ||
        wouldExceedLimits ||
        isHighIntensityStart)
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
  if (mergeEnabled && blocks.length >= 2) {
    const last = blocks[blocks.length - 1];
    const prev = blocks[blocks.length - 2];
    if (
      last &&
      prev &&
      last.cues.length === 1 &&
      last.totalChars < 15 &&
      last.cues[0].intensity !== 'high' &&
      prev.cues.length > 1 &&
      prev.cues[prev.cues.length - 1].intensity !== 'high'
    ) {
      const movedCue = prev.cues[prev.cues.length - 1];
      if (movedCue.speaker !== last.cues[0].speaker) {
        const movedVoice = resolveCueGeminiVoice(movedCue.speaker);
        const lastVoice = resolveCueGeminiVoice(last.cues[0].speaker);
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
      story.characterDirections,
      story.id
    );
    const locked = getEngineVoiceMapForSpeaker(
      story.id,
      cue.speaker,
      profile.gender,
      profile.prebuiltVoice,
      story.characterDirections
    );
    const speakerTag = toSafeSpeakerTag(cue.speaker);
    const { cleanText, direction: inlineDir } = extractInlineActingDirection(
      cue.text
    );
    if (!cleanText || isNonStoryMetaOrInstructionLine(cleanText)) continue;
    const deliveryParts = [
      cue.delivery,
      cue.emotion && (!cue.delivery || !cue.delivery.includes(cue.emotion))
        ? cue.emotion
        : '',
      inlineDir,
    ]
      .filter(Boolean)
      .join(', ');
    const style = deliveryParts
      ? `${profile.styleDirective}. Delivery: ${deliveryParts}`
      : profile.styleDirective;
    const prev = parts[parts.length - 1];
    const prevTagsKey = (prev?.inlineTags ?? []).join(',');
    const curTagsKey = (cue.inlineTags ?? []).join(',');
    if (
      prev &&
      prev.speakerTag === speakerTag &&
      prev.voiceName === locked.geminiVoice &&
      prev.style === style &&
      (prev.emotion ?? '') === (cue.emotion ?? '') &&
      (prev.intensity ?? '') === (cue.intensity ?? '') &&
      (prev.pace ?? '') === (cue.pace ?? '') &&
      prevTagsKey === curTagsKey
    ) {
      prev.text = `${prev.text} ${cleanText}`;
    } else {
      parts.push({
        speakerTag,
        voiceName: locked.geminiVoice,
        gender: locked.gender,
        style,
        text: cleanText,
        ...(cue.emotion ? { emotion: cue.emotion } : {}),
        ...(cue.intensity ? { intensity: cue.intensity } : {}),
        ...(cue.pace ? { pace: cue.pace } : {}),
        ...(cue.inlineTags && cue.inlineTags.length > 0
          ? { inlineTags: cue.inlineTags }
          : {}),
        engineVoices: locked.engineVoices,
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
      story.characterDirections,
      undefined,
      undefined,
      story.id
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

export interface AutoBuildJobProgress {
  storyId: string;
  storyTitle: string;
  completedBlocks: number;
  totalBlocks: number;
  currentTrackTitle: string | null;
  currentProvider: string | null;
  failedSegments: FailedSegmentInfo[];
  statusMessage: string | null;
  errorMessage: string | null;
  pausedForRetry?: boolean;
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
  concurrencyLimit: 1 | 2 | 3;
  activeJobs: AutoBuildJobProgress[];
  queuedStoryIds: string[];
  errorJobs: AutoBuildJobProgress[];
  waitingForWifi?: boolean;
}

function clampAutoBuildConcurrency(value: number): 1 | 2 | 3 {
  if (value <= 1) return 1;
  if (value >= 3) return 3;
  return 2;
}

function loadAutoBuildConcurrency(): 1 | 2 | 3 {
  return 3;
}

function persistAutoBuildConcurrency(limit: 1 | 2 | 3): void {
  try {
    localStorage.setItem(AUTO_BUILD_CONCURRENCY_KEY, String(limit));
  } catch {
    // Ignore storage issues
  }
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
  concurrencyLimit: loadAutoBuildConcurrency(),
  activeJobs: [],
  queuedStoryIds: [],
  errorJobs: [],
  waitingForWifi: false,
};

export function useAudioDramaPlayer(
  stories: AudioStory[],
  onStorageMutated?: () => void,
  storiesReady = true
) {
  // Synchronously seed initial story/episode/block/time from localStorage so frame 1 renders
  // the exact last listened screen without waiting for SQLite or Capacitor Preferences.
  const initialSavedRef = useRef<{
    storyId: string;
    trackIndex: number;
    blockIndex: number;
    currentTime: number;
    duration: number;
    history: PlaybackHistoryMap;
  } | null>(null);
  if (!initialSavedRef.current) {
    const hist = loadPlaybackHistory();
    const lastId = loadLastStoryId();
    let chosenId =
      lastId && stories.some((s) => s.id === lastId) ? lastId : lastId || '';
    if (!chosenId) {
      const recent = Object.values(hist).sort(
        (a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)
      )[0];
      chosenId = recent?.storyId || stories[0]?.id || '';
    }
    const saved = chosenId ? hist[chosenId] : undefined;
    const savedStory = chosenId
      ? stories.find((s) => s.id === chosenId)
      : undefined;
    const rawTrackIdx =
      saved && !saved.completed ? Math.max(0, saved.trackIndex || 0) : 0;
    const clampedTrackIdx = savedStory
      ? Math.max(0, Math.min(savedStory.tracks.length - 1, rawTrackIdx))
      : rawTrackIdx;
    const savedBlockIdx =
      saved && !saved.completed ? Math.max(0, saved.blockIndex || 0) : 0;
    const savedTime =
      saved && !saved.completed && saved.currentTime > 0
        ? saved.currentTime
        : 0;
    const savedDur =
      saved && !saved.completed && saved.duration > 0 ? saved.duration : 0;
    initialSavedRef.current = {
      storyId: chosenId,
      trackIndex: clampedTrackIdx,
      blockIndex: savedBlockIdx,
      currentTime: savedTime,
      duration: savedDur,
      history: hist,
    };
  }
  const initSeed = initialSavedRef.current;

  // Viewing state ("দেখছি যে গল্প") — seeded synchronously from last saved session
  const [storyId, setStoryId] = useState<string>(initSeed.storyId);
  const [trackIndex, setTrackIndex] = useState<number>(initSeed.trackIndex);
  const [activeBlockIndex, setActiveBlockIndex] = useState<number>(
    initSeed.blockIndex
  );

  // Playing state ("বাজছে যে গল্প") — kept separate so browsing other stories doesn't stop playback
  const [playingStoryId, setPlayingStoryId] = useState<string>('');
  const [playingTrackIndex, setPlayingTrackIndex] = useState<number>(0);
  const [playingBlockIndex, setPlayingBlockIndex] = useState<number>(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [currentTime, setCurrentTime] = useState<number>(initSeed.currentTime);
  const [duration, setDuration] = useState<number>(initSeed.duration);
  const [audioVolume, setAudioVolumeState] = useState<number>(() =>
    loadAudioVolumePref()
  );
  const [sleepTimerMode, setSleepTimerMode] = useState<SleepTimerMode>('off');
  const [sleepTimerRemainingSec, setSleepTimerRemainingSec] = useState<
    number | null
  >(null);
  const [playbackHistory, setPlaybackHistory] = useState<PlaybackHistoryMap>(
    initSeed.history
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
  const voiceSourcePrefRef = useRef<VoiceSourcePreference>(
    voiceSourcePreference
  );
  const [polishPrefsVersion, setPolishPrefsVersion] = useState(0);
  useEffect(() => subscribeUserLibrary(() => setPolishPrefsVersion((v) => v + 1)), []);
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
  const lastSavedPosAtRef = useRef<number>(0);
  const sleepTimerModeRef = useRef<SleepTimerMode>('off');
  const historyHydratedRef = useRef(false);
  const usingNativePlayerRef = useRef(false);
  const currentTimeRef = useRef(0);
  const durationRef = useRef(0);
  const isPlayingRef = useRef(false);
  const playbackHistoryRef = useRef<PlaybackHistoryMap>(playbackHistory);
  const activeBlockIndexRef = useRef(activeBlockIndex);
  const playingBlockIndexRef = useRef(playingBlockIndex);
  const playingTrackIndexRef = useRef(playingTrackIndex);
  const expressiveRef = useRef(expressive);
  const playbackRateRef = useRef(playbackRate);
  const autoAdvanceRef = useRef(autoAdvance);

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
  const autoBuildActiveStoryIdsRef = useRef<Set<string>>(new Set());
  const autoBuildPausedStoryIdsRef = useRef<Set<string>>(new Set());
  const autoBuildCancelledStoryIdsRef = useRef<Set<string>>(new Set());
  const autoBuildGlobalCancelRef = useRef(false);
  const autoBuildJobsRef = useRef<Map<string, AutoBuildJobProgress>>(new Map());
  const autoBuildErrorJobsRef = useRef<Map<string, AutoBuildJobProgress>>(
    new Map()
  );
  const autoBuildConcurrencyRef = useRef<1 | 2 | 3>(loadAutoBuildConcurrency());
  const autoBuildNoticeRef = useRef<string | null>(null);
  const autoBuildStoryMapRef = useRef<Map<string, AudioStory>>(new Map());
  const autoBuildBootedRef = useRef(false);
  const autoBuildResumeTimersRef = useRef<Map<string, number>>(new Map());
  const autoBuild429RetryCountRef = useRef<Map<string, number>>(new Map());
  const autoBuildServerCheckPromiseRef = useRef<Promise<boolean> | null>(null);
  const autoBuildServerCheckedAtRef = useRef(0);
  const autoBuildServerReachableRef = useRef(true);
  const lastListenTickAtRef = useRef<number>(0);
  const allowMobileDataForBuildRef = useRef(false);
  const waitingForWifiRef = useRef(false);
  const checkingWifiRef = useRef(false);
  const lastBuildNotifKeyRef = useRef<string>('');

  useEffect(() => {
    storiesRef.current = stories;
  }, [stories]);

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    playbackHistoryRef.current = playbackHistory;
  }, [playbackHistory]);

  useEffect(() => {
    activeBlockIndexRef.current = activeBlockIndex;
  }, [activeBlockIndex]);

  useEffect(() => {
    playingBlockIndexRef.current = playingBlockIndex;
  }, [playingBlockIndex]);

  useEffect(() => {
    playingTrackIndexRef.current = playingTrackIndex;
  }, [playingTrackIndex]);

  useEffect(() => {
    expressiveRef.current = expressive;
  }, [expressive]);

  useEffect(() => {
    playbackRateRef.current = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    autoAdvanceRef.current = autoAdvance;
  }, [autoAdvance]);

  // Hydrate last listened story & per-story playback positions from Capacitor Preferences
  // ONLY after the story library has finished loading so we never overwrite saved data with stories[0].
  useEffect(() => {
    if (!storiesReady || stories.length === 0 || historyHydratedRef.current) {
      return;
    }
    let active = true;
    void Promise.all([
      loadPlaybackHistoryAsync(),
      isNativeMediaAvailable() ? nativeGetPosition() : Promise.resolve(null),
    ]).then(([{ history, lastStoryId }, liveSnap]) => {
      if (!active || historyHydratedRef.current) return;
      historyHydratedRef.current = true;
      playbackHistoryRef.current = history;
      setPlaybackHistory(history);

      // If Android MediaPlaybackService is still holding a live track after WebView reload,
      // adopt it immediately so playback & timer stay intact without resetting to episode 1.
      if (liveSnap && liveSnap.hasNativeTrack && liveSnap.storyId) {
        const liveStory = stories.find((s) => s.id === liveSnap.storyId);
        if (liveStory) {
          const tIdx = Math.max(
            0,
            Math.min(liveStory.tracks.length - 1, liveSnap.trackIndex)
          );
          const liveTrack = liveStory.tracks[tIdx];
          const liveBlocks = buildTrackSceneBlocks(
            liveTrack,
            inferStoryDefaultVoice(liveStory),
            liveStory.characterDirections,
            undefined,
            undefined,
            liveStory.id
          );
          const bIdx = Math.max(
            0,
            Math.min(Math.max(0, liveBlocks.length - 1), liveSnap.blockIndex)
          );
          const posSec = Math.max(0, (liveSnap.positionMs || 0) / 1000);
          const durSec = Math.max(0, (liveSnap.durationMs || 0) / 1000);

          sessionTokenRef.current = liveSnap.token || sessionTokenRef.current + 1;
          usingNativePlayerRef.current = true;
          setStoryId(liveStory.id);
          setTrackIndex(tIdx);
          setActiveBlockIndex(bIdx);
          setPlayingStoryId(liveStory.id);
          setPlayingTrackIndex(tIdx);
          setPlayingBlockIndex(bIdx);
          playingTrackIndexRef.current = tIdx;
          playingBlockIndexRef.current = bIdx;
          setCurrentTime(posSec);
          currentTimeRef.current = posSec;
          if (durSec > 0) {
            setDuration(durSec);
            durationRef.current = durSec;
            setBlockDuration(
              buildBlockIdFromTrackAndIndex(liveTrack.id, bIdx),
              durSec
            );
          }
          setIsPlaying(liveSnap.isPlaying);
          setPlaybackState(liveSnap.isPlaying ? 'playing' : 'paused');
          saveLastStoryId(liveStory.id);
          return;
        }
      }

      let chosenStory = lastStoryId
        ? stories.find((s) => s.id === lastStoryId)
        : undefined;
      if (!chosenStory) {
        const recent = Object.values(history)
          .filter((entry) => stories.some((s) => s.id === entry.storyId))
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
        if (recent) {
          chosenStory = stories.find((s) => s.id === recent.storyId);
        }
      }
      if (!chosenStory) {
        chosenStory = stories[0];
      }
      if (!chosenStory) return;

      const saved = history[chosenStory.id];
      const nextTrackIdx =
        saved && !saved.completed
          ? Math.max(0, Math.min(chosenStory.tracks.length - 1, saved.trackIndex))
          : 0;
      const targetTrack = chosenStory.tracks[nextTrackIdx];
      const blocks = buildTrackSceneBlocks(
        targetTrack,
        inferStoryDefaultVoice(chosenStory),
        chosenStory.characterDirections,
        undefined,
        undefined,
        chosenStory.id
      );
      const nextBlockIdx =
        saved && !saved.completed
          ? Math.max(0, Math.min(Math.max(0, blocks.length - 1), saved.blockIndex))
          : 0;

      setStoryId(chosenStory.id);
      setTrackIndex(nextTrackIdx);
      setActiveBlockIndex(nextBlockIdx);
      if (saved && !saved.completed && saved.currentTime > 0) {
        setCurrentTime(saved.currentTime);
        currentTimeRef.current = saved.currentTime;
        if (saved.duration > 0) {
          setDuration(saved.duration);
          durationRef.current = saved.duration;
        }
      }
    });

    return () => {
      active = false;
    };
  }, [stories, storiesReady]);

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
      voiceSourcePrefRef.current = pref;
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
        activeStory?.characterDirections,
        undefined,
        undefined,
        activeStory?.id
      ),
    [
      activeStory?.characterDirections,
      activeStory?.id,
      activeTrack,
      effectiveDefaultVoice,
      polishPrefsVersion,
    ]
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
            playingStory.characterDirections,
            undefined,
            undefined,
            playingStory.id
          )
        : [],
    [playingStory, playingTrack, polishPrefsVersion]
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
  const playingStoryRef = useRef<AudioStory | null>(playingStory);
  const playingTrackRef = useRef<StoryTrack | null>(playingTrack);
  const activeStoryRef = useRef<AudioStory | undefined>(activeStory);
  const activeTrackRef = useRef<StoryTrack | undefined>(activeTrack);
  useEffect(() => {
    viewingStoryIdRef.current = storyId;
    viewingTrackIndexRef.current = trackIndex;
  }, [storyId, trackIndex]);
  useEffect(() => {
    playingStoryRef.current = playingStory;
    playingTrackRef.current = playingTrack;
  }, [playingStory, playingTrack]);
  useEffect(() => {
    activeStoryRef.current = activeStory;
    activeTrackRef.current = activeTrack;
  }, [activeStory, activeTrack]);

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
      updateLastStoryId?: boolean;
    }) => {
      if (!params.storyId) return;
      const now = Date.now();
      // Throttle periodic saves to every 5 seconds unless forced (pause, switch, minimize, close)
      if (!params.force && now - lastSavedPosAtRef.current < 5000) return;
      lastSavedPosAtRef.current = now;
      const updated = savePlaybackPosition(
        {
          storyId: params.storyId,
          trackId: params.trackId,
          trackIndex: params.trackIndex,
          blockIndex: params.blockIndex,
          currentTime: params.currentTime,
          duration: params.duration,
          completed: Boolean(params.completed),
          updatedAt: now,
        },
        { updateLastStoryId: params.updateLastStoryId }
      );
      playbackHistoryRef.current = updated;
      setPlaybackHistory(updated);
    },
    []
  );

  const saveActivePositionSnapshot = useCallback(() => {
    if (!historyHydratedRef.current) return;
    const pStory = playingStoryRef.current;
    const pTrack = playingTrackRef.current;
    if (pStory && pTrack) {
      const audioTime =
        !usingNativePlayerRef.current &&
        audioRef.current &&
        Number.isFinite(audioRef.current.currentTime)
          ? audioRef.current.currentTime
          : currentTimeRef.current;
      const audioDur =
        !usingNativePlayerRef.current &&
        audioRef.current &&
        Number.isFinite(audioRef.current.duration) &&
        audioRef.current.duration > 0
          ? audioRef.current.duration
          : durationRef.current || pTrack.estimatedSeconds;
      persistPosition({
        storyId: pStory.id,
        trackId: pTrack.id,
        trackIndex: playingTrackIndexRef.current,
        blockIndex: playingBlockIndexRef.current,
        currentTime: audioTime,
        duration: audioDur,
        completed: false,
        force: true,
      });
      return;
    }

    const vStory = activeStoryRef.current;
    const vTrack = activeTrackRef.current;
    if (vStory && vTrack && currentTimeRef.current > 0) {
      persistPosition({
        storyId: vStory.id,
        trackId: vTrack.id,
        trackIndex: viewingTrackIndexRef.current,
        blockIndex: activeBlockIndexRef.current,
        currentTime: currentTimeRef.current,
        duration: durationRef.current || vTrack.estimatedSeconds,
        completed: false,
        force: true,
      });
    }
  }, [persistPosition]);

  useEffect(() => {
    sleepTimerModeRef.current = sleepTimerMode;
  }, [sleepTimerMode]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        lastListenTickAtRef.current = 0;
        saveActivePositionSnapshot();
      }
    };
    const onPageHide = () => {
      lastListenTickAtRef.current = 0;
      saveActivePositionSnapshot();
    };
    const onBeforeUnload = () => {
      saveActivePositionSnapshot();
      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
    };

    let removeAppState: (() => Promise<void>) | null = null;
    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        saveActivePositionSnapshot();
      }
    })
      .then((handle) => {
        removeAppState = () => handle.remove();
      })
      .catch(() => undefined);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      void removeAppState?.();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [saveActivePositionSnapshot]);

  const stopAudioElement = useCallback(
    (keepNativeForeground = false) => {
      clearScheduledPause();
      pendingResumeRef.current = null;
      void deviceTtsSequencer.stop();
      if (usingNativePlayerRef.current) {
        usingNativePlayerRef.current = false;
        void nativePauseTrack(keepNativeForeground);
      }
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
    },
    [clearScheduledPause, revokeActiveObjectUrl]
  );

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
      nativeUri?: string;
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

      // 1. Offline local cache first (check exact key AND same story block across modes/engines)
      if (!mustForceRegen && !isOnlineOnlyProvider) {
        const localCached = await resolveOfflineAudioForBlock({
          primaryKey: sceneKey,
          alternateKey: altSceneKey,
          storyId: story.id,
          trackId: track.id,
          blockIndex: block.blockIndex,
          preferredLang: targetLang,
        });

        if (localCached) {
          return {
            url: localCached.url,
            nativeUri: localCached.nativeUri,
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
              nativeUri: resolved.nativeUri,
              isObjectUrl: resolved.isObjectUrl,
              fromCache: true,
              translated: false,
              providerUsed: resolved.record.modelUsed || 'offline-cache',
            };
          }
        }
      }

      // 3. Ensure locked per-character voices exist, then build synthesis parts
      ensureStoryVoiceLocks(story);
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

        // Save ONLY Gemini 3.8, Cartesia Sonic, and Gemini 2.5 voices offline; keep other engines online-only
        if (
          !isGeminiOrCartesiaModel(modelUsed) ||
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
          let duplicateSkipped = false;
          const savedRecord = await saveSceneAudioToStorage({
            sceneKey,
            storyId: story.id,
            trackId: track.id,
            blockIndex: block.blockIndex,
            mode,
            modelUsed,
            base64Wav,
            mimeType,
            overwrite: mustForceRegen,
            onDuplicateSkipped: () => {
              duplicateSkipped = true;
            },
          });
          clearBlockFreshRegenerate(block.id);
          // Cartesia (or Gemini merge OFF) uses line-level hash cache; Gemini merge ON uses chunk-level hash cache
          const mergeEnabled = loadAudioPolishPrefs().geminiMergeEnabled;
          if (preferredProvider === 'cartesia' || !mergeEnabled) {
            markLineHashesCached(
              block.cues
                .filter((c) => (c.text || '').trim().length > 0)
                .map((c) =>
                  computeLineAudioHash({
                    text: c.text,
                    style: c.delivery ?? '',
                    emotion: c.emotion,
                    intensity: c.intensity,
                    pace: c.pace,
                    inlineTags: c.inlineTags,
                    voiceName:
                      story.characterDirections?.find((ch) => ch.speaker === c.speaker)
                        ?.prebuiltVoice ?? story.defaultVoice,
                    engine: preferredProvider,
                    lang: targetLang,
                  })
                )
            );
          } else {
            markGeminiChunkHashCached(
              computeGeminiChunkHash({
                parts: block.cues
                  .filter((c) => (c.text || '').trim().length > 0)
                  .map((c) => ({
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
                engine: preferredProvider,
                lang: targetLang,
              })
            );
          }
          if (!duplicateSkipped) {
            onStorageMutated?.();
            scheduleIncrementalAutoBackup('audio_saved');
            enqueueAutoUploadClipToDrive(
              savedRecord,
              story,
              savedRecord.mimeType === 'audio/mpeg' ? '' : base64Wav,
              savedRecord.mimeType ?? mimeType
            );
          }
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
        nativeUri: saved.nativeUri,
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
      forceDeviceTts?: boolean,
      startTimeSec?: number
    ) => Promise<void>
  >(async () => undefined);

  const queueNextCachedBlockNatively = useCallback(
    async (
      targetStory: AudioStory,
      targetTrackIdx: number,
      targetBlockIdx: number,
      blocksLength: number,
      useExpressive: boolean,
      autoNext: boolean,
      expectedToken?: number
    ) => {
      if (!isNativeMediaAvailable()) return;
      const preferredProvider: ServerTtsProviderMode =
        voiceSourcePreference === 'cartesia'
          ? 'cartesia'
          : voiceSourcePreference === 'gemini'
            ? 'gemini'
            : voiceSourcePreference === 'gemini_25_flash'
              ? 'gemini_25_flash'
              : voiceSourcePreference === 'gemini_25_pro'
                ? 'gemini_25_pro'
                : 'auto';

      // Queue ALL consecutive cached blocks across the current and following episodes
      // so native Android MediaPlaybackService keeps advancing seamlessly even if WebView JS
      // is completely frozen while the screen is off.
      const queue: NativeNextTrackOptions[] = [];
      let curTrackIdx = targetTrackIdx;
      let curBlockIdx = targetBlockIdx + 1;
      let curBlocksLen = blocksLength;

      const blocksCache = new Map<number, SceneBlock[]>();
      const getBlocksForTrack = (tIdx: number): SceneBlock[] => {
        const existing = blocksCache.get(tIdx);
        if (existing) return existing;
        const tr = targetStory.tracks[tIdx];
        const built = tr
          ? buildTrackSceneBlocks(
              tr,
              inferStoryDefaultVoice(targetStory),
              targetStory.characterDirections,
              undefined,
              undefined,
              targetStory.id
            )
          : [];
        blocksCache.set(tIdx, built);
        return built;
      };

      while (curTrackIdx < targetStory.tracks.length) {
        if (
          typeof expectedToken === 'number' &&
          sessionTokenRef.current !== expectedToken
        ) {
          return;
        }
        if (curBlockIdx >= curBlocksLen) {
          if (sleepTimerModeRef.current === 'episode_end') break;
          if (!autoNext || curTrackIdx + 1 >= targetStory.tracks.length) break;
          curTrackIdx += 1;
          curBlockIdx = 0;
          curBlocksLen = getBlocksForTrack(curTrackIdx).length;
          if (curBlocksLen === 0) continue;
        }

        const nextTrack = targetStory.tracks[curTrackIdx];
        const nextBlocks = getBlocksForTrack(curTrackIdx);
        const nextBlock = nextBlocks[curBlockIdx];
        if (!nextTrack || !nextBlock) break;

        const nextKey = getSceneCacheKey(
          nextBlock,
          useExpressive,
          audioLanguage,
          targetStory,
          preferredProvider
        );
        const nextAltKey = getSceneCacheKey(
          nextBlock,
          !useExpressive,
          audioLanguage,
          targetStory,
          preferredProvider
        );
        const cached = await resolveOfflineAudioForBlock({
          primaryKey: nextKey,
          alternateKey: nextAltKey,
          storyId: targetStory.id,
          trackId: nextTrack.id,
          blockIndex: curBlockIdx,
          preferredLang: audioLanguage,
        }).catch(() => null);
        if (!cached?.nativeUri) {
          if (cached?.isObjectUrl) URL.revokeObjectURL(cached.url);
          break;
        }
        if (cached.isObjectUrl) URL.revokeObjectURL(cached.url);

        queue.push({
          uri: cached.nativeUri,
          title: nextTrack.title,
          subtitle: `${targetStory.title} · অংশ ${curBlockIdx + 1}/${nextBlocks.length}`,
          storyId: targetStory.id,
          trackId: nextTrack.id,
          trackIndex: curTrackIdx,
          blockIndex: curBlockIdx,
        });
        curBlockIdx += 1;
      }

      if (
        typeof expectedToken === 'number' &&
        sessionTokenRef.current !== expectedToken
      ) {
        return;
      }
      await nativeSetNextQueue(queue);
    },
    [audioLanguage, getSceneCacheKey, voiceSourcePreference]
  );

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
        if (isNativeMediaAvailable()) {
          if (sessionTokenRef.current !== token) return;
          void playBlockAtRef.current(
            targetStory,
            targetTrackIdx,
            targetBlockIdx + 1,
            useExpressive,
            rate,
            autoNext
          );
          return;
        }
        const pauseMode = loadAudioPolishPrefs().pauseLength;
        const activeTr = targetStory.tracks[targetTrackIdx];
        const blocksForPause = activeTr
          ? buildTrackSceneBlocks(
              activeTr,
              inferStoryDefaultVoice(targetStory),
              targetStory.characterDirections,
              undefined,
              undefined,
              targetStory.id
            )
          : [];
        const endedBlock = blocksForPause[targetBlockIdx];
        const lastCue = endedBlock?.cues[endedBlock.cues.length - 1];
        const silenceMs = lastCue
          ? computeCueSilenceMs(lastCue, pauseMode)
          : 400;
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
        }, silenceMs);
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
        if (isNativeMediaAvailable()) {
          if (sessionTokenRef.current !== token) return;
          void playBlockAtRef.current(
            targetStory,
            targetTrackIdx + 1,
            0,
            useExpressive,
            rate,
            autoNext
          );
          return;
        }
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

      // Story completed — reset saved position so next play starts cleanly from the beginning
      const firstTrackId = targetStory.tracks[0]?.id ?? '';
      const resetMap = resetStoryPlaybackPosition(targetStory.id, firstTrackId);
      playbackHistoryRef.current = resetMap;
      setPlaybackHistory(resetMap);
      if (viewingStoryIdRef.current === targetStory.id) {
        setTrackIndex(0);
        setActiveBlockIndex(0);
        setCurrentTime(0);
        currentTimeRef.current = 0;
      }
      setIsPlaying(false);
      setIsLoading(false);
      setPlaybackState('completed');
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
      forceDeviceTts = false,
      startTimeSec = 0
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
        targetStory.characterDirections,
        undefined,
        undefined,
        targetStory.id
      );
      const block = blocks[targetBlockIdx];
      if (!block) {
        setIsPlaying(false);
        setIsLoading(false);
        return;
      }

      const safeStartSec =
        Number.isFinite(startTimeSec) && startTimeSec > 0 ? startTimeSec : 0;

      if (isNativeMediaAvailable()) {
        void requestNativeNotificationPermission();
      }

      const token = ++sessionTokenRef.current;
      stopAudioElement(isNativeMediaAvailable());
      // Synchronously prime HTMLAudioElement inside the user tap gesture so
      // mobile Chrome / iOS Safari / Android WebView allow playback after async TTS fetch.
      if (!forceDeviceTts && !isNativeMediaAvailable()) {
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
      setCurrentTime(safeStartSec);
      currentTimeRef.current = safeStartSec;
      setDuration(0);
      durationRef.current = 0;
      setIsLoading(true);
      setIsPlaying(true);
      setPlaybackState('loading');

      persistPosition({
        storyId: targetStory.id,
        trackId: track.id,
        trackIndex: targetTrackIdx,
        blockIndex: targetBlockIdx,
        currentTime: safeStartSec,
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

      const preferredProvider: ServerTtsProviderMode =
        voiceSourcePreference === 'google_free'
          ? 'google_free'
          : voiceSourcePreference === 'cartesia'
            ? 'cartesia'
            : voiceSourcePreference === 'gemini'
              ? 'gemini'
              : voiceSourcePreference === 'gemini_25_flash'
                ? 'gemini_25_flash'
                : voiceSourcePreference === 'gemini_25_pro'
                  ? 'gemini_25_pro'
                  : 'auto';

      const cacheLookupProvider: ServerTtsProviderMode =
        preferredProvider === 'google_free' ? 'auto' : preferredProvider;

      // Always check offline local cache FIRST — regardless of which TTS engine
      // (including Google Free, Device TTS, Gemini 2.5, Cartesia, etc.) is currently selected.
      // If offline audio exists for this block, auto-select the TTS engine that created it and play immediately.
      const sceneKey = getSceneCacheKey(
        block,
        useExpressive,
        audioLanguage,
        targetStory,
        cacheLookupProvider
      );
      const altSceneKey = getSceneCacheKey(
        block,
        !useExpressive,
        audioLanguage,
        targetStory,
        cacheLookupProvider
      );
      const blockMustRegen = shouldForceRegenerateBlock(block.id);
      const preCached =
        forceDeviceTts || blockMustRegen
          ? null
          : await resolveOfflineAudioForBlock({
              primaryKey: sceneKey,
              alternateKey: altSceneKey,
              storyId: targetStory.id,
              trackId: track.id,
              blockIndex: targetBlockIdx,
              preferredLang: audioLanguage,
            }).catch(() => null);
      if (sessionTokenRef.current !== token) {
        if (preCached?.isObjectUrl) URL.revokeObjectURL(preCached.url);
        return;
      }

      // If no offline audio is saved for this block, honor Device TTS mode
      if (!preCached && (forceDeviceTts || voiceSourcePreference === 'device')) {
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

      // Play offline-cached audio immediately with zero server ping or extra loading delay
      let autoSwitchedEngineNotice: string | null = null;
      if (preCached) {
        const matchedPref = inferVoiceSourcePreferenceFromModel(
          preCached.record.modelUsed
        );
        if (
          matchedPref &&
          voiceSourcePreference !== 'auto' &&
          voiceSourcePreference !== matchedPref
        ) {
          setVoiceSourcePreference(matchedPref);
          autoSwitchedEngineNotice = `অফলাইন অডিও অনুযায়ী ${getVoiceEngineShortLabel(matchedPref)} অটো সিলেক্ট হয়েছে`;
        }
      } else {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          setIsLoading(false);
          setIsPlaying(false);
          setPlaybackState('offline');
          void clearLockScreenNotification();
          setError(
            'ইন্টারনেট সংযোগ নেই। এই পর্বের Gemini 3.8/Cartesia/Gemini 2.5 অডিও আগে থেকে সংরক্ষিত না থাকায় চালানো যাচ্ছে না।'
          );
          return;
        }
        if (isNativeMissingBackendUrl()) {
          setIsLoading(false);
          setIsPlaying(false);
          setPlaybackState('failed');
          void clearLockScreenNotification();
          setError(
            'এই Android APK-তে লাইভ সার্ভার URL (VITE_API_BASE_URL) যুক্ত করা হয়নি, তাই নতুন অনলাইন অডিও (Gemini 3.8 / Cartesia / Gemini 2.5) তৈরি করা যাচ্ছে না। আগে সেভ করা অডিও অফলাইনেই চলবে, অথবা সেটিংস থেকে ডিভাইস ভয়েস বেছে নিন কিংবা পাবলিশড সার্ভার URL দিয়ে APK নতুন করে বিল্ড করুন।'
          );
          return;
        }
        setPlaybackState('generating');
        const status = await fetchServerFreeApiStatus(true);
        setFreeApisStatus(status);
        setServerGeminiAvailable(status.serverGeminiAvailable);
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
              'সার্ভারে Gemini বা Cartesia কোনো ভয়েস ইঞ্জিন সচল পাওয়া যায়নি। আবার চেষ্টা করুন।'
            );
            return;
          }
        } else {
          const serverReachable = Boolean(
            status.serverGeminiAvailable ||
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
        const { url, nativeUri, isObjectUrl, fromCache, translated, providerUsed } =
          preCached
            ? {
                url: preCached.url,
                nativeUri: preCached.nativeUri,
                isObjectUrl: preCached.isObjectUrl,
                fromCache: true,
                translated: false,
                providerUsed: preCached.record.modelUsed || 'offline-cache',
              }
            : await synthesizeAndCacheBlock(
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
        if (autoSwitchedEngineNotice) {
          setFallbackNotice(autoSwitchedEngineNotice);
        }

        if (isObjectUrl) {
          activeObjectUrlRef.current = url;
        }

        const isGoogleFree = providerUsed === 'google-free-tts';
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
            : isCartesia
              ? 'Cartesia Sonic TTS'
              : 'Gemini TTS';
          setFallbackNotice(
            isGoogleFree
              ? `মাল্টি-ল্যাঙ্গুয়েজ ডাবিং (${langLabel}) অনলাইনে চলছে — ফোনে সেভ করা হয়নি · ${engineTag}`
              : `মাল্টি-ল্যাঙ্গুয়েজ ডাবিং (${langLabel}) তৈরি ও সংরক্ষণ হয়েছে · ${engineTag}`
          );
        } else if (!fromCache && isCartesia && voiceSourcePreference === 'auto') {
          setFallbackNotice(null);
        }

        // On native Android, run cached local audio directly inside foreground MediaPlaybackService
        // so playback and next-block auto-advance continue even when minimized or screen turns off.
        if (isNativeMediaAvailable() && nativeUri && !isGoogleFree) {
          const startedNative = await nativePlayTrack({
            uri: nativeUri,
            title: track.title,
            subtitle: `${targetStory.title} · অংশ ${targetBlockIdx + 1}/${blocks.length}`,
            storyId: targetStory.id,
            trackId: track.id,
            trackIndex: targetTrackIdx,
            blockIndex: targetBlockIdx,
            token,
            seekMs: Math.round(safeStartSec * 1000),
            rate,
            volume: audioVolume,
          });
          if (startedNative && sessionTokenRef.current === token) {
            usingNativePlayerRef.current = true;
            setIsLoading(false);
            setPlaybackState('playing');
            ambienceEngine.setPlaybackActive(true);
            void queueNextCachedBlockNatively(
              targetStory,
              targetTrackIdx,
              targetBlockIdx,
              blocks.length,
              useExpressive,
              autoNext,
              token
            );
            return;
          }
          usingNativePlayerRef.current = false;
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
        let pendingSeekApplied = safeStartSec <= 0;
        const applyPendingSeek = () => {
          if (pendingSeekApplied) return;
          if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
          pendingSeekApplied = true;
          const clamped = Math.max(
            0,
            Math.min(Math.max(0, audio.duration - 0.3), safeStartSec)
          );
          if (clamped > 0) {
            try {
              audio.currentTime = clamped;
              setCurrentTime(clamped);
              currentTimeRef.current = clamped;
            } catch {
              // Ignore seek errors before ready
            }
          }
        };
        try {
          audio.load();
        } catch {
          // Ignore load errors on WebViews that auto-load on src assignment
        }

        audio.onloadedmetadata = () => {
          if (sessionTokenRef.current === token && Number.isFinite(audio.duration)) {
            setDuration(audio.duration);
            durationRef.current = audio.duration;
            if (audio.duration > 0.1) {
              setBlockDuration(
                buildBlockIdFromTrackAndIndex(track.id, targetBlockIdx),
                audio.duration
              );
            }
            applyPendingSeek();
          }
        };

        audio.onwaiting = () => {
          if (sessionTokenRef.current === token) {
            setPlaybackState('buffering');
          }
        };

        audio.onplaying = () => {
          if (sessionTokenRef.current === token) {
            applyPendingSeek();
            setIsPlaying(true);
            setPlaybackState('playing');
            if (ambienceEngine.isEnabled()) {
              ambienceEngine.setPlaybackActive(true);
            }
          }
        };

        audio.onpause = () => {
          if (sessionTokenRef.current === token && !audio.ended) {
            ambienceEngine.setPlaybackActive(false);
            persistPosition({
              storyId: targetStory.id,
              trackId: track.id,
              trackIndex: targetTrackIdx,
              blockIndex: targetBlockIdx,
              currentTime: audio.currentTime,
              duration:
                Number.isFinite(audio.duration) && audio.duration > 0
                  ? audio.duration
                  : durationRef.current || track.estimatedSeconds,
              completed: false,
              force: true,
            });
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
            currentTimeRef.current = audio.currentTime;
            if (!audio.paused) {
              const nowMs = Date.now();
              if (lastListenTickAtRef.current > 0) {
                const deltaSec = (nowMs - lastListenTickAtRef.current) / 1000;
                if (deltaSec > 0 && deltaSec <= 10) {
                  recordListeningSeconds(deltaSec);
                }
              }
              lastListenTickAtRef.current = nowMs;
            } else {
              lastListenTickAtRef.current = 0;
            }
            const dur =
              Number.isFinite(audio.duration) && audio.duration > 0
                ? audio.duration
                : 0;
            if (dur > 0) {
              setDuration(dur);
              durationRef.current = dur;
              setBlockDuration(
                buildBlockIdFromTrackAndIndex(track.id, targetBlockIdx),
                dur
              );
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
          applyPendingSeek();
          setIsLoading(false);
          setPlaybackState('playing');
          ambienceEngine.setPlaybackActive(true);
          void updateLockScreenNotification({
            title: track.title,
            subtitle: `${targetStory.title} · অংশ ${targetBlockIdx + 1}/${blocks.length}`,
            isPlaying: true,
            keepForeground: true,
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
      queueNextCachedBlockNatively,
      scheduleNextAfterBlock,
      stopAudioElement,
      synthesizeAndCacheBlock,
      setVoiceSourcePreference,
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

      // Save outgoing story position before switching
      saveActivePositionSnapshot();

      const saved = playbackHistoryRef.current[target.id];
      const nextTrackIdx =
        saved && !saved.completed
          ? Math.max(0, Math.min(target.tracks.length - 1, saved.trackIndex))
          : 0;
      const targetTrack = target.tracks[nextTrackIdx];
      const blocks = buildTrackSceneBlocks(
        targetTrack,
        inferStoryDefaultVoice(target),
        target.characterDirections,
        undefined,
        undefined,
        target.id
      );
      const nextBlockIdx =
        saved && !saved.completed
          ? Math.max(0, Math.min(Math.max(0, blocks.length - 1), saved.blockIndex))
          : 0;
      const savedTime =
        saved && !saved.completed && saved.currentTime > 0
          ? saved.currentTime
          : 0;

      // Update viewed story ("দেখছি যে গল্প") to its own saved position
      setStoryId(target.id);
      setTrackIndex(nextTrackIdx);
      setActiveBlockIndex(nextBlockIdx);
      if (playingStoryId !== target.id) {
        setCurrentTime(savedTime);
        currentTimeRef.current = savedTime;
        setDuration(saved?.duration && saved.duration > 0 ? saved.duration : 0);
        durationRef.current =
          saved?.duration && saved.duration > 0 ? saved.duration : 0;
      }
      if (historyHydratedRef.current) {
        saveLastStoryId(target.id);
      }

      if (autoStart) {
        setError(null);
        setQuotaError(null);
        setFallbackNotice(null);
        ambienceEngine.unlock();
        void playBlockAt(
          target,
          nextTrackIdx,
          nextBlockIdx,
          expressive,
          playbackRate,
          autoAdvance,
          false,
          savedTime
        );
      }
    },
    [
      autoAdvance,
      expressive,
      playBlockAt,
      playbackRate,
      playingStoryId,
      saveActivePositionSnapshot,
      stories,
    ]
  );

  const selectTrack = useCallback(
    (nextTrackIdx: number, autoStart = true) => {
      if (!activeStory) return;
      saveActivePositionSnapshot();
      const clamped = Math.max(
        0,
        Math.min(activeStory.tracks.length - 1, nextTrackIdx)
      );
      setTrackIndex(clamped);
      setActiveBlockIndex(0);
      setCurrentTime(0);
      currentTimeRef.current = 0;
      if (!autoStart) {
        const nextTrack = activeStory.tracks[clamped];
        if (nextTrack) {
          persistPosition({
            storyId: activeStory.id,
            trackId: nextTrack.id,
            trackIndex: clamped,
            blockIndex: 0,
            currentTime: 0,
            duration: nextTrack.estimatedSeconds,
            completed: false,
            force: true,
          });
        }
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
    [
      activeStory,
      autoAdvance,
      expressive,
      persistPosition,
      playBlockAt,
      playbackRate,
      saveActivePositionSnapshot,
    ]
  );

  const selectStoryAndTrack = useCallback(
    (nextStoryId: string, nextTrackIdx: number, autoStart = true) => {
      const target = stories.find((s) => s.id === nextStoryId);
      if (!target) return;
      saveActivePositionSnapshot();
      const clamped = Math.max(
        0,
        Math.min(target.tracks.length - 1, nextTrackIdx)
      );
      setStoryId(target.id);
      setTrackIndex(clamped);
      setActiveBlockIndex(0);
      setCurrentTime(0);
      currentTimeRef.current = 0;
      if (historyHydratedRef.current) {
        saveLastStoryId(target.id);
      }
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
    [
      autoAdvance,
      expressive,
      playBlockAt,
      playbackRate,
      saveActivePositionSnapshot,
      stories,
    ]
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
        saveActivePositionSnapshot();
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

    if (usingNativePlayerRef.current && !isLoading && activePlaybackEngine !== 'device') {
      if (isPlaying) {
        saveActivePositionSnapshot();
        void nativePauseTrack(false);
        setIsPlaying(false);
        setPlaybackState('paused');
        ambienceEngine.setPlaybackActive(false);
        return;
      }
      void nativeResumeTrack().then((ok) => {
        if (!ok) {
          const saved = playbackHistoryRef.current[targetStory.id];
          const resumeSec =
            saved &&
            !saved.completed &&
            saved.trackIndex === targetTrackIdx &&
            saved.blockIndex === targetBlockIdx
              ? saved.currentTime
              : currentTimeRef.current;
          void playBlockAt(
            targetStory,
            targetTrackIdx,
            targetBlockIdx,
            expressive,
            playbackRate,
            autoAdvance,
            false,
            resumeSec
          );
        }
      });
      setIsPlaying(true);
      setPlaybackState('playing');
      ambienceEngine.setPlaybackActive(true);
      return;
    }

    const audio = audioRef.current;
    if (audio && audio.src && !isLoading && activePlaybackEngine !== 'device') {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
        setPlaybackState('paused');
        ambienceEngine.setPlaybackActive(false);
        saveActivePositionSnapshot();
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
          keepForeground: true,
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
      saveActivePositionSnapshot();
    }

    // Resume from exact saved block & second when starting playback from idle/reopened app
    const saved = playbackHistoryRef.current[targetStory.id];
    const startSec =
      saved &&
      !saved.completed &&
      saved.trackIndex === targetTrackIdx &&
      saved.blockIndex === targetBlockIdx &&
      saved.currentTime > 0
        ? saved.currentTime
        : 0;

    void playBlockAt(
      targetStory,
      targetTrackIdx,
      targetBlockIdx,
      expressive,
      playbackRate,
      autoAdvance,
      false,
      startSec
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
    saveActivePositionSnapshot,
    stopAudioElement,
    trackBlocks.length,
    trackIndex,
  ]);

  const togglePlayPause = useCallback(() => {
    if (!activeStory || !activeTrack) return;
    // If the user is browsing a different story/track, pressing Play stops the old one and resumes the viewed one.
    if (playingStory && !isViewingPlayingTrack) {
      saveActivePositionSnapshot();
      ambienceEngine.unlock();
      const saved = playbackHistoryRef.current[activeStory.id];
      const startSec =
        saved &&
        !saved.completed &&
        saved.trackIndex === trackIndex &&
        saved.blockIndex === activeBlockIndex &&
        saved.currentTime > 0
          ? saved.currentTime
          : 0;
      void playBlockAt(
        activeStory,
        trackIndex,
        activeBlockIndex,
        expressive,
        playbackRate,
        autoAdvance,
        false,
        startSec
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
    saveActivePositionSnapshot,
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

  const seekToBlockAndTime = useCallback(
    (nextBlockIdx: number, startTimeSec = 0) => {
      if (!activeStory) return;
      const clampedBlock = Math.max(
        0,
        Math.min(Math.max(0, trackBlocks.length - 1), nextBlockIdx)
      );
      void playBlockAt(
        activeStory,
        trackIndex,
        clampedBlock,
        expressive,
        playbackRate,
        autoAdvance,
        false,
        Math.max(0, startTimeSec)
      );
    },
    [
      activeStory,
      autoAdvance,
      expressive,
      playBlockAt,
      playbackRate,
      trackBlocks.length,
      trackIndex,
    ]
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
      if (usingNativePlayerRef.current) {
        const dur = durationRef.current || Infinity;
        const clamped = Math.max(0, Math.min(dur, seconds));
        setCurrentTime(clamped);
        currentTimeRef.current = clamped;
        void nativeSeekTo(clamped * 1000);
        return;
      }
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration)) return;
      const clamped = Math.max(0, Math.min(audio.duration, seconds));
      audio.currentTime = clamped;
      setCurrentTime(clamped);
      currentTimeRef.current = clamped;
    },
    [activePlaybackEngine]
  );

  const skipSeconds = useCallback(
    (delta: number) => {
      if (activePlaybackEngine === 'device') {
        void deviceTtsSequencer.seekTo(deviceTtsSequencer.getCurrentTime() + delta);
        return;
      }
      if (usingNativePlayerRef.current) {
        const dur = durationRef.current || Infinity;
        const clamped = Math.max(0, Math.min(dur, currentTimeRef.current + delta));
        setCurrentTime(clamped);
        currentTimeRef.current = clamped;
        void nativeSeekTo(clamped * 1000);
        return;
      }
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration)) return;
      const clamped = Math.max(0, Math.min(audio.duration, audio.currentTime + delta));
      audio.currentTime = clamped;
      setCurrentTime(clamped);
      currentTimeRef.current = clamped;
    },
    [activePlaybackEngine]
  );

  const updatePlaybackRate = useCallback(
    (nextRate: number) => {
      setPlaybackRate(nextRate);
      if (activePlaybackEngine === 'device') {
        void deviceTtsSequencer.setPlaybackRate(nextRate);
      }
      if (usingNativePlayerRef.current) {
        void nativeSetPlaybackRate(nextRate);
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
    if (usingNativePlayerRef.current) {
      void nativeSetVolume(clamped);
    }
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
          saveActivePositionSnapshot();
          if (usingNativePlayerRef.current) {
            void nativePauseTrack(false);
          }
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
  }, [isPlaying, saveActivePositionSnapshot, sleepTimerMode]);

  const resumeStoryFromHistory = useCallback(
    (targetStoryId: string, autoStart = true) => {
      const target = stories.find((s) => s.id === targetStoryId);
      if (!target) return;
      saveActivePositionSnapshot();
      const saved = playbackHistoryRef.current[targetStoryId];
      const nextTrackIdx =
        saved && !saved.completed
          ? Math.max(0, Math.min(target.tracks.length - 1, saved.trackIndex))
          : 0;
      const targetTrack = target.tracks[nextTrackIdx];
      const blocks = buildTrackSceneBlocks(
        targetTrack,
        inferStoryDefaultVoice(target),
        target.characterDirections,
        undefined,
        undefined,
        target.id
      );
      const nextBlockIdx =
        saved && !saved.completed
          ? Math.max(0, Math.min(Math.max(0, blocks.length - 1), saved.blockIndex))
          : 0;
      const savedSec =
        saved && !saved.completed && saved.currentTime > 0
          ? saved.currentTime
          : 0;
      if (historyHydratedRef.current) {
        saveLastStoryId(target.id);
      }
      if (autoStart) {
        ambienceEngine.unlock();
        void playBlockAt(
          target,
          nextTrackIdx,
          nextBlockIdx,
          expressive,
          playbackRate,
          autoAdvance,
          false,
          savedSec
        );
      } else {
        setStoryId(target.id);
        setTrackIndex(nextTrackIdx);
        setActiveBlockIndex(nextBlockIdx);
        setCurrentTime(savedSec);
        currentTimeRef.current = savedSec;
        setPlaybackState('idle');
      }
    },
    [
      autoAdvance,
      expressive,
      playBlockAt,
      playbackRate,
      saveActivePositionSnapshot,
      stories,
    ]
  );

  const restartStoryFromBeginning = useCallback(() => {
    if (!activeStory || !activeStory.tracks[0]) return;
    const resetMap = resetStoryPlaybackPosition(
      activeStory.id,
      activeStory.tracks[0].id
    );
    playbackHistoryRef.current = resetMap;
    setPlaybackHistory(resetMap);
    saveLastStoryId(activeStory.id);
    setTrackIndex(0);
    setActiveBlockIndex(0);
    setCurrentTime(0);
    currentTimeRef.current = 0;
    ambienceEngine.unlock();
    void playBlockAt(
      activeStory,
      0,
      0,
      expressive,
      playbackRate,
      autoAdvance,
      false,
      0
    );
  }, [activeStory, autoAdvance, expressive, playBlockAt, playbackRate]);

  const forgetStoryHistory = useCallback((targetStoryId: string) => {
    if (playingStoryRef.current?.id === targetStoryId) {
      playingStoryRef.current = null;
      playingTrackRef.current = null;
    }
    if (activeStoryRef.current?.id === targetStoryId) {
      activeStoryRef.current = undefined;
      activeTrackRef.current = undefined;
    }
    const updated = removeStoryPlaybackPosition(targetStoryId);
    playbackHistoryRef.current = updated;
    setPlaybackHistory(updated);
  }, []);

  const reloadPlaybackHistoryFromStorage = useCallback(async () => {
    const { history } = await loadPlaybackHistoryAsync();
    playbackHistoryRef.current = history;
    setPlaybackHistory(history);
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
      trackSfxRefs: activeTrack?.sfxRefs,
    });
  }, [activeBlockIndex, activeStory?.id, activeStory?.title, activeTrack?.ambience, activeTrack?.sfxRefs, trackBlocks]);

  const lastBoundaryCueRef = useRef<{
    cue: (typeof trackBlocks)[number]['cues'][number];
    trackId: string;
  } | null>(null);

  useEffect(() => {
    ambienceEngine.setSfxLevel(loadAudioPolishPrefs().sfxLevel);
    const unsubLib = subscribeUserLibrary(() => {
      ambienceEngine.setSfxLevel(loadAudioPolishPrefs().sfxLevel);
    });
    const unsubAmb = ambienceEngine.subscribe(setAtmosphereSnapshot);
    return () => {
      unsubLib();
      unsubAmb();
    };
  }, []);

  // Dynamically sync SFX mood to the PLAYING story (so browsing another story never alters ambience)
  useEffect(() => {
    const targetStory = playingStory ?? activeStory;
    const targetTrack = playingTrack ?? activeTrack;
    const targetBlocks = playingStory ? playingTrackBlocks : trackBlocks;
    const targetBlockIdx = playingStory ? playingBlockIndex : activeBlockIndex;
    const speakingNow = isPlaying && !isLoading;
    ambienceEngine.setSpeechSpeaking(speakingNow);

    if (!targetTrack) return;
    const block = targetBlocks[targetBlockIdx];
    if (!block || block.cues.length === 0) {
      ambienceEngine.setScene(targetTrack.ambience, {
        storyId: targetStory?.id,
        storyTitle: targetStory?.title,
        trackSfxRefs: targetTrack.sfxRefs,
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

    // Fire 'after' / 'between' boundary SFX right when advancing past a line
    const prevBoundary = lastBoundaryCueRef.current;
    if (
      speakingNow &&
      ambienceEnabled &&
      prevBoundary &&
      prevBoundary.trackId === targetTrack.id &&
      prevBoundary.cue.id !== estimatedCue.id
    ) {
      ambienceEngine.triggerAfterBoundarySfx(
        prevBoundary.cue,
        targetTrack.sfxRefs
      );
    }
    lastBoundaryCueRef.current = {
      cue: estimatedCue,
      trackId: targetTrack.id,
    };

    ambienceEngine.updateCueContext({
      fallbackAmbience: targetTrack.ambience,
      storyId: targetStory?.id,
      storyTitle: targetStory?.title,
      cue: estimatedCue,
      isPlaying: speakingNow && ambienceEnabled,
      trackSfxRefs: targetTrack.sfxRefs,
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

  // Sync events emitted directly by native Android MediaPlaybackService
  useEffect(() => {
    if (!isNativeMediaAvailable()) return;
    let cleanup: (() => void) | null = null;
    void bindNativeAudioEvents((ev) => {
      if (ev.token !== sessionTokenRef.current) return;
      const posSec = Math.max(0, (ev.positionMs || 0) / 1000);
      const durSec = Math.max(0, (ev.durationMs || 0) / 1000);

      if (ev.eventType === 'nativeTimeUpdate') {
        setCurrentTime(posSec);
        currentTimeRef.current = posSec;
        if (ev.isPlaying) {
          const nowMs = Date.now();
          if (lastListenTickAtRef.current > 0) {
            const deltaSec = (nowMs - lastListenTickAtRef.current) / 1000;
            if (deltaSec > 0 && deltaSec <= 10) {
              recordListeningSeconds(deltaSec);
            }
          }
          lastListenTickAtRef.current = nowMs;
        } else {
          lastListenTickAtRef.current = 0;
        }
        if (durSec > 0) {
          setDuration(durSec);
          durationRef.current = durSec;
          const pTrack = playingTrackRef.current;
          if (pTrack) {
            setBlockDuration(
              buildBlockIdFromTrackAndIndex(pTrack.id, ev.blockIndex),
              durSec
            );
          }
        }
        const pStory = playingStoryRef.current;
        const pTrack = playingTrackRef.current;
        if (pStory && pTrack) {
          persistPosition({
            storyId: pStory.id,
            trackId: pTrack.id,
            trackIndex: ev.trackIndex,
            blockIndex: ev.blockIndex,
            currentTime: posSec,
            duration: durSec || pTrack.estimatedSeconds,
            completed: false,
          });
        }
        return;
      }

      if (ev.eventType === 'nativeState') {
        setCurrentTime(posSec);
        currentTimeRef.current = posSec;
        if (durSec > 0) {
          setDuration(durSec);
          durationRef.current = durSec;
          const pTrack = playingTrackRef.current;
          if (pTrack) {
            setBlockDuration(
              buildBlockIdFromTrackAndIndex(pTrack.id, ev.blockIndex),
              durSec
            );
          }
        }
        setIsPlaying(ev.isPlaying);
        setIsLoading(false);
        setPlaybackState(ev.isPlaying ? 'playing' : 'paused');
        ambienceEngine.setPlaybackActive(ev.isPlaying);
        if (!ev.isPlaying) {
          const pStory = playingStoryRef.current;
          const pTrack = playingTrackRef.current;
          if (pStory && pTrack) {
            persistPosition({
              storyId: pStory.id,
              trackId: pTrack.id,
              trackIndex: ev.trackIndex,
              blockIndex: ev.blockIndex,
              currentTime: posSec,
              duration: durSec || pTrack.estimatedSeconds,
              completed: false,
              force: true,
            });
          }
        }
        return;
      }

      if (ev.eventType === 'nativeTrackAdvanced') {
        const targetStory = storiesRef.current.find((s) => s.id === ev.storyId) ?? playingStoryRef.current;
        if (!targetStory) return;
        const nextTrack = targetStory.tracks[ev.trackIndex];
        setPlayingStoryId(targetStory.id);
        setPlayingTrackIndex(ev.trackIndex);
        setPlayingBlockIndex(ev.blockIndex);
        playingTrackIndexRef.current = ev.trackIndex;
        playingBlockIndexRef.current = ev.blockIndex;
        if (viewingStoryIdRef.current === targetStory.id) {
          setTrackIndex(ev.trackIndex);
          setActiveBlockIndex(ev.blockIndex);
        }
        setCurrentTime(0);
        currentTimeRef.current = 0;
        setDuration(0);
        durationRef.current = 0;
        setIsPlaying(true);
        setPlaybackState('playing');
        if (nextTrack) {
          persistPosition({
            storyId: targetStory.id,
            trackId: nextTrack.id,
            trackIndex: ev.trackIndex,
            blockIndex: ev.blockIndex,
            currentTime: 0,
            duration: nextTrack.estimatedSeconds,
            completed: false,
            force: true,
          });
          const nextBlocks = buildTrackSceneBlocks(
            nextTrack,
            inferStoryDefaultVoice(targetStory),
            targetStory.characterDirections,
            undefined,
            undefined,
            targetStory.id
          );
          const advancedBlock = nextBlocks[ev.blockIndex];
          if (advancedBlock) {
            const pref: ServerTtsProviderMode =
              voiceSourcePreference === 'google_free' ||
              voiceSourcePreference === 'device'
                ? 'auto'
                : voiceSourcePreference;
            const k1 = getSceneCacheKey(
              advancedBlock,
              expressiveRef.current,
              audioLanguage,
              targetStory,
              pref
            );
            const k2 = getSceneCacheKey(
              advancedBlock,
              !expressiveRef.current,
              audioLanguage,
              targetStory,
              pref
            );
            void resolveOfflineAudioForBlock({
              primaryKey: k1,
              alternateKey: k2,
              storyId: targetStory.id,
              trackId: nextTrack.id,
              blockIndex: ev.blockIndex,
              preferredLang: audioLanguage,
            }).then((found) => {
              if (!found || ev.token !== sessionTokenRef.current) return;
              if (found.isObjectUrl) URL.revokeObjectURL(found.url);
              const model = found.record.modelUsed || 'offline-cache';
              const matchedPref = inferVoiceSourcePreferenceFromModel(model);
              if (
                matchedPref &&
                voiceSourcePreference !== 'auto' &&
                voiceSourcePreference !== matchedPref
              ) {
                setVoiceSourcePreference(matchedPref);
              }
              setActivePlaybackEngine('cache');
              setActiveProviderUsed(`${model} · অফলাইন ক্যাশ`);
            });
          }
          void queueNextCachedBlockNatively(
            targetStory,
            ev.trackIndex,
            ev.blockIndex,
            nextBlocks.length,
            expressiveRef.current,
            autoAdvanceRef.current,
            ev.token
          );
        }
        return;
      }

      if (ev.eventType === 'nativeAudioEnded') {
        const targetStory = storiesRef.current.find((s) => s.id === ev.storyId) ?? playingStoryRef.current;
        if (!targetStory) return;
        const tr = targetStory.tracks[ev.trackIndex];
        const blocks = tr
          ? buildTrackSceneBlocks(
              tr,
              inferStoryDefaultVoice(targetStory),
              targetStory.characterDirections,
              undefined,
              undefined,
              targetStory.id
            )
          : [];
        scheduleNextAfterBlock(
          ev.token,
          targetStory,
          ev.trackIndex,
          ev.blockIndex,
          blocks.length,
          expressiveRef.current,
          playbackRateRef.current,
          autoAdvanceRef.current
        );
        return;
      }

      if (ev.eventType === 'nativeAudioError') {
        usingNativePlayerRef.current = false;
        setIsPlaying(false);
        setIsLoading(false);
        setPlaybackState('failed');
        ambienceEngine.setPlaybackActive(false);
        setError('অডিও ফাইলটি চালানো যায়নি।');
        void clearLockScreenNotification();
      }
    }).then((fn) => {
      cleanup = fn;
    });

    return () => {
      cleanup?.();
    };
  }, [
    audioLanguage,
    getSceneCacheKey,
    persistPosition,
    queueNextCachedBlockNatively,
    scheduleNextAfterBlock,
    setVoiceSourcePreference,
    voiceSourcePreference,
  ]);

  // Keep native queue aligned when autoAdvance or episode_end sleep timer toggles mid-playback
  useEffect(() => {
    sleepTimerModeRef.current = sleepTimerMode;
    if (!isNativeMediaAvailable() || !usingNativePlayerRef.current) return;
    const pStory = playingStoryRef.current;
    if (!pStory) return;
    const tIdx = playingTrackIndexRef.current;
    const bIdx = playingBlockIndexRef.current;
    const pTrack = pStory.tracks[tIdx];
    if (!pTrack) return;
    const pBlocks = buildTrackSceneBlocks(
      pTrack,
      inferStoryDefaultVoice(pStory),
      pStory.characterDirections,
      undefined,
      undefined,
      pStory.id
    );
    void queueNextCachedBlockNatively(
      pStory,
      tIdx,
      bIdx,
      pBlocks.length,
      expressiveRef.current,
      autoAdvance,
      sessionTokenRef.current
    );
  }, [autoAdvance, queueNextCachedBlockNatively, sleepTimerMode]);

  // Sync UI state immediately from native MediaPlaybackService or HTML <audio>
  // whenever returning from background (both appStateChange and visibilitychange).
  useEffect(() => {
    const syncFromHtmlAudioElement = () => {
      const el = audioRef.current;
      if (!el || (!el.src && !el.currentSrc)) return;
      const curTime = Number.isFinite(el.currentTime)
        ? Math.max(0, el.currentTime)
        : currentTimeRef.current;
      const dur =
        Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0;
      const actuallyPlaying = !el.paused && !el.ended;

      setCurrentTime(curTime);
      currentTimeRef.current = curTime;
      if (dur > 0) {
        setDuration(dur);
        durationRef.current = dur;
        const pTrack = playingTrackRef.current;
        if (pTrack) {
          setBlockDuration(
            buildBlockIdFromTrackAndIndex(
              pTrack.id,
              playingBlockIndexRef.current
            ),
            dur
          );
        }
      }
      setIsPlaying(actuallyPlaying);
      setPlaybackState((prev) => {
        if (actuallyPlaying) return 'playing';
        if (prev === 'loading' || prev === 'generating' || prev === 'failed') {
          return prev;
        }
        return el.ended ? 'idle' : 'paused';
      });
      const pStory = playingStoryRef.current;
      const pTrack = playingTrackRef.current;
      if (pStory && pTrack) {
        persistPosition({
          storyId: pStory.id,
          trackId: pTrack.id,
          trackIndex: playingTrackIndexRef.current,
          blockIndex: playingBlockIndexRef.current,
          currentTime: curTime,
          duration: dur || durationRef.current || pTrack.estimatedSeconds,
          completed: false,
        });
      }
    };

    const syncFromActualPlaybackSource = () => {
      if (isNativeMediaAvailable()) {
        void nativeGetPosition().then((snap) => {
          if (snap && snap.hasNativeTrack) {
            const targetStory =
              storiesRef.current.find((s) => s.id === snap.storyId) ??
              playingStoryRef.current;
            if (!targetStory) return;

            // Adopt the native session token if JS/WebView was recreated while service kept playing
            if (snap.token && snap.token !== sessionTokenRef.current) {
              sessionTokenRef.current = snap.token;
            }
            usingNativePlayerRef.current = true;
            const posSec = Math.max(0, (snap.positionMs || 0) / 1000);
            const durSec = Math.max(0, (snap.durationMs || 0) / 1000);
            setPlayingStoryId(targetStory.id);
            setPlayingTrackIndex(snap.trackIndex);
            setPlayingBlockIndex(snap.blockIndex);
            playingTrackIndexRef.current = snap.trackIndex;
            playingBlockIndexRef.current = snap.blockIndex;
            if (viewingStoryIdRef.current === targetStory.id) {
              setTrackIndex(snap.trackIndex);
              setActiveBlockIndex(snap.blockIndex);
            }
            setCurrentTime(posSec);
            currentTimeRef.current = posSec;
            if (durSec > 0) {
              setDuration(durSec);
              durationRef.current = durSec;
            }
            setIsPlaying(snap.isPlaying);
            setIsLoading(false);
            setPlaybackState(snap.isPlaying ? 'playing' : 'paused');
            ambienceEngine.setPlaybackActive(snap.isPlaying);

            const tr = targetStory.tracks[snap.trackIndex];
            if (tr) {
              if (durSec > 0) {
                setBlockDuration(
                  buildBlockIdFromTrackAndIndex(tr.id, snap.blockIndex),
                  durSec
                );
              }
              persistPosition({
                storyId: targetStory.id,
                trackId: tr.id,
                trackIndex: snap.trackIndex,
                blockIndex: snap.blockIndex,
                currentTime: posSec,
                duration: durSec || tr.estimatedSeconds,
                completed: false,
              });
              const pBlocks = buildTrackSceneBlocks(
                tr,
                inferStoryDefaultVoice(targetStory),
                targetStory.characterDirections,
                undefined,
                undefined,
                targetStory.id
              );
              const resumedBlock = pBlocks[snap.blockIndex];
              if (resumedBlock) {
                const pref: ServerTtsProviderMode =
                  voiceSourcePreference === 'google_free' ||
                  voiceSourcePreference === 'device'
                    ? 'auto'
                    : voiceSourcePreference;
                const k1 = getSceneCacheKey(
                  resumedBlock,
                  expressiveRef.current,
                  audioLanguage,
                  targetStory,
                  pref
                );
                const k2 = getSceneCacheKey(
                  resumedBlock,
                  !expressiveRef.current,
                  audioLanguage,
                  targetStory,
                  pref
                );
                void resolveOfflineAudioForBlock({
                  primaryKey: k1,
                  alternateKey: k2,
                  storyId: targetStory.id,
                  trackId: tr.id,
                  blockIndex: snap.blockIndex,
                  preferredLang: audioLanguage,
                }).then((found) => {
                  if (!found || sessionTokenRef.current !== (snap.token || sessionTokenRef.current)) return;
                  if (found.isObjectUrl) URL.revokeObjectURL(found.url);
                  const model = found.record.modelUsed || 'offline-cache';
                  const matchedPref = inferVoiceSourcePreferenceFromModel(model);
                  if (
                    matchedPref &&
                    voiceSourcePreference !== 'auto' &&
                    voiceSourcePreference !== matchedPref
                  ) {
                    setVoiceSourcePreference(matchedPref);
                  }
                  setActivePlaybackEngine('cache');
                  setActiveProviderUsed(`${model} · অফলাইন ক্যাশ`);
                });
              }
              void queueNextCachedBlockNatively(
                targetStory,
                snap.trackIndex,
                snap.blockIndex,
                pBlocks.length,
                expressiveRef.current,
                autoAdvanceRef.current,
                snap.token || sessionTokenRef.current
              );
            }
            return;
          }
          syncFromHtmlAudioElement();
        });
        return;
      }
      syncFromHtmlAudioElement();
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFromActualPlaybackSource();
      }
    };

    let removeAppState: (() => Promise<void>) | null = null;
    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        syncFromActualPlaybackSource();
      }
    })
      .then((handle) => {
        removeAppState = () => handle.remove();
      })
      .catch(() => undefined);

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      void removeAppState?.();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [
    audioLanguage,
    getSceneCacheKey,
    persistPosition,
    queueNextCachedBlockNatively,
    setVoiceSourcePreference,
    voiceSourcePreference,
  ]);

  // Keep HTML <audio> clock advancing smoothly even if WebView throttles timeupdate right after resume
  useEffect(() => {
    if (!isPlaying || usingNativePlayerRef.current) return;
    const id = window.setInterval(() => {
      const el = audioRef.current;
      if (!el || (!el.src && !el.currentSrc)) return;
      if (Number.isFinite(el.currentTime)) {
        setCurrentTime(el.currentTime);
        currentTimeRef.current = el.currentTime;
      }
      if (Number.isFinite(el.duration) && el.duration > 0) {
        setDuration(el.duration);
        durationRef.current = el.duration;
      }
      if (el.paused && !el.ended) {
        setIsPlaying(false);
        setPlaybackState('paused');
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [isPlaying]);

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

  const clearAutoBuildResumeTimer = useCallback((storyId?: string) => {
    if (storyId) {
      const tid = autoBuildResumeTimersRef.current.get(storyId);
      if (tid !== undefined) {
        window.clearTimeout(tid);
        autoBuildResumeTimersRef.current.delete(storyId);
      }
      autoBuildPausedStoryIdsRef.current.delete(storyId);
      return;
    }
    for (const tid of autoBuildResumeTimersRef.current.values()) {
      window.clearTimeout(tid);
    }
    autoBuildResumeTimersRef.current.clear();
    autoBuildPausedStoryIdsRef.current.clear();
  }, []);

  const syncAutoBuildState = useCallback(() => {
    const activeJobs = Array.from(autoBuildJobsRef.current.values());
    const errorJobs = Array.from(autoBuildErrorJobsRef.current.values());
    const activeIds = new Set(activeJobs.map((j) => j.storyId));
    const errorIds = new Set(errorJobs.map((j) => j.storyId));
    const queuedStoryIds = autoBuildQueueRef.current
      .map((item) => item.storyId)
      .filter((id) => !activeIds.has(id) && !errorIds.has(id));

    const primaryActive = activeJobs[0] ?? null;
    const primaryError = errorJobs[0] ?? null;
    const notice = autoBuildNoticeRef.current;
    const waitingForWifi = waitingForWifiRef.current && queuedStoryIds.length > 0;

    if (activeJobs.length > 0) {
      const sumDone = activeJobs.reduce((s, j) => s + j.completedBlocks, 0);
      const sumTotal = activeJobs.reduce((s, j) => s + j.totalBlocks, 0);
      const notifTitle =
        activeJobs.length > 1
          ? `${activeJobs.length}টি গল্পের অডিও তৈরি হচ্ছে`
          : `অডিও তৈরি হচ্ছে: ${primaryActive!.storyTitle}`;
      const notifText =
        sumTotal > 0
          ? `${sumDone}/${sumTotal} অংশ সম্পন্ন${queuedStoryIds.length > 0 ? ` · কিউ ${queuedStoryIds.length}` : ''}`
          : primaryActive!.currentTrackTitle || 'প্রস্তুত হচ্ছে...';
      const notifKey = `${notifTitle}|${notifText}|${sumDone}/${sumTotal}`;
      if (notifKey !== lastBuildNotifKeyRef.current) {
        lastBuildNotifKeyRef.current = notifKey;
        void showBuildProgressNotification({
          title: notifTitle,
          text: notifText,
          progress: sumDone,
          max: sumTotal,
          indeterminate: sumTotal <= 0,
        });
      }
      setAutoBuildState({
        active: true,
        storyId: primaryActive!.storyId,
        storyTitle: primaryActive!.storyTitle,
        completedBlocks: primaryActive!.completedBlocks,
        totalBlocks: primaryActive!.totalBlocks,
        queuedStories: queuedStoryIds.length,
        currentTrackTitle: primaryActive!.currentTrackTitle,
        currentProvider: primaryActive!.currentProvider,
        failedSegments: primaryActive!.failedSegments,
        statusMessage:
          activeJobs.length === 1 ? primaryActive!.statusMessage : null,
        errorMessage: null,
        concurrencyLimit: autoBuildConcurrencyRef.current,
        activeJobs,
        queuedStoryIds,
        errorJobs,
        waitingForWifi,
      });
      return;
    }

    if (lastBuildNotifKeyRef.current) {
      lastBuildNotifKeyRef.current = '';
      void clearBuildProgressNotification();
    }

    if (errorJobs.length > 0) {
      setAutoBuildState({
        active: false,
        storyId: primaryError!.storyId,
        storyTitle: primaryError!.storyTitle,
        completedBlocks: primaryError!.completedBlocks,
        totalBlocks: primaryError!.totalBlocks,
        queuedStories: queuedStoryIds.length,
        currentTrackTitle: primaryError!.currentTrackTitle,
        currentProvider: primaryError!.currentProvider,
        failedSegments: primaryError!.failedSegments,
        statusMessage: notice,
        errorMessage: primaryError!.errorMessage,
        concurrencyLimit: autoBuildConcurrencyRef.current,
        activeJobs: [],
        queuedStoryIds,
        errorJobs,
        waitingForWifi,
      });
      return;
    }

    setAutoBuildState({
      active: false,
      storyId: null,
      storyTitle: null,
      completedBlocks: 0,
      totalBlocks: 0,
      queuedStories: queuedStoryIds.length,
      currentTrackTitle: null,
      currentProvider: null,
      failedSegments: [],
      statusMessage: waitingForWifi
        ? 'শুধু Wi-Fi চালু থাকায় অডিও তৈরি অপেক্ষায় আছে।'
        : notice,
      errorMessage: null,
      concurrencyLimit: autoBuildConcurrencyRef.current,
      activeJobs: [],
      queuedStoryIds,
      errorJobs: [],
      waitingForWifi,
    });
  }, []);

  const ensureAutoEnginesReachable = useCallback(async (): Promise<boolean> => {
    const now = Date.now();
    if (
      autoBuildServerCheckedAtRef.current > 0 &&
      now - autoBuildServerCheckedAtRef.current < 15000
    ) {
      return autoBuildServerReachableRef.current;
    }
    if (autoBuildServerCheckPromiseRef.current) {
      return autoBuildServerCheckPromiseRef.current;
    }
    const promise = (async () => {
      try {
        const status = await fetchServerFreeApiStatus();
        setFreeApisStatus(status);
        setServerGeminiAvailable(status.serverGeminiAvailable);
        setServerCartesiaAvailable(status.serverCartesiaAvailable);
        const reachable = await checkAutoEnginesAvailable();
        autoBuildServerCheckedAtRef.current = Date.now();
        autoBuildServerReachableRef.current = reachable;
        return reachable;
      } catch {
        autoBuildServerCheckedAtRef.current = Date.now();
        autoBuildServerReachableRef.current = false;
        return false;
      } finally {
        autoBuildServerCheckPromiseRef.current = null;
      }
    })();
    autoBuildServerCheckPromiseRef.current = promise;
    return promise;
  }, []);

  const pumpAutoBuildWorkersRef = useRef<() => void>(() => undefined);

  const runAutoBuildWorkerForStory = useCallback(
    async (item: AutoBuildQueueItem) => {
      const storyId = item.storyId;
      let pausedForRetry = false;
      let erroredOut = false;

      try {
        if (
          autoBuildGlobalCancelRef.current ||
          autoBuildCancelledStoryIdsRef.current.has(storyId)
        ) {
          return;
        }

        const story =
          autoBuildStoryMapRef.current.get(storyId) ??
          storiesRef.current.find((s) => s.id === storyId);

        if (!story) {
          autoBuildQueueRef.current = autoBuildQueueRef.current.filter(
            (q) => q.storyId !== storyId
          );
          autoBuildStoryMapRef.current.delete(storyId);
          persistAutoBuildQueue(autoBuildQueueRef.current);
          return;
        }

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
            story.characterDirections,
            undefined,
            undefined,
            story.id
          );
          for (const blk of blocks) {
            allJobs.push({ track: tr, block: blk });
          }
        }

        if (allJobs.length === 0) {
          autoBuildQueueRef.current = autoBuildQueueRef.current.filter(
            (q) => q.storyId !== storyId
          );
          autoBuildStoryMapRef.current.delete(storyId);
          persistAutoBuildQueue(autoBuildQueueRef.current);
          return;
        }

        let serverChecked = false;
        let completedCount = 0;
        let lastProvider: string | null = null;
        const failedSegments: FailedSegmentInfo[] = [];

        autoBuildErrorJobsRef.current.delete(storyId);
        autoBuildJobsRef.current.set(storyId, {
          storyId: story.id,
          storyTitle: story.title,
          completedBlocks: 0,
          totalBlocks: allJobs.length,
          currentTrackTitle: allJobs[0].track.title,
          currentProvider: null,
          failedSegments: [],
          statusMessage: null,
          errorMessage: null,
          pausedForRetry: false,
        });
        syncAutoBuildState();

        // Honor the user's selected TTS model (falls back to auto when device is chosen)
        const currentPref = voiceSourcePrefRef.current;
        const preferredProvider: ServerTtsProviderMode =
          currentPref === 'device' ? 'auto' : currentPref;

        for (const job of allJobs) {
          if (
            autoBuildGlobalCancelRef.current ||
            autoBuildCancelledStoryIdsRef.current.has(storyId)
          ) {
            break;
          }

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
            const existing = await resolveOfflineAudioForBlock({
              primaryKey: sceneKey,
              alternateKey: altSceneKey,
              storyId: story.id,
              trackId: job.track.id,
              blockIndex: job.block.blockIndex,
              preferredLang: audioLanguage,
            });
            if (existing) {
              if (existing.isObjectUrl) URL.revokeObjectURL(existing.url);
              completedCount += 1;
              autoBuildJobsRef.current.set(storyId, {
                storyId: story.id,
                storyTitle: story.title,
                completedBlocks: completedCount,
                totalBlocks: allJobs.length,
                currentTrackTitle: job.track.title,
                currentProvider: 'অফলাইন ক্যাশ',
                failedSegments: [...failedSegments],
                statusMessage: null,
                errorMessage: null,
                pausedForRetry: false,
              });
              syncAutoBuildState();
              continue;
            }
          }

          if (!serverChecked) {
            serverChecked = true;
            const serverReachable = await ensureAutoEnginesReachable();
            if (!serverReachable) {
              erroredOut = true;
              const errMsg =
                'Gemini বা Cartesia কোনো ইঞ্জিন পাওয়া যায়নি—আবার চেষ্টা করুন।';
              failedSegments.push({
                blockId: job.block.id,
                trackId: job.track.id,
                trackTitle: job.track.title,
                blockIndex: job.block.blockIndex,
                error: errMsg,
              });
              autoBuildErrorJobsRef.current.set(storyId, {
                storyId: story.id,
                storyTitle: story.title,
                completedBlocks: completedCount,
                totalBlocks: allJobs.length,
                currentTrackTitle: job.track.title,
                currentProvider: lastProvider,
                failedSegments: [...failedSegments],
                statusMessage: null,
                errorMessage: errMsg,
              });
              break;
            }
          }

          if (
            autoBuildGlobalCancelRef.current ||
            autoBuildCancelledStoryIdsRef.current.has(storyId)
          ) {
            break;
          }

          autoBuildJobsRef.current.set(storyId, {
            storyId: story.id,
            storyTitle: story.title,
            completedBlocks: completedCount,
            totalBlocks: allJobs.length,
            currentTrackTitle: job.track.title,
            currentProvider: lastProvider,
            failedSegments: [...failedSegments],
            statusMessage: null,
            errorMessage: null,
            pausedForRetry: false,
          });
          syncAutoBuildState();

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
            if (
              autoBuildGlobalCancelRef.current ||
              autoBuildCancelledStoryIdsRef.current.has(storyId)
            ) {
              break;
            }
            autoBuildJobsRef.current.set(storyId, {
              storyId: story.id,
              storyTitle: story.title,
              completedBlocks: completedCount,
              totalBlocks: allJobs.length,
              currentTrackTitle: job.track.title,
              currentProvider: lastProvider,
              failedSegments: [...failedSegments],
              statusMessage: null,
              errorMessage: null,
              pausedForRetry: false,
            });
            syncAutoBuildState();
            // Polite yield scaled with parallel count to stay smooth on mobile & rate limits
            const yieldMs =
              autoBuildActiveStoryIdsRef.current.size > 1 ? 480 : 280;
            await new Promise((r) => window.setTimeout(r, yieldMs));
          } catch (err) {
            if (
              autoBuildGlobalCancelRef.current ||
              autoBuildCancelledStoryIdsRef.current.has(storyId)
            ) {
              break;
            }

            if (err instanceof GeminiQuotaError) {
              const retryKey = `${storyId}::${job.block.id}`;
              const prevRetries = autoBuild429RetryCountRef.current.get(retryKey) ?? 0;
              if (prevRetries < 2 && err.retryAfterSeconds <= 120) {
                autoBuild429RetryCountRef.current.set(retryKey, prevRetries + 1);
                pausedForRetry = true;
                autoBuildPausedStoryIdsRef.current.add(storyId);
                const waitSecs = Math.max(5, err.retryAfterSeconds);
                autoBuildJobsRef.current.set(storyId, {
                  storyId: story.id,
                  storyTitle: story.title,
                  completedBlocks: completedCount,
                  totalBlocks: allJobs.length,
                  currentTrackTitle: job.track.title,
                  currentProvider: lastProvider,
                  failedSegments: [...failedSegments],
                  statusMessage: `429 কোটা সীমা — ${waitSecs} সেকেন্ড পর আবার চেষ্টা হচ্ছে (${prevRetries + 1}/2)...`,
                  errorMessage: null,
                  pausedForRetry: true,
                });
                syncAutoBuildState();
                clearAutoBuildResumeTimer(storyId);
                const tid = window.setTimeout(() => {
                  autoBuildResumeTimersRef.current.delete(storyId);
                  autoBuildPausedStoryIdsRef.current.delete(storyId);
                  if (!autoBuildGlobalCancelRef.current) {
                    pumpAutoBuildWorkersRef.current();
                  }
                }, waitSecs * 1000);
                autoBuildResumeTimersRef.current.set(storyId, tid);
                autoBuildPausedStoryIdsRef.current.add(storyId);
                break;
              }
              autoBuild429RetryCountRef.current.delete(retryKey);
              erroredOut = true;
              const quotaStopMsg = `আজকের কোটা শেষ (429)। ইতিমধ্যে ${completedCount}/${allJobs.length}টি চাঙ্ক সেভ রাখা হয়েছে—পরের মডেলে যান বা পরে বাকি থেকে চালু করুন।`;
              failedSegments.push({
                blockId: job.block.id,
                trackId: job.track.id,
                trackTitle: job.track.title,
                blockIndex: job.block.blockIndex,
                error: quotaStopMsg,
              });
              autoBuildErrorJobsRef.current.set(storyId, {
                storyId: story.id,
                storyTitle: story.title,
                completedBlocks: completedCount,
                totalBlocks: allJobs.length,
                currentTrackTitle: job.track.title,
                currentProvider: lastProvider,
                failedSegments: [...failedSegments],
                statusMessage: null,
                errorMessage: quotaStopMsg,
              });
              break;
            }

            if (
              err instanceof OfflineError ||
              err instanceof ServerUnavailableError
            ) {
              erroredOut = true;
              const errMsg =
                'Cartesia বা Gemini সার্ভারে সংযোগ পাওয়া যায়নি বলে অটো অডিও তৈরি থেমে আছে—আবার চেষ্টা করুন।';
              failedSegments.push({
                blockId: job.block.id,
                trackId: job.track.id,
                trackTitle: job.track.title,
                blockIndex: job.block.blockIndex,
                error: errMsg,
              });
              autoBuildErrorJobsRef.current.set(storyId, {
                storyId: story.id,
                storyTitle: story.title,
                completedBlocks: completedCount,
                totalBlocks: allJobs.length,
                currentTrackTitle: job.track.title,
                currentProvider: lastProvider,
                failedSegments: [...failedSegments],
                statusMessage: null,
                errorMessage: errMsg,
              });
              break;
            }

            erroredOut = true;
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
            autoBuildErrorJobsRef.current.set(storyId, {
              storyId: story.id,
              storyTitle: story.title,
              completedBlocks: completedCount,
              totalBlocks: allJobs.length,
              currentTrackTitle: job.track.title,
              currentProvider: lastProvider,
              failedSegments: [...failedSegments],
              statusMessage: null,
              errorMessage: errMsg,
            });
            break;
          }
        }

        if (pausedForRetry || erroredOut) {
          return;
        }

        if (
          autoBuildGlobalCancelRef.current ||
          autoBuildCancelledStoryIdsRef.current.has(storyId)
        ) {
          return;
        }

        // Story finished converting! Remove from queue and notify user
        autoBuildQueueRef.current = autoBuildQueueRef.current.filter(
          (q) => q.storyId !== storyId
        );
        autoBuildStoryMapRef.current.delete(storyId);
        autoBuildErrorJobsRef.current.delete(storyId);
        persistAutoBuildQueue(autoBuildQueueRef.current);

        autoBuildNoticeRef.current = `“${story.title}” সম্পূর্ণ অডিও প্রস্তুত ও ফোনে সংরক্ষিত হয়েছে (${allJobs.length}/${allJobs.length}) — এখন সরাসরি অফলাইনে শুনতে পারবেন।`;
      } finally {
        autoBuildActiveStoryIdsRef.current.delete(storyId);
        autoBuildCancelledStoryIdsRef.current.delete(storyId);
        if (!pausedForRetry) {
          autoBuildJobsRef.current.delete(storyId);
        }
        syncAutoBuildState();
        if (!autoBuildGlobalCancelRef.current) {
          window.setTimeout(() => {
            pumpAutoBuildWorkersRef.current();
          }, 0);
        }
      }
    },
    [
      audioLanguage,
      clearAutoBuildResumeTimer,
      ensureAutoEnginesReachable,
      expressive,
      getSceneCacheKey,
      syncAutoBuildState,
      synthesizeAndCacheBlock,
    ]
  );

  const pumpAutoBuildWorkers = useCallback(() => {
    if (autoBuildGlobalCancelRef.current) return;
    const limit = autoBuildConcurrencyRef.current;

    const launchEligibleWorkers = () => {
      if (autoBuildGlobalCancelRef.current) return;
      while (autoBuildActiveStoryIdsRef.current.size < limit) {
        const nextItem = autoBuildQueueRef.current.find(
          (item) =>
            !autoBuildActiveStoryIdsRef.current.has(item.storyId) &&
            !autoBuildPausedStoryIdsRef.current.has(item.storyId) &&
            !autoBuildErrorJobsRef.current.has(item.storyId) &&
            !autoBuildCancelledStoryIdsRef.current.has(item.storyId)
        );
        if (!nextItem) break;
        autoBuildActiveStoryIdsRef.current.add(nextItem.storyId);
        void runAutoBuildWorkerForStory(nextItem);
      }
      syncAutoBuildState();
    };

    const hasPendingEligible = autoBuildQueueRef.current.some(
      (item) =>
        !autoBuildActiveStoryIdsRef.current.has(item.storyId) &&
        !autoBuildPausedStoryIdsRef.current.has(item.storyId) &&
        !autoBuildErrorJobsRef.current.has(item.storyId) &&
        !autoBuildCancelledStoryIdsRef.current.has(item.storyId)
    );

    if (
      hasPendingEligible &&
      loadAudioPolishPrefs().wifiOnlyBuild &&
      !allowMobileDataForBuildRef.current
    ) {
      if (checkingWifiRef.current) return;
      checkingWifiRef.current = true;
      void nativeCheckWifiConnected()
        .then((status) => {
          checkingWifiRef.current = false;
          if (status.connected && !status.isWifi) {
            waitingForWifiRef.current = true;
            syncAutoBuildState();
            return;
          }
          waitingForWifiRef.current = false;
          launchEligibleWorkers();
        })
        .catch(() => {
          checkingWifiRef.current = false;
          waitingForWifiRef.current = false;
          launchEligibleWorkers();
        });
      return;
    }

    waitingForWifiRef.current = false;
    launchEligibleWorkers();
  }, [runAutoBuildWorkerForStory, syncAutoBuildState]);

  const continueBuildOnMobileData = useCallback(() => {
    allowMobileDataForBuildRef.current = true;
    waitingForWifiRef.current = false;
    autoBuildGlobalCancelRef.current = false;
    autoBuildNoticeRef.current = null;
    pumpAutoBuildWorkers();
  }, [pumpAutoBuildWorkers]);

  useEffect(() => {
    pumpAutoBuildWorkersRef.current = pumpAutoBuildWorkers;
  }, [pumpAutoBuildWorkers]);

  // If user turns off "Wi-Fi only" in Settings while jobs are waiting, immediately resume them
  useEffect(() => {
    return subscribeUserLibrary(() => {
      if (!loadAudioPolishPrefs().wifiOnlyBuild && waitingForWifiRef.current) {
        waitingForWifiRef.current = false;
        pumpAutoBuildWorkersRef.current();
      }
    });
  }, []);

  // Keep Android home-screen widget synchronized with current/last story & play state
  useEffect(() => {
    const widgetStory = playingStory ?? activeStory;
    const widgetTrack = playingTrack ?? activeTrack;
    if (!widgetStory) return;
    void syncAndroidWidgetState({
      title: widgetStory.title,
      subtitle: widgetTrack ? widgetTrack.title : 'গল্প শুনতে ট্যাপ করুন',
      isPlaying,
    });
  }, [activeStory, activeTrack, isPlaying, playingStory, playingTrack]);

  const setAutoBuildConcurrency = useCallback(
    (limit: number) => {
      const next = clampAutoBuildConcurrency(limit);
      autoBuildConcurrencyRef.current = next;
      persistAutoBuildConcurrency(next);
      syncAutoBuildState();
      if (!autoBuildGlobalCancelRef.current) {
        pumpAutoBuildWorkers();
      }
    },
    [pumpAutoBuildWorkers, syncAutoBuildState]
  );

  const enqueueQueueItemInternal = useCallback(
    (
      story: AudioStory,
      onlyTrackIds?: string[],
      forceRegenerate = false
    ) => {
      autoBuildStoryMapRef.current.set(story.id, story);
      autoBuildCancelledStoryIdsRef.current.delete(story.id);
      autoBuildErrorJobsRef.current.delete(story.id);
      clearAutoBuildResumeTimer(story.id);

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
    },
    [clearAutoBuildResumeTimer]
  );

  const enqueueStoryAudioBuild = useCallback(
    (
      story: AudioStory,
      onlyTrackIds?: string[],
      options?: { forceRegenerate?: boolean }
    ) => {
      enqueueQueueItemInternal(
        story,
        onlyTrackIds,
        Boolean(options?.forceRegenerate)
      );
      persistAutoBuildQueue(autoBuildQueueRef.current);
      autoBuildGlobalCancelRef.current = false;
      autoBuildNoticeRef.current = null;
      pumpAutoBuildWorkers();
    },
    [enqueueQueueItemInternal, pumpAutoBuildWorkers]
  );

  const enqueueMultipleStoriesAudioBuild = useCallback(
    (storiesToBuild: AudioStory[]) => {
      if (storiesToBuild.length === 0) return;
      for (const story of storiesToBuild) {
        enqueueQueueItemInternal(story, undefined, false);
      }
      persistAutoBuildQueue(autoBuildQueueRef.current);
      autoBuildGlobalCancelRef.current = false;
      autoBuildNoticeRef.current = null;
      pumpAutoBuildWorkers();
    },
    [enqueueQueueItemInternal, pumpAutoBuildWorkers]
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
      if (targetStoryId) {
        clearAutoBuildResumeTimer(targetStoryId);
        autoBuildQueueRef.current = autoBuildQueueRef.current.filter(
          (q) => q.storyId !== targetStoryId
        );
        autoBuildStoryMapRef.current.delete(targetStoryId);
        autoBuildErrorJobsRef.current.delete(targetStoryId);
        autoBuildJobsRef.current.delete(targetStoryId);
        if (autoBuildActiveStoryIdsRef.current.has(targetStoryId)) {
          autoBuildCancelledStoryIdsRef.current.add(targetStoryId);
        }
        persistAutoBuildQueue(autoBuildQueueRef.current);
        syncAutoBuildState();
        if (!autoBuildGlobalCancelRef.current) {
          pumpAutoBuildWorkers();
        }
        return;
      }

      clearAutoBuildResumeTimer();
      autoBuildGlobalCancelRef.current = true;
      autoBuildQueueRef.current = [];
      autoBuildStoryMapRef.current.clear();
      autoBuildErrorJobsRef.current.clear();
      autoBuildJobsRef.current.clear();
      waitingForWifiRef.current = false;
      allowMobileDataForBuildRef.current = false;
      autoBuildNoticeRef.current = 'অটো অডিও তৈরি বন্ধ করা হয়েছে।';
      persistAutoBuildQueue([]);
      syncAutoBuildState();
    },
    [clearAutoBuildResumeTimer, pumpAutoBuildWorkers, syncAutoBuildState]
  );

  const dismissAutoBuildNotice = useCallback(() => {
    autoBuildNoticeRef.current = null;
    if (autoBuildJobsRef.current.size === 0) {
      autoBuildErrorJobsRef.current.clear();
    }
    syncAutoBuildState();
  }, [syncAutoBuildState]);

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
      autoBuildGlobalCancelRef.current = false;
      pumpAutoBuildWorkersRef.current();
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

  const retryAutoBuild = useCallback(
    (targetStoryId?: string) => {
      autoBuildGlobalCancelRef.current = false;
      autoBuildNoticeRef.current = null;
      if (targetStoryId) {
        clearAutoBuildResumeTimer(targetStoryId);
        autoBuildErrorJobsRef.current.delete(targetStoryId);
        autoBuildCancelledStoryIdsRef.current.delete(targetStoryId);
        for (const key of Array.from(autoBuild429RetryCountRef.current.keys())) {
          if (key.startsWith(`${targetStoryId}::`)) {
            autoBuild429RetryCountRef.current.delete(key);
          }
        }
      } else {
        clearAutoBuildResumeTimer();
        autoBuildErrorJobsRef.current.clear();
        autoBuildCancelledStoryIdsRef.current.clear();
        autoBuild429RetryCountRef.current.clear();
      }
      autoBuildServerCheckedAtRef.current = 0;
      pumpAutoBuildWorkers();
    },
    [clearAutoBuildResumeTimer, pumpAutoBuildWorkers]
  );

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
    restartStoryFromBeginning,
    forgetStoryHistory,
    reloadPlaybackHistoryFromStorage,
    selectTrack,
    togglePlayPause,
    togglePlayingStoryPlayPause,
    focusPlayingStory,
    stopAllPlayback,
    playActiveBlockWithDeviceTts,
    retryActiveBlock,
    stepTrack,
    stepBlock,
    seekToBlockAndTime,
    seekTo,
    skipSeconds,
    autoBuildState,
    setAutoBuildConcurrency,
    enqueueStoryAudioBuild,
    enqueueMultipleStoriesAudioBuild,
    retryFailedSegmentsOnly,
    regenerateStoryAudio,
    resetActiveAudioIfMatching,
    cancelAutoBuild,
    continueBuildOnMobileData,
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
