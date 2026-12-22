import { Trash2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  AmbienceKind,
  AudioStory,
  PrebuiltVoiceName,
  ScriptCue,
  StoryTrack,
} from '../data/madamTypes';
import {
  extractScriptMetadataAndBody,
  isFemaleVoiceName,
  parseRawTextToTracks,
} from '../data/storiesRegistry';

interface AddStoryModalProps {
  isOpen: boolean;
  editingStory?: AudioStory | null;
  existingCustomStories: AudioStory[];
  onClose: () => void;
  onSaveNewStory: (story: AudioStory) => Promise<void>;
  onUpdateStory: (story: AudioStory, changedTrackIds?: string[]) => Promise<void>;
  onAppendEpisodeToStory: (
    storyId: string,
    rawText: string,
    episodeTitle: string
  ) => Promise<void>;
}

const VOICE_OPTIONS: Array<{ value: PrebuiltVoiceName; label: string }> = [
  { value: 'Puck', label: 'Puck — তরুণ পুরুষ কথক (স্বাভাবিক ও প্রাণবন্ত)' },
  { value: 'Kore', label: 'Kore — নারী কথক (দৃঢ় ও আবেগময়)' },
  { value: 'Zephyr', label: 'Zephyr — কোমল নারী কথক' },
  { value: 'Charon', label: 'Charon — গম্ভীর ও পরিণত পুরুষ কণ্ঠ' },
  { value: 'Fenrir', label: 'Fenrir — বন্ধুসুলভ তরুণ পুরুষ কণ্ঠ' },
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
      if (cue.isNarration && (cue.speaker === 'কথক' || cue.speaker === 'কথক (নারী)')) {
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

  // Preserve original track.id so existing cached audio isn't orphaned unless edited
  const cues: ScriptCue[] = parsed.flatMap((t) => t.cues);
  const totalChars = cues.reduce((sum, c) => sum + c.text.length, 0);
  return {
    ...track,
    ambience,
    estimatedSeconds: Math.max(25, Math.round(totalChars / 13.5 + cues.length * 0.4)),
    cues,
  };
}

export function AddStoryModal({
  isOpen,
  editingStory = null,
  existingCustomStories,
  onClose,
  onSaveNewStory,
  onUpdateStory,
  onAppendEpisodeToStory,
}: AddStoryModalProps) {
  const isEditMode = Boolean(editingStory);

  const [mode, setMode] = useState<'new' | 'append'>('new');
  const [targetStoryId, setTargetStoryId] = useState<string>(
    existingCustomStories[0]?.id ?? ''
  );
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [episodeTitle, setEpisodeTitle] = useState('');
  const [voice, setVoice] = useState<PrebuiltVoiceName>('Puck');
  const [voiceManuallySet, setVoiceManuallySet] = useState(false);
  const [ambience, setAmbience] = useState<AmbienceKind>('hotel_night');
  const [rawText, setRawText] = useState('');

  // Edit mode state
  const [editableTracks, setEditableTracks] = useState<StoryTrack[]>([]);
  const [selectedTrackIdx, setSelectedTrackIdx] = useState(0);
  const [trackOriginalTexts, setTrackOriginalTexts] = useState<Map<string, string>>(
    new Map()
  );
  const [trackDraftTexts, setTrackDraftTexts] = useState<Map<string, string>>(
    new Map()
  );

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);

    if (editingStory) {
      setTitle(editingStory.title);
      setAuthor(editingStory.author);
      setVoice(editingStory.defaultVoice);
      setVoiceManuallySet(true);
      setAmbience(editingStory.tracks[0]?.ambience ?? 'hotel_night');
      setEditableTracks(editingStory.tracks);
      setSelectedTrackIdx(0);

      const textMap = new Map<string, string>();
      for (const tr of editingStory.tracks) {
        textMap.set(tr.id, serializeTrackCuesToText(tr));
      }
      setTrackOriginalTexts(new Map(textMap));
      setTrackDraftTexts(textMap);
    } else {
      setMode('new');
      setTargetStoryId(existingCustomStories[0]?.id ?? '');
      setTitle('');
      setAuthor('');
      setEpisodeTitle('');
      setVoice('Puck');
      setVoiceManuallySet(false);
      setAmbience('hotel_night');
      setRawText('');
    }
  }, [editingStory, existingCustomStories, isOpen]);

  const selectedTrack = useMemo(
    () => editableTracks[selectedTrackIdx] ?? editableTracks[0] ?? null,
    [editableTracks, selectedTrackIdx]
  );

  if (!isOpen) return null;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const content = await file.text();
      if (isEditMode && selectedTrack) {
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
      setFormError('ফাইলটি পড়া যায়নি। অনুগ্রহ করে .txt ফাইল নির্বাচন করুন।');
    }
  };

  const handleRemoveTrackInEdit = (idx: number) => {
    if (editableTracks.length <= 1) {
      setFormError('গল্পে অন্তত একটি পর্ব থাকতে হবে। সম্পূর্ণ গল্প মুছতে লাইব্রেরি থেকে মুছুন।');
      return;
    }
    const nextTracks = editableTracks
      .filter((_, i) => i !== idx)
      .map((tr, newIdx) => ({ ...tr, number: newIdx + 1 }));
    setEditableTracks(nextTracks);
    setSelectedTrackIdx((prev) => Math.max(0, Math.min(nextTracks.length - 1, prev)));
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
          subtitle: `${finalTracks.length} পর্বের অডিওবুক`,
          defaultVoice: voice,
          tracks: finalTracks,
        };
        await onUpdateStory(updated, changedTrackIds);
        onClose();
      } catch (err) {
        setFormError(
          err instanceof Error ? err.message : 'গল্প হালনাগাদ করা যায়নি।'
        );
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!rawText.trim()) {
      setFormError('অডিও তৈরির জন্য গল্পের লেখা পেস্ট করুন বা .txt ফাইল আপলোড করুন।');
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
          setFormError('গল্প থেকে কোনো পর্ব তৈরি করা যায়নি।');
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
        err instanceof Error ? err.message : 'গল্প সংরক্ষণ করা যায়নি।'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-story-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div className="gb-card-elevated max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl p-5 text-[var(--gb-text)] sm:rounded-3xl sm:p-6">
        <div className="flex items-center justify-between border-b border-[var(--gb-border)] pb-4">
          <h2 id="add-story-title" className="font-serif text-xl font-bold">
            {isEditMode ? 'গল্প সম্পাদনা করুন' : 'নতুন অডিও গল্প যোগ করুন'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isEditMode && existingCustomStories.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2 border-b border-[var(--gb-border)] pb-4">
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-sm">
          {!isEditMode && mode === 'append' && existingCustomStories.length > 0 ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                  কোন গল্পে পর্ব যোগ করবেন?
                </label>
                <select
                  value={targetStoryId || existingCustomStories[0].id}
                  onChange={(e) => setTargetStoryId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)] focus:border-[var(--gb-accent)] focus:outline-none"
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
                  className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)] focus:border-[var(--gb-accent)] focus:outline-none"
                />
              </div>
            </>
          ) : (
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
                    className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)] focus:border-[var(--gb-accent)] focus:outline-none"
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
                    className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)] focus:border-[var(--gb-accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                    মূল কণ্ঠস্বর
                  </label>
                  <select
                    value={voice}
                    onChange={(e) => {
                      setVoice(e.target.value as PrebuiltVoiceName);
                      setVoiceManuallySet(true);
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)] focus:border-[var(--gb-accent)] focus:outline-none"
                  >
                    {VOICE_OPTIONS.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                {!isEditMode && (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                      আবহসংগীত পরিবেশ
                    </label>
                    <select
                      value={ambience}
                      onChange={(e) =>
                        setAmbience(e.target.value as AmbienceKind)
                      }
                      className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)] focus:border-[var(--gb-accent)] focus:outline-none"
                    >
                      {AMBIENCE_OPTIONS.map((a) => (
                        <option key={a.value} value={a.value}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            </>
          )}

          {isEditMode && selectedTrack ? (
            <div className="space-y-4 border-t border-[var(--gb-border)] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[var(--gb-text-secondary)]">
                  সম্পাদনার পর্ব বাছুন ({editableTracks.length}টি)
                </label>
                {editableTracks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveTrackInEdit(selectedTrackIdx)}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[var(--gb-danger)] hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>এই পর্ব মুছুন</span>
                  </button>
                )}
              </div>

              <select
                value={selectedTrackIdx}
                onChange={(e) => setSelectedTrackIdx(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2.5 text-sm text-[var(--gb-text)] focus:border-[var(--gb-accent)] focus:outline-none"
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
                          idx === selectedTrackIdx ? { ...tr, title: val } : tr
                        )
                      );
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2 text-sm text-[var(--gb-text)] focus:border-[var(--gb-accent)] focus:outline-none"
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
                          idx === selectedTrackIdx ? { ...tr, ambience: val } : tr
                        )
                      );
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2 text-sm text-[var(--gb-text)] focus:border-[var(--gb-accent)] focus:outline-none"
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
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[var(--gb-text-secondary)]">
                    পর্বের স্ক্রিপ্ট (পরিবর্তন করলে নতুন অডিও তৈরি হবে)
                  </label>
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
                <textarea
                  rows={6}
                  value={trackDraftTexts.get(selectedTrack.id) ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTrackDraftTexts((prev) => {
                      const next = new Map(prev);
                      next.set(selectedTrack.id, val);
                      return next;
                    });
                  }}
                  className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] p-3 text-sm text-[var(--gb-text)] focus:border-[var(--gb-accent)] focus:outline-none"
                />
              </div>
            </div>
          ) : (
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
                placeholder="গল্প বা অডিওবুক স্ক্রিপ্ট পেস্ট করুন। প্রোডাকশন নির্দেশনা, ভয়েস কাস্ট, [SFX: ...] ও [বক্তা: ...] ট্যাগ অটো বাদ দিয়ে শুধু সংলাপ ও বর্ণনা থেকে গল্প তৈরি হবে..."
                className="mt-1.5 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] p-3 text-sm text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)] focus:border-[var(--gb-accent)] focus:outline-none"
              />
            </div>
          )}

          {formError && (
            <p className="rounded-xl border border-[var(--gb-danger)] bg-[var(--gb-danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--gb-danger)]">
              {formError}
            </p>
          )}

          {!isEditMode && (
            <p className="text-xs leading-relaxed text-[var(--gb-text-muted)]">
              আপলোড বা যোগ করার সাথে সাথেই Cartesia বা Gemini ইঞ্জিন ব্যবহার করে গল্পটি ব্যাকগ্রাউন্ডে স্বয়ংক্রিয়ভাবে অডিও হয়ে ফোনে সংরক্ষিত হবে।
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[var(--gb-border)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="gb-btn-press min-h-[44px] cursor-pointer rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-4 py-2 text-xs font-bold text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={saving}
              className="gb-btn-press min-h-[44px] cursor-pointer rounded-xl bg-[var(--gb-accent)] px-5 py-2 text-xs font-bold text-[var(--gb-accent-fg)] hover:bg-[var(--gb-accent-hover)] disabled:opacity-50"
            >
              {saving
                ? 'সংরক্ষণ হচ্ছে...'
                : isEditMode
                  ? 'পরিবর্তন সংরক্ষণ'
                  : 'যোগ ও অডিও তৈরি শুরু'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
