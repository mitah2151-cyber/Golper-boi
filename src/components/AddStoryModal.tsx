import {
  AlertCircle,
  CheckCircle2,
  Download,
  ImagePlus,
  Loader2,
  Lock,
  Play,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AmbienceKind,
  AudioStory,
  PrebuiltVoiceName,
  ScriptCharacterDirection,
  ScriptCue,
  SfxReference,
  SpeakerGender,
  StoryTrack,
} from '../data/madamTypes';
import {
  BUILTIN_STORIES,
  extractScriptMetadataAndBody,
  inferStoryDefaultVoice,
  isFemaleVoiceName,
  parseRawTextToTracks,
  resolveVoiceForSpeaker,
} from '../data/storiesRegistry';
import {
  type AutoBuildState,
  buildTrackSceneBlocks,
} from '../hooks/useAudioDramaPlayer';
import { createEphemeralAudioObjectUrl } from '../services/audioStorage';
import {
  previewVoiceSample,
  type ServerTtsProviderMode,
} from '../services/geminiTtsClient';
import {
  type CharacterVoiceLock,
  type EngineVoiceOption,
  ensureStoryVoiceLocks,
  fetchAvailableCartesiaVoices,
  GEMINI_ENGINE_VOICES,
  getVoicesForEngineByGender,
  isGeminiVoiceMatchingGender,
  loadVoiceLocksAsync,
  normalizeSpeakerLockKey,
  pickDeterministicVoiceForEngine,
  saveStoryVoiceLocks,
  type StoryVoiceLocks,
  VOICE_LOCK_ENGINE_LABELS,
  type VoiceLockEngine,
} from '../services/voiceLockService';
import {
  getStoryTheme,
  STORY_CATEGORIES,
  type StoryCategory,
} from '../utils/storyThemes';
import {
  autoMatchDirectorSfxForTrack,
  getCategoryLabelBn,
  getEpisodeSfxCap,
  getPlacementLabelBn,
  planDirectorSfxForTrack,
} from '../services/sfxDirector';
import { loadAudioPolishPrefs } from '../services/userLibraryService';
import { formatSfxDuration } from '../services/openverseSfxService';
import { EmotionDirectorEditor } from './EmotionDirectorEditor';
import { OpenverseSfxPicker } from './OpenverseSfxPicker';

interface AddStoryModalProps {
  isOpen: boolean;
  editingStory?: AudioStory | null;
  existingCustomStories: AudioStory[];
  byTrackId?: Map<string, number>;
  autoBuildState?: AutoBuildState;
  preferredTtsProvider?: ServerTtsProviderMode;
  onClose: () => void;
  onSaveNewStory: (story: AudioStory) => Promise<void>;
  onUpdateStory: (
    story: AudioStory,
    changedTrackIds?: string[]
  ) => Promise<void>;
  onAppendEpisodeToStory: (
    storyId: string,
    rawText: string,
    episodeTitle: string
  ) => Promise<void>;
  onGenerateTracks?: (
    story: AudioStory,
    trackIds: string[],
    forceRegenerate?: boolean
  ) => void;
  onRetryFailed?: (story: AudioStory) => void;
}

type StudioTab = 'script' | 'director' | 'sfx' | 'characters' | 'episodes';

const VOICE_OPTIONS: Array<{
  value: PrebuiltVoiceName;
  label: string;
  gender: SpeakerGender;
}> = [
  {
    value: 'Puck',
    label: 'Puck — তরুণ পুরুষ (স্বাভাবিক ও প্রাণবন্ত)',
    gender: 'male',
  },
  {
    value: 'Kore',
    label: 'Kore — নারী কণ্ঠ (দৃঢ় ও আবেগময়)',
    gender: 'female',
  },
  {
    value: 'Zephyr',
    label: 'Zephyr — কোমল নারী কণ্ঠ',
    gender: 'female',
  },
  {
    value: 'Charon',
    label: 'Charon — গম্ভীর ও পরিণত পুরুষ কণ্ঠ',
    gender: 'male',
  },
  {
    value: 'Fenrir',
    label: 'Fenrir — বন্ধুসুলভ তরুণ পুরুষ কণ্ঠ',
    gender: 'male',
  },
];

const AMBIENCE_OPTIONS: Array<{ value: AmbienceKind; label: string }> = [
  { value: 'hotel_night', label: 'রাতের নীরবতা' },
  { value: 'shore_dusk', label: 'সমুদ্র সৈকত' },
  { value: 'classroom', label: 'শান্ত কক্ষ' },
  { value: 'midnight_sea', label: 'গভীর রাত্রি' },
];

function serializeTrackCuesToText(track: StoryTrack): string {
  return track.cues
    .map((cue) => {
      if (
        cue.isNarration &&
        (cue.speaker === 'কথক' || cue.speaker === 'কথক (নারী)')
      ) {
        return cue.text;
      }
      return `[${cue.speaker} - ${cue.delivery}]: ${cue.text}`;
    })
    .join('\n');
}

function rebuildTrackCues(
  storyId: string,
  track: StoryTrack,
  rawText: string,
  voice: PrebuiltVoiceName,
  ambience: AmbienceKind
): StoryTrack {
  const parsed = parseRawTextToTracks(
    storyId,
    rawText,
    voice,
    ambience,
    track.number
  );
  const first = parsed[0];
  if (!first) return track;

  const cues: ScriptCue[] = parsed.flatMap((t) => t.cues);
  const totalChars = cues.reduce((sum, c) => sum + c.text.length, 0);
  return {
    ...track,
    ambience,
    estimatedSeconds: Math.max(
      25,
      Math.round(totalChars / 13.5 + cues.length * 0.4)
    ),
    cues,
  };
}

function extractSpeakersFromTracks(tracks: StoryTrack[]): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const tr of tracks) {
    for (const cue of tr.cues) {
      const sp = cue.speaker.trim();
      if (sp && !seen.has(sp)) {
        seen.add(sp);
        ordered.push(sp);
      }
    }
  }
  return ordered;
}

const LOCK_ENGINES_ORDER: VoiceLockEngine[] = [
  'gemini',
  'cartesia',
  'gemini_25_flash',
  'gemini_25_pro',
];

