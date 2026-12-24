import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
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
  getStoryTheme,
  STORY_CATEGORIES,
  type StoryCategory,
} from '../utils/storyThemes';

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

type StudioTab = 'script' | 'characters' | 'episodes';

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
    setPreviewError(null);
    setPreviewStatus(null);
    setCharactersChanged(false);

    if (editingStory) {
      const theme = getStoryTheme(editingStory);
      setTitle(editingStory.title);
      setAuthor(editingStory.author);
      setDescription(editingStory.description ?? theme.descriptionBn);
      setCategory(theme.category);
      setVoice(inferStoryDefaultVoice(editingStory));
      setVoiceManuallySet(true);
      setAmbience(editingStory.tracks[0]?.ambience ?? 'hotel_night');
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
      setCharacterDrafts(
        speakers.map((sp) => {
          const existing = dirMap.get(sp);
          const resolved = resolveVoiceForSpeaker(
            sp,
            effectiveVoice,
            undefined,
            editingStory.characterDirections
          );
          return {
            speaker: sp,
            gender:
              existing?.gender ??
              resolved.gender ??
              (isFemaleVoiceName(resolved.prebuiltVoice) ? 'female' : 'male'),
            prebuiltVoice: existing?.prebuiltVoice ?? resolved.prebuiltVoice,
            direction: existing?.direction ?? resolved.styleDirective,
          };
        })
      );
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
      setRawText('');
      setCharacterDrafts([]);
    }
  }, [editingStory, existingCustomStories, isOpen]);

  const selectedTrack = useMemo(
    () => editableTracks[selectedTrackIdx] ?? editableTracks[0] ?? null,
    [editableTracks, selectedTrackIdx]
  );

  if (!isOpen) return null;

  const handleVoicePreview = async (profile: ScriptCharacterDirection) => {
    if (previewingSpeaker === profile.speaker) {
      stopPreviewAudio();
      setPreviewStatus(null);
      return;
    }
    stopPreviewAudio();
    setPreviewError(null);
    const previewHint =
      preferredTtsProvider === 'edge' ? ' (Edge TTS)' : '';
    setPreviewStatus(`${profile.speaker} এর কণ্ঠ প্রিভিউ তৈরি হচ্ছে${previewHint}...`);
    setPreviewingSpeaker(profile.speaker);

    try {
      const sampleText = `নমস্কার, আমি ${profile.speaker}। এটি গল্পের বই স্টুডিও থেকে একটি অস্থায়ী কণ্ঠ প্রিভিউ।`;
      const result = await previewVoiceSample({
        text: sampleText,
        voiceName: profile.prebuiltVoice ?? voice,
        gender: profile.gender ?? 'male',
        style: profile.direction || 'Natural expressive Bengali voice',
        preferredTtsProvider,
        targetLanguageCode: 'bn-BD',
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
        `${profile.speaker} প্রিভিউ চলছে (${result.providerUsed} · অস্থায়ী, সেভ হয়নি)`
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
    setCharacterDrafts((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, ...patch } : row))
    );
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
          subtitle: `${finalTracks.length} পর্বের অডিওবুক`,
          defaultVoice: voice,
          characterDirections:
            characterDrafts.length > 0
              ? characterDrafts
              : editingStory.characterDirections,
          tracks: finalTracks,
        };
        await onUpdateStory(
          updated,
          changedTrackIds.length > 0
            ? changedTrackIds
            : charactersChanged
              ? undefined
              : []
        );
        onClose();
      } catch (err) {
        setFormError(
          err instanceof Error ? err.message : 'গল্প হালনাগাদ করা যায়নি।'
        );
      } finally {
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

  const activeFailedForStory =
    editingStory && autoBuildState?.storyId === editingStory.id
      ? autoBuildState.failedSegments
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
          <div className="flex gap-1.5 border-b border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-5 py-2.5 sm:px-6">
            {(
              [
                { id: 'characters', label: 'চরিত্র ও ভয়েস' },
                { id: 'episodes', label: 'পর্ব ও জেনারেট' },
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

            {/* EDIT MODE TAB 1: CHARACTER PROFILES & VOICE PREVIEW */}
            {isEditMode && studioTab === 'characters' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-[var(--gb-text-secondary)]">
                    <Users className="h-4 w-4 text-[var(--gb-accent)]" />
                    <span>
                      মোট {characterDrafts.length}টি চরিত্র/কণ্ঠ শনাক্ত হয়েছে
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-[var(--gb-success)]">
                    প্রিভিউ অস্থায়ী — কখনো অফলাইনে সেভ হয় না
                  </span>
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
                    const isPreviewing = previewingSpeaker === profile.speaker;
                    return (
                      <div
                        key={profile.speaker}
                        className="rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-serif text-base font-bold text-[var(--gb-text)]">
                              {profile.speaker}
                            </p>
                            <p className="text-[11px] text-[var(--gb-text-muted)]">
                              Gemini / Cartesia ভয়েস ম্যাপিং
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => void handleVoicePreview(profile)}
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

                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-[var(--gb-text-muted)]">
                              ভয়েস নির্বাচন
                            </label>
                            <select
                              value={profile.prebuiltVoice ?? voice}
                              onChange={(e) => {
                                const nextVoice = e.target
                                  .value as PrebuiltVoiceName;
                                const match = VOICE_OPTIONS.find(
                                  (v) => v.value === nextVoice
                                );
                                handleUpdateCharacterField(idx, {
                                  prebuiltVoice: nextVoice,
                                  gender: match?.gender ?? profile.gender,
                                });
                              }}
                              className="mt-1 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-2.5 py-2 text-xs text-[var(--gb-text)]"
                            >
                              {VOICE_OPTIONS.map((v) => (
                                <option key={v.value} value={v.value}>
                                  {v.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[var(--gb-text-muted)]">
                              লিঙ্গ
                            </label>
                            <select
                              value={profile.gender ?? 'male'}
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
                      অফলাইন স্টোরেজ নীতি: শুধু Gemini ও Cartesia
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
    </div>
  );
}