async function compressCoverImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('অনুগ্রহ করে একটি বৈধ ছবি ফাইল বাছুন।');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('ছবিটি পড়া যায়নি।'));
      el.src = objectUrl;
    });
    const maxDim = 640;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('ছবি প্রক্রিয়াকরণ সম্ভব হয়নি।');
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function AddStoryModal({
  isOpen,
  editingStory = null,
  existingCustomStories,
  byTrackId,
  autoBuildState,
  preferredTtsProvider = 'auto',
  onClose,
  onSaveNewStory,
  onUpdateStory,
  onAppendEpisodeToStory,
  onGenerateTracks,
  onRetryFailed,
}: AddStoryModalProps) {
  const isEditMode = Boolean(editingStory);
  const isBuiltInEdit = Boolean(editingStory?.isBuiltIn);

  const [studioTab, setStudioTab] = useState<StudioTab>('characters');
  const [mode, setMode] = useState<'new' | 'append'>('new');
  const [targetStoryId, setTargetStoryId] = useState<string>(
    existingCustomStories[0]?.id ?? ''
  );
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<StoryCategory>('drama');
  const [episodeTitle, setEpisodeTitle] = useState('');
  const [voice, setVoice] = useState<PrebuiltVoiceName>('Puck');
  const [voiceManuallySet, setVoiceManuallySet] = useState(false);
  const [ambience, setAmbience] = useState<AmbienceKind>('hotel_night');
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [rawText, setRawText] = useState('');

  // Edit / Studio mode state
  const [editableTracks, setEditableTracks] = useState<StoryTrack[]>([]);
  const [selectedTrackIdx, setSelectedTrackIdx] = useState(0);
  const [trackOriginalTexts, setTrackOriginalTexts] = useState<
    Map<string, string>
  >(new Map());
  const [trackDraftTexts, setTrackDraftTexts] = useState<Map<string, string>>(
    new Map()
  );
  const [characterDrafts, setCharacterDrafts] = useState<
    ScriptCharacterDirection[]
  >([]);
  const [charactersChanged, setCharactersChanged] = useState(false);

  // Per-story, per-character, per-engine Voice Lock state
  const [voiceLocksDraft, setVoiceLocksDraft] = useState<StoryVoiceLocks>({});
  const [originalVoiceLocks, setOriginalVoiceLocks] = useState<StoryVoiceLocks>(
    {}
  );
  const [cartesiaVoices, setCartesiaVoices] = useState<EngineVoiceOption[]>([]);
  const [previewEngine, setPreviewEngine] = useState<VoiceLockEngine>('gemini');
  const [pendingSavePayload, setPendingSavePayload] = useState<{
    updatedStory: AudioStory;
    changedTrackIds: string[];
    nextLocks: StoryVoiceLocks;
    changedSpeakerCount: number;
  } | null>(null);

  // Ephemeral Voice Preview state
  const [previewingSpeaker, setPreviewingSpeaker] = useState<string | null>(
    null
  );
  const [previewStatus, setPreviewStatus] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [sfxAttachNotice, setSfxAttachNotice] = useState<string | null>(null);
  const [directorBusy, setDirectorBusy] = useState(false);
  const [directorProgress, setDirectorProgress] = useState<string | null>(null);

  const stopPreviewAudio = () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.onended = null;
      previewAudioRef.current.onerror = null;
      previewAudioRef.current.pause();
      previewAudioRef.current.removeAttribute('src');
      previewAudioRef.current.load();
    }
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewingSpeaker(null);
  };

  useEffect(() => {
    return () => {
      stopPreviewAudio();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopPreviewAudio();
      return;
    }
    setFormError(null);
    setCoverError(null);
    setPreviewError(null);
    setPreviewStatus(null);
    setCharactersChanged(false);
    setPendingSavePayload(null);

    const mappedPreviewEngine: VoiceLockEngine =
      preferredTtsProvider === 'cartesia'
        ? 'cartesia'
        : preferredTtsProvider === 'gemini_25_flash'
          ? 'gemini_25_flash'
          : preferredTtsProvider === 'gemini_25_pro'
            ? 'gemini_25_pro'
            : 'gemini';
    setPreviewEngine(mappedPreviewEngine);

    if (editingStory) {
      const theme = getStoryTheme(editingStory);
      setTitle(editingStory.title);
      setAuthor(editingStory.author);
      setDescription(editingStory.description ?? theme.descriptionBn);
      setCategory(theme.category);
      setVoice(inferStoryDefaultVoice(editingStory));
      setVoiceManuallySet(true);
      setAmbience(editingStory.tracks[0]?.ambience ?? 'hotel_night');
      setCoverImage(editingStory.coverImage ?? null);
      setEditableTracks(editingStory.tracks);
      setSelectedTrackIdx(0);
      setStudioTab('script');

      const textMap = new Map<string, string>();
      for (const tr of editingStory.tracks) {
        textMap.set(tr.id, serializeTrackCuesToText(tr));
      }
      setTrackOriginalTexts(new Map(textMap));
      setTrackDraftTexts(textMap);

      const speakers = extractSpeakersFromTracks(editingStory.tracks);
      const effectiveVoice = inferStoryDefaultVoice(editingStory);
      const dirMap = new Map<string, ScriptCharacterDirection>(
        (editingStory.characterDirections ?? []).map((d) => [d.speaker, d])
      );

      // Hydrate persistent voice locks and live Cartesia voices (if configured/online)
      const initialLocks = ensureStoryVoiceLocks(editingStory);
      setVoiceLocksDraft(initialLocks);
      setOriginalVoiceLocks(JSON.parse(JSON.stringify(initialLocks)) as StoryVoiceLocks);

      setCharacterDrafts(
        speakers.map((sp) => {
          const lockKey = normalizeSpeakerLockKey(sp);
          const locked = initialLocks[lockKey];
          const existing = dirMap.get(sp);
          const resolved = resolveVoiceForSpeaker(
            sp,
            effectiveVoice,
            undefined,
            editingStory.characterDirections,
            editingStory.id
          );
          const g =
            locked?.gender ??
            existing?.gender ??
            resolved.gender ??
            (isFemaleVoiceName(resolved.prebuiltVoice) ? 'female' : 'male');
          const v =
            (locked?.lockedByEngine.gemini as PrebuiltVoiceName | undefined) ??
            existing?.prebuiltVoice ??
            resolved.prebuiltVoice;
          return {
            speaker: sp,
            gender: g,
            prebuiltVoice: v,
            direction: existing?.direction ?? resolved.styleDirective,
          };
        })
      );

      let cancelled = false;
      void (async () => {
        await loadVoiceLocksAsync();
        const remoteCartesia = await fetchAvailableCartesiaVoices();
        if (cancelled) return;
        if (remoteCartesia.length > 0) {
          setCartesiaVoices(remoteCartesia);
          const ensured = ensureStoryVoiceLocks(editingStory, remoteCartesia);
          setVoiceLocksDraft(ensured);
          setOriginalVoiceLocks(
            JSON.parse(JSON.stringify(ensured)) as StoryVoiceLocks
          );
        }
      })();

      return () => {
        cancelled = true;
      };
    } else {
      setMode('new');
      setTargetStoryId(existingCustomStories[0]?.id ?? '');
      setTitle('');
      setAuthor('');
      setDescription('');
      setCategory('drama');
      setEpisodeTitle('');
      setVoice('Puck');
      setVoiceManuallySet(false);
      setAmbience('hotel_night');
      setCoverImage(null);
      setRawText('');
      setCharacterDrafts([]);
      setVoiceLocksDraft({});
      setOriginalVoiceLocks({});
    }
  }, [editingStory, existingCustomStories, isOpen, preferredTtsProvider]);

  const selectedTrack = useMemo(
    () => editableTracks[selectedTrackIdx] ?? editableTracks[0] ?? null,
    [editableTracks, selectedTrackIdx]
  );

  if (!isOpen) return null;

  const handleVoicePreview = async (
    profile: ScriptCharacterDirection,
    engineOverride?: VoiceLockEngine
  ) => {
    const activeEngine = engineOverride ?? previewEngine;
    const previewKey = `${profile.speaker}::${activeEngine}`;
    if (previewingSpeaker === previewKey) {
      stopPreviewAudio();
      setPreviewStatus(null);
      return;
    }
    stopPreviewAudio();
    setPreviewError(null);
    const engineLabel = VOICE_LOCK_ENGINE_LABELS[activeEngine];
    setPreviewStatus(`${profile.speaker} এর কণ্ঠ প্রিভিউ তৈরি হচ্ছে (${engineLabel})...`);
    setPreviewingSpeaker(previewKey);

    try {
      const lockKey = normalizeSpeakerLockKey(profile.speaker);
      const lock = voiceLocksDraft[lockKey];
      const gender = lock?.gender ?? profile.gender ?? 'male';
      const lockedVoices = lock?.lockedByEngine ?? {};
      const geminiVoice =
        (isGeminiVoiceMatchingGender(lockedVoices.gemini, gender)
          ? (lockedVoices.gemini as PrebuiltVoiceName)
          : undefined) ??
        profile.prebuiltVoice ??
        voice;

      const sampleText = `নমস্কার, আমি ${profile.speaker}। এটি গল্পের বই স্টুডিও থেকে একটি অস্থায়ী কণ্ঠ প্রিভিউ।`;
      const result = await previewVoiceSample({
        text: sampleText,
        voiceName:
          activeEngine === 'gemini_25_flash' &&
          lockedVoices.gemini_25_flash
            ? lockedVoices.gemini_25_flash
            : activeEngine === 'gemini_25_pro' && lockedVoices.gemini_25_pro
              ? lockedVoices.gemini_25_pro
              : geminiVoice,
        gender,
        style: profile.direction || 'Natural expressive Bengali voice',
        preferredTtsProvider: activeEngine,
        targetLanguageCode: 'bn-BD',
        engineVoices: lockedVoices,
      });
      const url = createEphemeralAudioObjectUrl(
        result.audioBase64,
        result.mimeType
      );
      previewUrlRef.current = url;
      if (!previewAudioRef.current) {
        previewAudioRef.current = new Audio();
      }
      const audio = previewAudioRef.current;
      audio.src = url;
      audio.onended = () => {
        stopPreviewAudio();
        setPreviewStatus(null);
      };
      audio.onerror = () => {
        stopPreviewAudio();
        setPreviewError('প্রিভিউ অডিও চালানো যায়নি।');
      };
      setPreviewStatus(
        `${profile.speaker} প্রিভিউ চলছে (${engineLabel} · অস্থায়ী, সেভ হয়নি)`
      );
      await audio.play();
    } catch (err) {
      stopPreviewAudio();
      setPreviewStatus(null);
      setPreviewError(
        err instanceof Error
          ? err.message
          : 'কণ্ঠ প্রিভিউ তৈরি করা যায়নি।'
      );
    }
  };

  const handleUpdateCharacterField = (
    idx: number,
    patch: Partial<ScriptCharacterDirection>
  ) => {
    setCharactersChanged(true);
    const targetRow = characterDrafts[idx];
    setCharacterDrafts((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
    if (!targetRow) return;
    const lockKey = normalizeSpeakerLockKey(targetRow.speaker);
    if (patch.gender || patch.prebuiltVoice) {
      setVoiceLocksDraft((prev) => {
        const existing: CharacterVoiceLock = prev[lockKey] ?? {
          speaker: targetRow.speaker,
          gender: targetRow.gender ?? 'male',
          lockedByEngine: {},
          updatedAt: new Date().toISOString(),
        };
        const nextGender = patch.gender ?? existing.gender;
        const nextEngines = { ...existing.lockedByEngine };
        if (patch.gender && patch.gender !== existing.gender) {
          // Ensure every locked engine switches to a valid voice of the new gender
          const seed = `${editingStory?.id ?? 'story'}::${lockKey}`;
          if (!isGeminiVoiceMatchingGender(nextEngines.gemini, nextGender)) {
            nextEngines.gemini = pickDeterministicVoiceForEngine(
              'gemini',
              nextGender,
              seed
            );
          }
          if (
            !isGeminiVoiceMatchingGender(
              nextEngines.gemini_25_flash,
              nextGender
            )
          ) {
            nextEngines.gemini_25_flash = nextEngines.gemini;
          }
          if (
            !isGeminiVoiceMatchingGender(nextEngines.gemini_25_pro, nextGender)
          ) {
            nextEngines.gemini_25_pro = nextEngines.gemini;
          }
          if (cartesiaVoices.length > 0) {
            nextEngines.cartesia = pickDeterministicVoiceForEngine(
              'cartesia',
              nextGender,
              seed,
              cartesiaVoices
            );
          } else {
            delete nextEngines.cartesia;
          }
        }
        if (
          patch.prebuiltVoice &&
          isGeminiVoiceMatchingGender(patch.prebuiltVoice, nextGender)
        ) {
          nextEngines.gemini = patch.prebuiltVoice;
        }
        return {
          ...prev,
          [lockKey]: {
            ...existing,
            speaker: targetRow.speaker,
            gender: nextGender,
            lockedByEngine: nextEngines,
            updatedAt: new Date().toISOString(),
          },
        };
      });
    }
  };

  const handleUpdateEngineVoiceLock = (
    idx: number,
    engine: VoiceLockEngine,
    voiceId: string
  ) => {
    const targetRow = characterDrafts[idx];
    if (!targetRow) return;
    const lockKey = normalizeSpeakerLockKey(targetRow.speaker);
    setCharactersChanged(true);
    setVoiceLocksDraft((prev) => {
      const existing: CharacterVoiceLock = prev[lockKey] ?? {
        speaker: targetRow.speaker,
        gender: targetRow.gender ?? 'male',
        lockedByEngine: {},
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        [lockKey]: {
          ...existing,
          speaker: targetRow.speaker,
          lockedByEngine: {
            ...existing.lockedByEngine,
            [engine]: voiceId,
          },
          updatedAt: new Date().toISOString(),
        },
      };
    });
    if (engine === 'gemini') {
      setCharacterDrafts((prev) =>
        prev.map((row, i) =>
          i === idx
            ? { ...row, prebuiltVoice: voiceId as PrebuiltVoiceName }
            : row
        )
      );
    }
  };

  const handleCoverFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressCoverImageFile(file);
      setCoverImage(dataUrl);
      setCoverError(null);
    } catch (err) {
      setCoverError(
        err instanceof Error ? err.message : 'কভার ছবি যোগ করা যায়নি।'
      );
    }
  };

  const countChangedLockedSpeakers = (
    before: StoryVoiceLocks,
    after: StoryVoiceLocks
  ): number => {
    let changed = 0;
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    for (const k of keys) {
      const a = before[k];
      const b = after[k];
      if (!a || !b) continue;
      if (a.gender !== b.gender) {
        changed++;
        continue;
      }
      const engineDiff = LOCK_ENGINES_ORDER.some(
        (eng) => (a.lockedByEngine[eng] ?? '') !== (b.lockedByEngine[eng] ?? '')
      );
      if (engineDiff) changed++;
    }
    return changed;
  };

  const finalizeStoryUpdate = async (
    updatedStory: AudioStory,
    changedTrackIds: string[],
    nextLocks: StoryVoiceLocks,
    regenerateExistingAudio: boolean
  ) => {
    setSaving(true);
    try {
      saveStoryVoiceLocks(updatedStory.id, nextLocks);
      if (regenerateExistingAudio) {
        // Regenerate all tracks so old audio matches the newly locked voice(s)
        await onUpdateStory(
          updatedStory,
          updatedStory.tracks.map((t) => t.id)
        );
      } else {
        await onUpdateStory(updatedStory, changedTrackIds);
      }
      setPendingSavePayload(null);
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'গল্প হালনাগাদ করা যায়নি।'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const content = await file.text();
      if (isEditMode && selectedTrack && !isBuiltInEdit) {
        setTrackDraftTexts((prev) => {
          const next = new Map(prev);
          next.set(selectedTrack.id, content);
          return next;
        });
      } else {
        setRawText(content);
        if (mode === 'new') {
          const meta = extractScriptMetadataAndBody(content);
          if (!title.trim()) {
            setTitle(meta.title || file.name.replace(/\.[^/.]+$/, ''));
          }
          if (!author.trim() && meta.author) {
            setAuthor(meta.author);
          }
          if (meta.suggestedDefaultVoice) {
            setVoice(meta.suggestedDefaultVoice);
            setVoiceManuallySet(false);
          }
        }
      }
      setFormError(null);
    } catch {
      setFormError('ফাইলটি পড়া যায়নি। অনুগ্রহ করে .txt ফাইল নির্বাচন করুন।');
    }
  };

  const handleRemoveTrackInEdit = (idx: number) => {
    if (editableTracks.length <= 1) {
      setFormError(
        'গল্পে অন্তত একটি পর্ব থাকতে হবে। সম্পূর্ণ গল্প মুছতে লাইব্রেরি থেকে মুছুন।'
      );
      return;
    }
    const nextTracks = editableTracks
      .filter((_, i) => i !== idx)
      .map((tr, newIdx) => ({ ...tr, number: newIdx + 1 }));
    setEditableTracks(nextTracks);
    setSelectedTrackIdx((prev) =>
      Math.max(0, Math.min(nextTracks.length - 1, prev))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (isEditMode && editingStory) {
      if (!title.trim()) {
        setFormError('গল্পের নাম লিখুন।');
        return;
      }
      setSaving(true);
      try {
        const changedTrackIds: string[] = [];
        const finalTracks: StoryTrack[] = editableTracks.map((tr, idx) => {
          const draft = (trackDraftTexts.get(tr.id) ?? '').trim();
          const orig = (trackOriginalTexts.get(tr.id) ?? '').trim();
          const baseTrack = { ...tr, number: idx + 1 };
          if (!draft) return baseTrack;
          if (draft !== orig) {
            changedTrackIds.push(tr.id);
            return rebuildTrackCues(
              editingStory.id,
              baseTrack,
              draft,
              voice,
              tr.ambience
            );
          }
          return baseTrack;
        });

        const updated: AudioStory = {
          ...editingStory,
          title: title.trim(),
          author: author.trim() || 'অজানা লেখক',
          description: description.trim() || editingStory.description,
          category,
          coverImage: coverImage ?? undefined,
          subtitle: `${finalTracks.length} পর্বের অডিওবুক`,
          defaultVoice: voice,
          characterDirections:
            characterDrafts.length > 0
              ? characterDrafts
              : editingStory.characterDirections,
          tracks: finalTracks,
        };

        const changedSpeakerCount = countChangedLockedSpeakers(
          originalVoiceLocks,
          voiceLocksDraft
        );
        const totalCachedAudio = finalTracks.reduce(
          (sum, tr) => sum + (byTrackId?.get(tr.id) ?? 0),
          0
        );

        // Prompt user in-app if any locked voice changed for a story with existing audio
        if (changedSpeakerCount > 0 && totalCachedAudio > 0) {
          setSaving(false);
          setPendingSavePayload({
            updatedStory: updated,
            changedTrackIds,
            nextLocks: voiceLocksDraft,
            changedSpeakerCount,
          });
          return;
        }

        await finalizeStoryUpdate(
          updated,
          changedTrackIds,
          voiceLocksDraft,
          false
        );
      } catch (err) {
        setFormError(
          err instanceof Error ? err.message : 'গল্প হালনাগাদ করা যায়নি।'
        );
        setSaving(false);
      }
      return;
    }

    if (!rawText.trim()) {
      setFormError(
        'অডিও তৈরির জন্য গল্পের লেখা পেস্ট করুন বা .txt ফাইল আপলোড করুন।'
      );
      return;
    }

    setSaving(true);
    try {
      if (mode === 'append' && existingCustomStories.length > 0) {
        const chosenId = targetStoryId || existingCustomStories[0].id;
        await onAppendEpisodeToStory(
          chosenId,
          rawText,
          episodeTitle.trim() || 'নতুন পর্ব'
        );
      } else {
        if (!title.trim()) {
          setFormError('গল্পের নাম লিখুন।');
          setSaving(false);
          return;
        }
        const storyId = `story-${Date.now().toString(36)}`;
        const meta = extractScriptMetadataAndBody(rawText);
        const resolvedDefaultVoice =
          !voiceManuallySet &&
          voice === 'Puck' &&
          meta.suggestedDefaultVoice &&
          isFemaleVoiceName(meta.suggestedDefaultVoice)
            ? meta.suggestedDefaultVoice
            : voice;
        const tracks = parseRawTextToTracks(
          storyId,
          rawText,
          resolvedDefaultVoice,
          ambience,
          1
        );
        if (tracks.length === 0) {
          setFormError('গল্প থেকে কোনো পর্ব তৈরি করা যায়নি।');
          setSaving(false);
          return;
        }
        if (tracks.length === 1 && episodeTitle.trim()) {
          tracks[0].title = episodeTitle.trim();
        }
        const newStory: AudioStory = {
          id: storyId,
          title: title.trim(),
          author: author.trim() || 'অজানা লেখক',
          description: description.trim() || undefined,
          category,
          coverImage: coverImage ?? undefined,
          subtitle: `${tracks.length} পর্বের অডিওবুক`,
          defaultVoice: resolvedDefaultVoice,
          characterDirections:
            meta.characterDirections.length > 0
              ? meta.characterDirections
              : undefined,
          isBuiltIn: false,
          createdAt: new Date().toISOString(),
          tracks,
        };
        await onSaveNewStory(newStory);
      }
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'গল্প সংরক্ষণ করা যায়নি।'
      );
    } finally {
      setSaving(false);
    }
  };

  const activeFailedForStory = editingStory
    ? (autoBuildState?.errorJobs?.find((j) => j.storyId === editingStory.id)
        ?.failedSegments ??
      autoBuildState?.activeJobs?.find((j) => j.storyId === editingStory.id)
        ?.failedSegments ??
      (autoBuildState?.storyId === editingStory.id
        ? autoBuildState.failedSegments
        : []))
    : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-story-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="gb-card-elevated flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl text-[var(--gb-text)] sm:rounded-3xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[var(--gb-border)] px-5 py-4 sm:px-6">
          <div>
            <h2 id="add-story-title" className="font-serif text-xl font-bold">
              {isEditMode
                ? `অডিও ড্রামা স্টুডিও — ${editingStory?.title}`
                : 'নতুন অডিও গল্প যোগ করুন'}
            </h2>
            {isEditMode && (
              <p className="text-[11px] text-[var(--gb-text-muted)]">
                চরিত্রভিত্তিক কণ্ঠ, ভয়েস প্রিভিউ (অস্থায়ী) ও পর্বভিত্তিক অফলাইন অডিও তৈরি
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              stopPreviewAudio();
              onClose();
            }}
            aria-label="বন্ধ করুন"
            className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Studio Sub-tabs in Edit Mode */}
        {isEditMode && (
          <div className="flex gap-1.5 overflow-x-auto border-b border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-5 py-2.5 sm:px-6">
            {(
              [
                { id: 'characters', label: 'চরিত্র ও ভয়েস' },
                { id: 'director', label: 'ডিরেক্টর ও আবেগ' },
                { id: 'episodes', label: 'পর্ব ও জেনারেট' },
                { id: 'sfx', label: 'SFX সাউন্ড' },
                {
                  id: 'script',
                  label: 'স্ক্রিপ্ট পরিবর্তন',
                },
              ] as Array<{ id: StudioTab; label: string }>
            ).map((tab) => {
              const active = studioTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStudioTab(tab.id)}
                  className={`gb-btn-press min-h-[36px] cursor-pointer whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-bold ${
                    active
                      ? 'bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                      : 'text-[var(--gb-text-secondary)] hover:bg-[var(--gb-surface)] hover:text-[var(--gb-text)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Scrollable Body */}
        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 text-sm sm:px-6">
            {/* CREATE MODE: New vs Append */}
            {!isEditMode && existingCustomStories.length > 0 && (
              <div className="flex flex-wrap gap-2 border-b border-[var(--gb-border)] pb-4">
                <button
                  type="button"
                  onClick={() => setMode('new')}
                  className={`gb-btn-press min-h-[40px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-bold ${
                    mode === 'new'
                      ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                      : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                  }`}
                >
                  সম্পূর্ণ নতুন গল্প
                </button>
                <button
                  type="button"
                  onClick={() => setMode('append')}
                  className={`gb-btn-press min-h-[40px] cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-bold ${
                    mode === 'append'
                      ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                      : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                  }`}
                >
                  পুরোনো গল্পে পর্ব যোগ করুন
                </button>
              </div>
            )}

            {/* EDIT MODE TAB 1: CHARACTER PROFILES & PER-ENGINE VOICE LOCK */}
            {isEditMode && studioTab === 'characters' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[var(--gb-text-secondary)]">
                    <Users className="h-4 w-4 text-[var(--gb-accent)]" />
                    <span>
                      {characterDrafts.length}টি চরিত্র · সব পর্বে গলা লক থাকবে
                    </span>
                  </div>
                  <select
                    aria-label="প্রিভিউ ইঞ্জিন"
                    value={previewEngine}
                    onChange={(e) =>
                      setPreviewEngine(e.target.value as VoiceLockEngine)
                    }
                    className="rounded-lg border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-2 py-1 text-[11px] font-semibold text-[var(--gb-text)]"
                  >
                    {LOCK_ENGINES_ORDER.map((eng) => (
                      <option key={eng} value={eng}>
                        শুনুন: {VOICE_LOCK_ENGINE_LABELS[eng]}
                      </option>
                    ))}
                  </select>
                </div>

                {previewStatus && (
                  <p className="rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3.5 py-2 text-xs font-medium text-[var(--gb-text-secondary)]">
                    {previewStatus}
                  </p>
                )}
                {previewError && (
                  <p className="rounded-xl border border-[var(--gb-danger)]/50 bg-[var(--gb-danger-soft)] px-3.5 py-2 text-xs font-medium text-[var(--gb-danger)]">
                    {previewError}
                  </p>
                )}

                <div className="space-y-3">
                  {characterDrafts.map((profile, idx) => {
                    const lockKey = normalizeSpeakerLockKey(profile.speaker);
                    const lock = voiceLocksDraft[lockKey];
                    const charGender: SpeakerGender =
                      lock?.gender ?? profile.gender ?? 'male';
                    const lockedEngines = lock?.lockedByEngine ?? {};
                    const isPreviewing =
                      previewingSpeaker ===
                      `${profile.speaker}::${previewEngine}`;
                    const geminiOpts = getVoicesForEngineByGender(
                      'gemini',
                      charGender
                    );
                    const cartesiaOpts = getVoicesForEngineByGender(
                      'cartesia',
                      charGender,
                      cartesiaVoices
                    );
                    const hasUnknownLockedCartesia =
                      Boolean(lockedEngines.cartesia) &&
                      !cartesiaOpts.some((v) => v.id === lockedEngines.cartesia);

                    return (
                      <div
                        key={profile.speaker}
                        className="rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <p className="font-serif text-base font-bold text-[var(--gb-text)]">
                              {profile.speaker}
                            </p>
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--gb-accent)]">
                              <Lock className="h-3 w-3" />
                              <span>গলা লকড</span>
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              void handleVoicePreview(profile, previewEngine)
                            }
                            className={`gb-btn-press inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold ${
                              isPreviewing
                                ? 'border-[var(--gb-danger)] bg-[var(--gb-danger-soft)] text-[var(--gb-danger)]'
                                : 'border-[var(--gb-accent)]/60 bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                            }`}
                          >
                            {isPreviewing ? (
                              <>
                                <Square className="h-3 w-3 fill-current" />
                                <span>থামান</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3 w-3 fill-current" />
                                <span>কণ্ঠ শুনুন</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-[var(--gb-text-muted)]">
                              লিঙ্গ (সব ইঞ্জিনে একই থাকবে)
                            </label>
                            <select
                              value={charGender}
                              onChange={(e) =>
                                handleUpdateCharacterField(idx, {
                                  gender: e.target.value as SpeakerGender,
                                })
                              }
                              className="mt-1 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-2.5 py-2 text-xs text-[var(--gb-text)]"
                            >
                              <option value="male">পুরুষ</option>
                              <option value="female">নারী</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[var(--gb-text-muted)]">
                              কণ্ঠের ধরন / নির্দেশনা
                            </label>
                            <input
                              type="text"
                              value={profile.direction}
                              onChange={(e) =>
                                handleUpdateCharacterField(idx, {
                                  direction: e.target.value,
                                })
                              }
                              placeholder="যেমন: শান্ত, গম্ভীর ও স্পষ্ট"
                              className="mt-1 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-2.5 py-2 text-xs text-[var(--gb-text)]"
                            />
                          </div>
                        </div>

                        <div className="mt-3 grid gap-2.5 border-t border-[var(--gb-border)] pt-3 sm:grid-cols-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-[var(--gb-text-muted)]">
                              Gemini 3.8
                            </label>
                            <select
                              value={lockedEngines.gemini ?? geminiOpts[0]?.id ?? ''}
                              onChange={(e) =>
                                handleUpdateEngineVoiceLock(
                                  idx,
                                  'gemini',
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-2.5 py-2 text-xs text-[var(--gb-text)]"
                            >
                              {geminiOpts.map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[var(--gb-text-muted)]">
                              Cartesia Sonic
                            </label>
                            {cartesiaOpts.length > 0 || hasUnknownLockedCartesia ? (
                              <select
                                value={lockedEngines.cartesia ?? ''}
                                onChange={(e) =>
                                  handleUpdateEngineVoiceLock(
                                    idx,
                                    'cartesia',
                                    e.target.value
                                  )
                                }
                                className="mt-1 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-2.5 py-2 text-xs text-[var(--gb-text)]"
                              >
                                <option value="">স্বয়ংক্রিয় (একই লিঙ্গ)</option>
                                {hasUnknownLockedCartesia &&
                                  lockedEngines.cartesia && (
                                    <option value={lockedEngines.cartesia}>
                                      লকড ID: {lockedEngines.cartesia.slice(0, 10)}…
                                    </option>
                                  )}
                                {cartesiaOpts.map((v) => (
                                  <option key={v.id} value={v.id}>
                                    {v.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <p className="mt-1 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-2.5 py-2 text-[11px] text-[var(--gb-text-muted)]">
                                অনলাইন হলে Cartesia কণ্ঠ লোড হবে
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[var(--gb-text-muted)]">
                              Gemini 2.5 Flash
                            </label>
                            <select
                              value={
                                lockedEngines.gemini_25_flash ??
                                lockedEngines.gemini ??
                                geminiOpts[0]?.id ??
                                ''
                              }
                              onChange={(e) =>
                                handleUpdateEngineVoiceLock(
                                  idx,
                                  'gemini_25_flash',
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-2.5 py-2 text-xs text-[var(--gb-text)]"
                            >
                              {GEMINI_ENGINE_VOICES.filter(
                                (v) => v.gender === charGender
                              ).map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* EDIT MODE TAB 2: EPISODE GENERATION MANAGEMENT */}
            {isEditMode && studioTab === 'episodes' && editingStory && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-3.5 text-xs">
                  <div>
                    <p className="font-bold text-[var(--gb-text)]">
                      অফলাইন স্টোরেজ নীতি: শুধু Gemini 3.8, Cartesia ও Gemini 2.5
                    </p>
                    <p className="text-[11px] text-[var(--gb-text-muted)]">
                      ইতিমধ্যে তৈরি হওয়া সফল অংশগুলো রক্ষা করে শুধু বাকি বা ব্যর্থ অংশ তৈরি হবে।
                    </p>
                  </div>
                  {activeFailedForStory.length > 0 && onRetryFailed && (
                    <button
                      type="button"
                      onClick={() => onRetryFailed(editingStory)}
                      className="gb-btn-press inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--gb-danger)] px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>
                        ব্যর্থ অংশ চেষ্টা ({activeFailedForStory.length})
                      </span>
                    </button>
                  )}
                </div>

                <div className="divide-y divide-[var(--gb-border)] overflow-hidden rounded-2xl border border-[var(--gb-border)]">
                  {editableTracks.map((tr) => {
                    const effectiveVoice = inferStoryDefaultVoice(editingStory);
                    const totalBlk = buildTrackSceneBlocks(
                      tr,
                      effectiveVoice,
                      characterDrafts
                    ).length;
                    const cachedBlk = Math.min(
                      totalBlk,
                      byTrackId?.get(tr.id) ?? 0
                    );
                    const pct =
                      totalBlk > 0
                        ? Math.round((cachedBlk / totalBlk) * 100)
                        : 0;
                    const isReady = totalBlk > 0 && cachedBlk >= totalBlk;
                    const failedHere = activeFailedForStory.filter(
                      (f) => f.trackId === tr.id
                    );
                    return (
                      <div
                        key={tr.id}
                        className="flex flex-wrap items-center justify-between gap-3 bg-[var(--gb-surface)] px-4 py-3 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-bold text-[var(--gb-text)]">
                              {tr.number}. {tr.title}
                            </p>
                            {isReady ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--gb-success)]" />
                            ) : failedHere.length > 0 ? (
                              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--gb-danger)]" />
                            ) : null}
                          </div>
                          <div className="mt-1.5 flex items-center gap-2.5">
                            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-[var(--gb-border)]">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: isReady
                                    ? 'var(--gb-success)'
                                    : 'var(--gb-accent)',
                                }}
                              />
                            </div>
                            <span className="text-[11px] text-[var(--gb-text-muted)] tabular-nums">
                              {cachedBlk}/{totalBlk} অংশ ({pct}%)
                            </span>
                          </div>
                          {failedHere.length > 0 && (
                            <p className="mt-1 text-[11px] text-[var(--gb-danger)]">
                              {failedHere[0].error}
                            </p>
                          )}
                        </div>

                        {onGenerateTracks && (
                          <div className="flex items-center gap-1.5">
                            {!isReady && (
                              <button
                                type="button"
                                onClick={() =>
                                  onGenerateTracks(editingStory, [tr.id], false)
                                }
                                className="gb-btn-press inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-[var(--gb-accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--gb-accent)]"
                              >
                                <Download className="h-3 w-3" />
                                <span>বাকি তৈরি</span>
                              </button>
                            )}
                            {cachedBlk > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  onGenerateTracks(editingStory, [tr.id], true)
                                }
                                className="gb-btn-press inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-2.5 py-1 text-[11px] font-semibold text-[var(--gb-text)]"
                              >
                                <RefreshCw className="h-3 w-3" />
                                <span>রিজেনারেট</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* EDIT MODE TAB 3: OPENVERSE SFX METADATA REFERENCES */}
            {/* EDIT MODE TAB: EMOTION DIRECTOR (LINE-BY-LINE EMOTION EDITOR) */}
            {isEditMode && studioTab === 'director' && selectedTrack && editingStory && (
              <EmotionDirectorEditor
                track={selectedTrack}
                tracks={editableTracks}
                selectedTrackIdx={selectedTrackIdx}
                onSelectTrackIdx={setSelectedTrackIdx}
                characters={characterDrafts}
                isBuiltIn={isBuiltInEdit}
                onUpdateTrackCues={(trackId, nextCues) => {
                  setEditableTracks((prev) =>
                    prev.map((tr) =>
                      tr.id === trackId ? { ...tr, cues: nextCues } : tr
                    )
                  );
                }}
                onUpdateCharacters={(nextChars) => {
                  setCharacterDrafts(nextChars);
                  setCharactersChanged(true);
                }}
                onSaveAndRegenerate={async (trackId) => {
                  const updatedStory: AudioStory = {
                    ...editingStory,
                    title: title.trim() || editingStory.title,
                    author: author.trim() || editingStory.author || 'অজানা লেখক',
                    description: description.trim() || editingStory.description,
                    category,
                    coverImage: coverImage ?? undefined,
                    subtitle: `${editableTracks.length} পর্বের অডিওবুক`,
                    defaultVoice: voice,
                    characterDirections:
                      characterDrafts.length > 0
                        ? characterDrafts
                        : editingStory.characterDirections,
                    tracks: editableTracks.map((tr, idx) => ({
                      ...tr,
                      number: idx + 1,
                    })),
                  };
                  await finalizeStoryUpdate(
                    updatedStory,
                    [trackId],
                    voiceLocksDraft,
                    false
                  );
                  if (onGenerateTracks) {
                    onGenerateTracks(updatedStory, [trackId], true);
                  }
                }}
              />
            )}

            {isEditMode && studioTab === 'sfx' && selectedTrack && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                    কোন পর্বে SFX যুক্ত করবেন? ({editableTracks.length}টি)
                  </label>
                  <select
                    value={selectedTrackIdx}
                    onChange={(e) => setSelectedTrackIdx(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)]"
                  >
                    {editableTracks.map((tr, i) => (
                      <option key={tr.id} value={i}>
                        {i + 1}. {tr.title}
                        {tr.sfxRefs && tr.sfxRefs.length > 0
                          ? ` (${tr.sfxRefs.length} SFX)`
                          : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {sfxAttachNotice && (
                  <p className="rounded-xl border border-[var(--gb-success)]/40 bg-[var(--gb-surface-alt)] px-3 py-2 text-xs text-[var(--gb-success)]">
                    {sfxAttachNotice}
                  </p>
                )}

                {/* Director SFX Auto-Plan & Per-Episode Review List */}
                {(() => {
                  const sfxLevel = loadAudioPolishPrefs().sfxLevel;
                  const levelLabel =
                    sfxLevel === 'off'
                      ? 'বন্ধ'
                      : sfxLevel === 'medium'
                        ? 'মাঝারি'
                        : 'কম';
                  const epCap = getEpisodeSfxCap(
                    selectedTrack.estimatedSeconds ||
                      Math.max(60, selectedTrack.cues.length * 6),
                    sfxLevel
                  );
                  const planned = planDirectorSfxForTrack(selectedTrack, sfxLevel);
                  const refs = selectedTrack.sfxRefs ?? [];

                  const handleRunDirectorSfx = async () => {
                    if (directorBusy) return;
                    if (sfxLevel === 'off') {
                      setSfxAttachNotice(
                        'সেটিংসে "SFX মাত্রা" এখন বন্ধ আছে। কম বা মাঝারি করে আবার চেষ্টা করুন।'
                      );
                      return;
                    }
                    setDirectorBusy(true);
                    setSfxAttachNotice(null);
                    setDirectorProgress('স্ক্রিপ্ট বিশ্লেষণ হচ্ছে...');
                    try {
                      const summary = await autoMatchDirectorSfxForTrack(
                        selectedTrack,
                        sfxLevel,
                        (_done, _total, label) => setDirectorProgress(label)
                      );
                      if (summary.plannedCount === 0) {
                        setSfxAttachNotice(
                          'এই পর্বে স্পষ্ট শোনা যায় এমন ঘটনা, দৃশ্য বদল বা পরিবেশের ইঙ্গিত নেই — অপ্রয়োজনীয় SFX বসানো হয়নি।'
                        );
                      } else {
                        setEditableTracks((prev) =>
                          prev.map((tr, idx) =>
                            idx === selectedTrackIdx
                              ? { ...tr, sfxRefs: summary.sfxRefs }
                              : tr
                          )
                        );
                        setSfxAttachNotice(
                          summary.rateLimited
                            ? summary.errorMessage ||
                              'Openverse সীমা শেষ হয়েছে (429)। পাওয়া ক্লিপগুলো রাখা হয়েছে।'
                            : `${summary.plannedCount}টি পরিকল্পনার মধ্যে ${summary.matchedCount}টি উপযুক্ত ছোট ক্লিপ যুক্ত হয়েছে${
                                summary.skippedNoMatch > 0
                                  ? ` (${summary.skippedNoMatch}টির মানানসই ক্লিপ না পাওয়ায় বাদ দেওয়া হয়েছে)`
                                  : ''
                              }।`
                        );
                      }
                    } finally {
                      setDirectorBusy(false);
                      setDirectorProgress(null);
                    }
                  };

                  return (
                    <div className="space-y-3 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface)] p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[var(--gb-text)]">
                            ডিরেক্টর SFX তালিকা
                          </p>
                          <p className="text-xs text-[var(--gb-text-muted)] tabular-nums">
                            মাত্রা: {levelLabel} · সর্বোচ্চ {epCap}টি ঘটনা · প্রস্তাবিত:{' '}
                            {planned.length}টি
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={directorBusy || sfxLevel === 'off'}
                          onClick={() => void handleRunDirectorSfx()}
                          className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-3 text-xs font-bold text-[var(--gb-accent-fg)] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {directorBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {directorBusy
                              ? 'খোঁজা হচ্ছে...'
                              : 'ডিরেক্টর SFX সাজান'}
                          </span>
                        </button>
                      </div>

                      {directorProgress && (
                        <p className="text-xs font-medium text-[var(--gb-accent)]">
                          {directorProgress}
                        </p>
                      )}

                      {refs.length > 0 && (
                        <div className="divide-y divide-[var(--gb-border)] overflow-hidden rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]">
                          {refs.map((ref, refIdx) => {
                            const isEnabled = ref.enabled !== false;
                            return (
                              <div
                                key={`${ref.id}_${ref.cueId ?? ''}_${refIdx}`}
                                className={`space-y-1.5 px-3 py-2.5 ${
                                  isEnabled ? '' : 'opacity-55'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-bold text-[var(--gb-text)]">
                                      {ref.labelBn || ref.title || ref.slot || 'SFX'}{' '}
                                      {ref.keyword && (
                                        <span className="font-mono font-normal text-[var(--gb-text-muted)]">
                                          ({ref.keyword})
                                        </span>
                                      )}
                                    </p>
                                    <p className="text-[11px] text-[var(--gb-text-secondary)]">
                                      {getCategoryLabelBn(ref.category)} ·{' '}
                                      {getPlacementLabelBn(ref.placement)} ·{' '}
                                      {formatSfxDuration(ref.durationMs)} ·{' '}
                                      {ref.license}
                                    </p>
                                    <p className="truncate text-[11px] text-[var(--gb-text-muted)]">
                                      স্রষ্টা: {ref.creator || ref.credit}
                                    </p>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditableTracks((prev) =>
                                          prev.map((tr, idx) => {
                                            if (idx !== selectedTrackIdx) return tr;
                                            return {
                                              ...tr,
                                              sfxRefs: (tr.sfxRefs ?? []).map(
                                                (item, i) =>
                                                  i === refIdx
                                                    ? {
                                                        ...item,
                                                        enabled:
                                                          item.enabled === false,
                                                      }
                                                    : item
                                              ),
                                            };
                                          })
                                        );
                                      }}
                                      className={`cursor-pointer rounded-lg border px-2 py-1 text-[11px] font-bold ${
                                        isEnabled
                                          ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                                          : 'border-[var(--gb-border)] bg-[var(--gb-surface)] text-[var(--gb-text-muted)]'
                                      }`}
                                    >
                                      {isEnabled ? 'রাখা' : 'বাদ'}
                                    </button>
                                    <button
                                      type="button"
                                      aria-label="SFX মুছুন"
                                      onClick={() => {
                                        setEditableTracks((prev) =>
                                          prev.map((tr, idx) => {
                                            if (idx !== selectedTrackIdx) return tr;
                                            return {
                                              ...tr,
                                              sfxRefs: (tr.sfxRefs ?? []).filter(
                                                (_, i) => i !== refIdx
                                              ),
                                            };
                                          })
                                        );
                                      }}
                                      className="cursor-pointer rounded-lg px-2 py-1 text-[11px] font-bold text-[var(--gb-danger)] hover:bg-[var(--gb-danger-soft)]"
                                    >
                                      মুছুন
                                    </button>
                                  </div>
                                </div>

                                {ref.category !== 'ambience' && (
                                  <div className="flex items-center gap-1.5">
                                    {(
                                      ['before', 'between', 'after'] as const
                                    ).map((pl) => {
                                      const activePl =
                                        (ref.placement ?? 'after') === pl;
                                      return (
                                        <button
                                          key={pl}
                                          type="button"
                                          onClick={() => {
                                            setEditableTracks((prev) =>
                                              prev.map((tr, idx) => {
                                                if (idx !== selectedTrackIdx) {
                                                  return tr;
                                                }
                                                return {
                                                  ...tr,
                                                  sfxRefs: (
                                                    tr.sfxRefs ?? []
                                                  ).map((item, i) =>
                                                    i === refIdx
                                                      ? { ...item, placement: pl }
                                                      : item
                                                  ),
                                                };
                                              })
                                            );
                                          }}
                                          className={`cursor-pointer rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                                            activePl
                                              ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                                              : 'border-[var(--gb-border)] text-[var(--gb-text-muted)]'
                                          }`}
                                        >
                                          {getPlacementLabelBn(pl)}
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}

                <OpenverseSfxPicker
                  mode="track"
                  attachedRefs={selectedTrack.sfxRefs ?? []}
                  cueOptions={selectedTrack.cues.map((c, idx) => ({
                    id: c.id,
                    label: `${idx + 1}. [${c.speaker}] ${c.text.slice(0, 38)}${c.text.length > 38 ? '…' : ''}`,
                  }))}
                  onNotice={(msg) => setSfxAttachNotice(msg)}
                  onAttachRef={(ref: SfxReference) => {
                    setEditableTracks((prev) =>
                      prev.map((tr, idx) => {
                        if (idx !== selectedTrackIdx) return tr;
                        const existing = tr.sfxRefs ?? [];
                        const filtered = existing.filter(
                          (item) =>
                            !(
                              (ref.slot && !ref.cueId && item.slot === ref.slot && !item.cueId) ||
                              (ref.cueId && item.cueId === ref.cueId) ||
                              item.id === ref.id
                            )
                        );
                        return { ...tr, sfxRefs: [...filtered, ref] };
                      })
                    );
                  }}
                  onRemoveRef={(sfxId, slot, cueId) => {
                    setEditableTracks((prev) =>
                      prev.map((tr, idx) => {
                        if (idx !== selectedTrackIdx) return tr;
                        return {
                          ...tr,
                          sfxRefs: (tr.sfxRefs ?? []).filter(
                            (item) =>
                              !(
                                item.id === sfxId &&
                                (item.slot ?? '') === (slot ?? '') &&
                                (item.cueId ?? '') === (cueId ?? '')
                              )
                          ),
                        };
                      })
                    );
                  }}
                />
              </div>
            )}

            {/* APPEND MODE (Create mode) */}
            {!isEditMode &&
              mode === 'append' &&
              existingCustomStories.length > 0 && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                      কোন গল্পে পর্ব যোগ করবেন?
                    </label>
                    <select
                      value={targetStoryId || existingCustomStories[0].id}
                      onChange={(e) => setTargetStoryId(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)]"
                    >
                      {existingCustomStories.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.title} ({st.tracks.length} পর্ব)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                      নতুন পর্বের নাম (ঐচ্ছিক)
                    </label>
                    <input
                      type="text"
                      value={episodeTitle}
                      onChange={(e) => setEpisodeTitle(e.target.value)}
                      placeholder="যেমন: পর্ব ০২ — শেষ বিকেল"
                      className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)]"
                    />
                  </div>
                </>
              )}

            {/* META & SCRIPT FIELDS (Create 'new' OR Edit 'script' tab) */}
            {((!isEditMode && mode === 'new') ||
              (isEditMode && studioTab === 'script')) && (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                      গল্পের নাম *
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="যেমন: শেষের কবিতা"
                      className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                      লেখকের নাম
                    </label>
                    <input
                      type="text"
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="লেখকের নাম"
                      className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)]"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                      ক্যাটাগরি / ধরন
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as StoryCategory)
                      }
                      className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)]"
                    >
                      {STORY_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.labelBn} ({c.labelEn})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                      মূল ন্যারেটর কণ্ঠ
                    </label>
                    <select
                      value={voice}
                      onChange={(e) => {
                        setVoice(e.target.value as PrebuiltVoiceName);
                        setVoiceManuallySet(true);
                        setCharactersChanged(true);
                      }}
                      className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)]"
                    >
                      {VOICE_OPTIONS.map((v) => (
                        <option key={v.value} value={v.value}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                    সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="গল্পের মূল আবহ বা ১ লাইনের সারসংক্ষেপ"
                    className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)]"
                  />
                </div>

                {/* Story Cover Image Upload / Change / Remove */}
                <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-3">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)]">
                    {coverImage ? (
                      <img
                        src={coverImage}
                        alt="গল্পের কভার"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[var(--gb-text-muted)]">
                        <ImagePlus className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-xs font-semibold text-[var(--gb-text)]">
                      গল্পের কভার ছবি
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="gb-btn-press inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--gb-accent-soft)] px-3 py-1 text-xs font-bold text-[var(--gb-accent)]">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{coverImage ? 'কভার বদলান' : 'কভার যোগ করুন'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handleCoverFileChange(e)}
                          className="hidden"
                        />
                      </label>
                      {coverImage && (
                        <button
                          type="button"
                          onClick={() => setCoverImage(null)}
                          className="min-h-[34px] cursor-pointer rounded-lg border border-[var(--gb-border-strong)] px-2.5 py-1 text-xs font-semibold text-[var(--gb-text-secondary)] hover:text-[var(--gb-danger)]"
                        >
                          সরান
                        </button>
                      )}
                    </div>
                    {coverError && (
                      <p className="text-[11px] text-[var(--gb-danger)]">
                        {coverError}
                      </p>
                    )}
                  </div>
                </div>

                {!isEditMode && (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                      সাউন্ড ইফেক্ট পরিবেশ
                    </label>
                    <select
                      value={ambience}
                      onChange={(e) =>
                        setAmbience(e.target.value as AmbienceKind)
                      }
                      className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)]"
                    >
                      {AMBIENCE_OPTIONS.map((a) => (
                        <option key={a.value} value={a.value}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {isEditMode && selectedTrack && (
                  <div className="space-y-4 border-t border-[var(--gb-border)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-[var(--gb-text-secondary)]">
                        সম্পাদনার পর্ব বাছুন ({editableTracks.length}টি)
                      </label>
                      {editableTracks.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveTrackInEdit(selectedTrackIdx)
                          }
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[var(--gb-danger)] hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>এই পর্ব মুছুন</span>
                        </button>
                      )}
                    </div>

                    <select
                      value={selectedTrackIdx}
                      onChange={(e) =>
                        setSelectedTrackIdx(Number(e.target.value))
                      }
                      className="w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)]"
                    >
                      {editableTracks.map((tr, i) => (
                        <option key={tr.id} value={i}>
                          {i + 1}. {tr.title}
                        </option>
                      ))}
                    </select>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                          পর্বের শিরোনাম
                        </label>
                        <input
                          type="text"
                          value={selectedTrack.title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditableTracks((prev) =>
                              prev.map((tr, idx) =>
                                idx === selectedTrackIdx
                                  ? { ...tr, title: val }
                                  : tr
                              )
                            );
                          }}
                          className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2 text-sm text-[var(--gb-text)]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                          পর্বের আবহসংগীত
                        </label>
                        <select
                          value={selectedTrack.ambience}
                          onChange={(e) => {
                            const val = e.target.value as AmbienceKind;
                            setEditableTracks((prev) =>
                              prev.map((tr, idx) =>
                                idx === selectedTrackIdx
                                  ? { ...tr, ambience: val }
                                  : tr
                              )
                            );
                          }}
                          className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2 text-sm text-[var(--gb-text)]"
                        >
                          {AMBIENCE_OPTIONS.map((a) => (
                            <option key={a.value} value={a.value}>
                              {a.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                          পর্বের স্ক্রিপ্ট (পরিবর্তন করলে নতুন অডিও তৈরি হবে)
                        </label>
                        <div className="flex items-center gap-3">
                          {isBuiltInEdit && editingStory && (
                            <button
                              type="button"
                              onClick={() => {
                                const origStory = BUILTIN_STORIES.find(
                                  (s) => s.id === editingStory.id
                                );
                                const origTrack = origStory?.tracks.find(
                                  (t) => t.id === selectedTrack.id
                                );
                                if (!origTrack) return;
                                const restored =
                                  serializeTrackCuesToText(origTrack);
                                setTrackDraftTexts((prev) => {
                                  const next = new Map(prev);
                                  next.set(selectedTrack.id, restored);
                                  return next;
                                });
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[var(--gb-text-secondary)] hover:text-[var(--gb-accent)]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>মূল স্ক্রিপ্টে ফিরুন</span>
                            </button>
                          )}
                          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[var(--gb-accent)] hover:underline">
                            <Upload className="h-3.5 w-3.5" />
                            <span>.txt নিন</span>
                            <input
                              type="file"
                              accept=".txt,text/plain"
                              onChange={handleFileUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                      <textarea
                        rows={8}
                        value={trackDraftTexts.get(selectedTrack.id) ?? ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTrackDraftTexts((prev) => {
                            const next = new Map(prev);
                            next.set(selectedTrack.id, val);
                            return next;
                          });
                        }}
                        className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] p-3 text-sm leading-relaxed text-[var(--gb-text)]"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Create mode script textarea */}
            {!isEditMode && (
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                    গল্পের টেক্সট (.txt আপলোড বা সরাসরি পেস্ট)
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[var(--gb-accent)] hover:underline">
                    <Upload className="h-3.5 w-3.5" />
                    <span>.txt ফাইল নিন</span>
                    <input
                      type="file"
                      accept=".txt,text/plain"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  rows={6}
                  value={rawText}
                  onChange={(e) => {
                    const val = e.target.value;
                    setRawText(val);
                    if (mode === 'new' && val.length > 40) {
                      const meta = extractScriptMetadataAndBody(val);
                      if (!title.trim() && meta.title) setTitle(meta.title);
                      if (!author.trim() && meta.author) setAuthor(meta.author);
                      if (
                        !voiceManuallySet &&
                        meta.suggestedDefaultVoice &&
                        isFemaleVoiceName(meta.suggestedDefaultVoice)
                      ) {
                        setVoice(meta.suggestedDefaultVoice);
                      }
                    }
                  }}
                  placeholder="গল্প বা অডিওবুক স্ক্রিপ্ট পেস্ট করুন..."
                  className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] p-3 text-sm text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)]"
                />
              </div>
            )}

            {formError && (
              <p className="rounded-xl border border-[var(--gb-danger)] bg-[var(--gb-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--gb-danger)]">
                {formError}
              </p>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-5 py-3.5 sm:px-6">
            <span className="text-[11px] text-[var(--gb-text-muted)]">
              {!isEditMode
                ? 'Cartesia বা Gemini দিয়ে অফলাইন অডিও তৈরি হবে'
                : charactersChanged
                  ? 'ভয়েস বদলালে নতুন করে অডিও তৈরি করতে পারেন'
                  : 'সব পরিবর্তন স্থানীয়ভাবে সংরক্ষিত হবে'}
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  stopPreviewAudio();
                  onClose();
                }}
                className="gb-btn-press min-h-[42px] cursor-pointer rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-4 py-2 text-xs font-bold text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={saving}
                className="gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-5 py-2 text-xs font-bold text-[var(--gb-accent-fg)] hover:bg-[var(--gb-accent-hover)] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>
                  {saving
                    ? 'সংরক্ষণ হচ্ছে...'
                    : isEditMode
                      ? 'পরিবর্তন সংরক্ষণ'
                      : 'যোগ ও অডিও তৈরি শুরু'}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* In-app Confirmation Modal when locked voices change on a story with existing audio */}
      {pendingSavePayload && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4"
        >
          <div className="gb-card-elevated w-full max-w-sm space-y-4 rounded-2xl p-5 text-[var(--gb-text)]">
            <h3 className="font-serif text-lg font-bold">
              পুরোনো অডিও আবার তৈরি করবেন?
            </h3>
            <p className="text-xs leading-relaxed text-[var(--gb-text-secondary)]">
              {pendingSavePayload.changedSpeakerCount}টি চরিত্রের লক করা গলা বদলানো হয়েছে। আগের অডিওগুলো কি নতুন গলায় আবার তৈরি করবেন?
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void finalizeStoryUpdate(
                    pendingSavePayload.updatedStory,
                    pendingSavePayload.changedTrackIds,
                    pendingSavePayload.nextLocks,
                    true
                  )
                }
                className="gb-btn-press min-h-[42px] cursor-pointer rounded-xl bg-[var(--gb-accent)] px-4 py-2 text-xs font-bold text-[var(--gb-accent-fg)] disabled:opacity-50"
              >
                হ্যাঁ, আবার বানাও
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void finalizeStoryUpdate(
                    pendingSavePayload.updatedStory,
                    pendingSavePayload.changedTrackIds,
                    pendingSavePayload.nextLocks,
                    false
                  )
                }
                className="gb-btn-press min-h-[42px] cursor-pointer rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-4 py-2 text-xs font-semibold text-[var(--gb-text)] disabled:opacity-50"
              >
                না, শুধু পরেরগুলোতে ব্যবহার করো
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => setPendingSavePayload(null)}
                className="min-h-[38px] cursor-pointer rounded-xl text-xs font-semibold text-[var(--gb-text-muted)] hover:text-[var(--gb-text)]"
              >
                বাতিল
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
