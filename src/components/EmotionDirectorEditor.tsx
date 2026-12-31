import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  EmotionIntensity,
  PrebuiltVoiceName,
  ScriptCharacterDirection,
  ScriptCue,
  SpeechPace,
  StoryTrack,
} from '../data/madamTypes';
import {
  computeEpisodeScriptHash,
  computeLineAudioHash,
  loadCachedLineHashes,
  loadDirectorCacheRecord,
  saveDirectorCacheRecord,
} from '../services/creditSaver';
import {
  analyzeEpisodeWithDirector,
  type DirectorAnalyzedLine,
} from '../services/geminiTtsClient';

export const EMOTION_OPTIONS = [
  'স্বাভাবিক',
  'রাগ',
  'ভয়',
  'কান্না',
  'হাসি',
  'ফিসফিস',
  'উত্তেজনা',
  'শান্ত',
  'বিষণ্ণ',
  'বিস্ময়',
  'রসিকতা',
] as const;

export const INLINE_AUDIO_TAGS = [
  { id: 'whispers', label: '[whispers]' },
  { id: 'sighs', label: '[sighs]' },
  { id: 'laughs', label: '[laughs]' },
  { id: 'gasps', label: '[gasps]' },
  { id: 'sobs', label: '[sobs]' },
  { id: 'chuckles', label: '[chuckles]' },
] as const;

const INTENSITY_OPTIONS: Array<{ id: EmotionIntensity; label: string }> = [
  { id: 'low', label: 'কম' },
  { id: 'medium', label: 'মাঝারি' },
  { id: 'high', label: 'বেশি' },
];

const PACE_OPTIONS: Array<{ id: SpeechPace; label: string }> = [
  { id: 'slow', label: 'ধীর' },
  { id: 'normal', label: 'স্বাভাবিক' },
  { id: 'fast', label: 'দ্রুত' },
];

const PAUSE_PRESETS = [200, 350, 500, 750, 1000, 1200];

const GEMINI_VOICE_CHOICES: PrebuiltVoiceName[] = [
  'Puck',
  'Charon',
  'Fenrir',
  'Kore',
  'Zephyr',
];

interface EmotionDirectorEditorProps {
  track: StoryTrack;
  tracks: StoryTrack[];
  selectedTrackIdx: number;
  onSelectTrackIdx: (idx: number) => void;
  characters: ScriptCharacterDirection[];
  onUpdateTrackCues: (trackId: string, nextCues: ScriptCue[]) => void;
  onUpdateCharacters: (nextChars: ScriptCharacterDirection[]) => void;
  onSaveAndRegenerate?: (trackId: string) => void;
  isBuiltIn?: boolean;
}

export function EmotionDirectorEditor({
  track,
  tracks,
  selectedTrackIdx,
  onSelectTrackIdx,
  characters,
  onUpdateTrackCues,
  onUpdateCharacters,
  onSaveAndRegenerate,
}: EmotionDirectorEditorProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dirtyCount, setDirtyCount] = useState(0);
  const [directorVersion, setDirectorVersion] = useState(0);

  const scriptHash = useMemo(() => computeEpisodeScriptHash(track), [track]);
  const directorRecord = useMemo(
    () => loadDirectorCacheRecord(track.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [track.id, directorVersion]
  );
  const isDirectorSavedForScript = Boolean(
    directorRecord && directorRecord.scriptHash === scriptHash
  );
  const cachedLineHashes = useMemo(
    () => loadCachedLineHashes(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [track.id, dirtyCount]
  );

  const uniqueSpeakers = Array.from(
    new Set([
      ...characters.map((c) => c.speaker),
      ...track.cues.map((c) => c.speaker),
      'বর্ণনাকারী',
    ])
  ).filter(Boolean);

  const handleAnalyze = async () => {
    if (isDirectorSavedForScript) {
      setStatusMsg(
        'এই পর্বের ডিরেক্টর ফলাফল আগেই স্থায়ীভাবে সেভ করা আছে—নতুন ক্রেডিট খরচ হয়নি।'
      );
      return;
    }
    setAnalyzing(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const result = await analyzeEpisodeWithDirector({
        episodeTitle: track.title,
        cues: track.cues.map((c) => ({
          id: c.id,
          speaker: c.speaker,
          isNarration: c.isNarration,
          delivery: c.delivery,
          text: c.text,
        })),
        characters: characters.map((ch) => ({
          speaker: ch.speaker,
          gender: ch.gender,
          prebuiltVoice: ch.prebuiltVoice,
          direction: ch.defaultStyle || ch.direction,
        })),
      });

      if (!result.lines.length) {
        setErrorMsg('ডিরেক্টর কোনো লাইন বিশ্লেষণ করতে পারেনি। আবার চেষ্টা করুন।');
        return;
      }

      // Preserve exact Bengali spoken text verbatim by matching cue IDs/order
      const byId = new Map<string, DirectorAnalyzedLine>();
      for (const line of result.lines) {
        byId.set(line.id, line);
      }

      const nextCues: ScriptCue[] = track.cues.map((cue, idx) => {
        const match = byId.get(cue.id) ?? result.lines[idx];
        if (!match) return cue;
        return {
          ...cue,
          speaker: match.speaker || cue.speaker,
          isNarration:
            typeof match.isNarration === 'boolean'
              ? match.isNarration
              : cue.isNarration,
          emotion: match.emotion || cue.emotion || 'স্বাভাবিক',
          intensity: match.intensity || cue.intensity || 'medium',
          pace: match.pace || cue.pace || 'normal',
          delivery: match.style || cue.delivery,
          inlineTags: Array.isArray(match.inlineTags)
            ? match.inlineTags
            : cue.inlineTags,
          pauseAfterMs:
            typeof match.pauseAfterMs === 'number'
              ? match.pauseAfterMs
              : cue.pauseAfterMs,
        };
      });

      onUpdateTrackCues(track.id, nextCues);

      // Update character default styles while preserving distinct narrator voice & strict gender matching
      if (result.characterStyles.length > 0) {
        const nextChars = [...characters];
        const isFemVoice = (v: string) => v === 'Kore' || v === 'Zephyr';
        for (const cs of result.characterStyles) {
          const existingIdx = nextChars.findIndex(
            (ch) => ch.speaker.trim() === cs.speaker.trim()
          );
          const validSuggested = GEMINI_VOICE_CHOICES.includes(cs.suggestedVoice)
            ? cs.suggestedVoice
            : undefined;
          if (existingIdx >= 0) {
            const existingChar = nextChars[existingIdx];
            const knownGender =
              existingChar.gender ??
              (existingChar.prebuiltVoice
                ? isFemVoice(existingChar.prebuiltVoice)
                  ? 'female'
                  : 'male'
                : undefined);
            const genderMatchesSuggestion =
              validSuggested &&
              (!knownGender ||
                (isFemVoice(validSuggested) ? 'female' : 'male') === knownGender);
            const safeVoice =
              existingChar.prebuiltVoice ??
              (genderMatchesSuggestion
                ? validSuggested
                : knownGender === 'female'
                  ? 'Kore'
                  : knownGender === 'male'
                    ? 'Puck'
                    : validSuggested);
            nextChars[existingIdx] = {
              ...existingChar,
              gender:
                knownGender ??
                (safeVoice ? (isFemVoice(safeVoice) ? 'female' : 'male') : undefined),
              defaultStyle: cs.defaultStyle || existingChar.defaultStyle,
              prebuiltVoice: safeVoice,
            };
          } else if (cs.speaker.trim()) {
            const voiceToUse = validSuggested ?? 'Puck';
            nextChars.push({
              speaker: cs.speaker.trim(),
              gender: isFemVoice(voiceToUse) ? 'female' : 'male',
              prebuiltVoice: voiceToUse,
              direction: cs.defaultStyle || '',
              defaultStyle: cs.defaultStyle || '',
            });
          }
        }
        onUpdateCharacters(nextChars);
      }

      saveDirectorCacheRecord({
        trackId: track.id,
        scriptHash,
        analyzedAt: new Date().toISOString(),
        linesCount: nextCues.length,
        modelUsed: result.modelUsed || 'gemini-helium',
      });
      setDirectorVersion((v) => v + 1);
      setDirtyCount((prev) => prev + 1);
      setStatusMsg(
        `ডিরেক্টর ${nextCues.length}টি লাইনে আবেগ বসিয়ে স্থায়ীভাবে সেভ করেছে (এই পর্বে আর ডিরেক্টর কল লাগবে না)।`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'ডিরেক্টর বিশ্লেষণ ব্যর্থ হয়েছে।'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const updateCue = (cueId: string, patch: Partial<ScriptCue>) => {
    const nextCues = track.cues.map((c) =>
      c.id === cueId ? { ...c, ...patch } : c
    );
    onUpdateTrackCues(track.id, nextCues);
    setDirtyCount((prev) => prev + 1);
  };

  const toggleInlineTag = (cue: ScriptCue, tagId: string) => {
    const current = cue.inlineTags ?? [];
    const exists = current.includes(tagId);
    const next = exists
      ? current.filter((t) => t !== tagId)
      : [...current, tagId].slice(0, 2);
    updateCue(cue.id, { inlineTags: next });
  };

  const updateCharacterStyle = (speaker: string, defaultStyle: string) => {
    const idx = characters.findIndex((c) => c.speaker === speaker);
    if (idx >= 0) {
      const next = [...characters];
      next[idx] = { ...next[idx], defaultStyle };
      onUpdateCharacters(next);
    } else {
      onUpdateCharacters([
        ...characters,
        { speaker, direction: defaultStyle, defaultStyle },
      ]);
    }
    setDirtyCount((prev) => prev + 1);
  };

  return (
    <div className="space-y-4">
      {/* Header & Gemini Director Trigger */}
      <div className="space-y-3 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-[var(--gb-text)]">
              ডিরেক্টর ও আবেগ সম্পাদনা
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--gb-text-secondary)]">
              স্ক্রিপ্টের লেখার ওপর ভিত্তি করে Gemini প্রতিটি লাইনের আবেগ, গতি, বিরতি ও অডিও ট্যাগ ঠিক করবে। মূল বাংলা সংলাপ এক শব্দও বদলাবে না।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={analyzing || track.cues.length === 0 || isDirectorSavedForScript}
              className={`gb-btn-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold disabled:cursor-not-allowed ${
                isDirectorSavedForScript
                  ? 'border border-[var(--gb-success)]/30 bg-[var(--gb-success)]/10 text-[var(--gb-success)]'
                  : 'cursor-pointer bg-[var(--gb-accent)] text-[var(--gb-accent-fg)] disabled:opacity-55'
              }`}
            >
              {analyzing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isDirectorSavedForScript ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>
                {analyzing
                  ? 'বিশ্লেষণ হচ্ছে...'
                  : isDirectorSavedForScript
                    ? 'ডিরেক্টর সেভ করা আছে'
                    : 'ডিরেক্টর দিয়ে বিশ্লেষণ'}
              </span>
            </button>
            {onSaveAndRegenerate && dirtyCount > 0 && (
              <button
                type="button"
                onClick={() => onSaveAndRegenerate(track.id)}
                className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-3 text-xs font-bold text-[var(--gb-accent)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>সেভ ও অডিও আবার তৈরি</span>
              </button>
            )}
          </div>
        </div>

        {/* Episode Picker */}
        {tracks.length > 1 && (
          <div className="flex items-center gap-2">
            <label className="shrink-0 text-xs font-semibold text-[var(--gb-text-secondary)]">
              পর্ব:
            </label>
            <select
              value={selectedTrackIdx}
              onChange={(e) => onSelectTrackIdx(Number(e.target.value))}
              className="min-w-0 flex-1 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-3 py-1.5 text-xs font-medium text-[var(--gb-text)]"
            >
              {tracks.map((tr, idx) => (
                <option key={tr.id} value={idx}>
                  পর্ব {tr.number}: {tr.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {statusMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-[var(--gb-success)]/30 bg-[var(--gb-success)]/10 px-3 py-2 text-xs text-[var(--gb-success)]">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-[var(--gb-danger)]/30 bg-[var(--gb-danger)]/10 px-3 py-2 text-xs text-[var(--gb-danger)]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Character Default Styles */}
      {characters.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface)] p-3.5">
          <p className="text-xs font-bold text-[var(--gb-text)]">
            চরিত্রের ডিফল্ট স্টাইল ও ভয়েস
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {characters.map((ch) => (
              <div
                key={ch.speaker}
                className="flex flex-col gap-1 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[var(--gb-text)]">
                    {ch.speaker}
                  </span>
                  <span className="text-[11px] font-medium text-[var(--gb-text-muted)]">
                    {ch.prebuiltVoice || 'Puck'}
                  </span>
                </div>
                <input
                  type="text"
                  value={ch.defaultStyle ?? ''}
                  onChange={(e) =>
                    updateCharacterStyle(ch.speaker, e.target.value)
                  }
                  placeholder={
                    ch.direction ||
                    'ডিফল্ট স্টাইল (যেমন: শান্ত, স্বাভাবিক বাংলায়)'
                  }
                  className="w-full rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface)] px-2.5 py-1.5 text-xs text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)]"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Line-by-line Emotion Cards */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-bold text-[var(--gb-text)]">
            লাইন ধরে আবেগ তালিকা ({track.cues.length}টি)
          </p>
          {dirtyCount > 0 && (
            <span className="text-[11px] font-semibold text-[var(--gb-accent)]">
              পরিবর্তন হয়েছে — নিচে সেভ করুন
            </span>
          )}
        </div>

        <div className="space-y-2.5">
          {track.cues.map((cue, idx) => {
            const activeTags = cue.inlineTags ?? [];
            return (
              <div
                key={cue.id}
                className="space-y-2.5 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-3"
              >
                {/* Top row: line index + speaker + role */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-[var(--gb-text-muted)] tabular-nums">
                      #{idx + 1}
                    </span>
                    <select
                      value={cue.speaker}
                      onChange={(e) =>
                        updateCue(cue.id, {
                          speaker: e.target.value,
                          isNarration:
                            e.target.value === 'বর্ণনাকারী' ||
                            e.target.value === 'বর্ণনা' ||
                            e.target.value === 'কথক',
                        })
                      }
                      aria-label={`লাইন ${idx + 1} বক্তা`}
                      className="rounded-lg border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-2 py-1 text-xs font-bold text-[var(--gb-accent)]"
                    >
                      {uniqueSpeakers.map((sp) => (
                        <option key={sp} value={sp}>
                          {sp}
                        </option>
                      ))}
                    </select>
                    <span className="text-[11px] text-[var(--gb-text-muted)]">
                      {cue.isNarration ? 'বর্ণনা' : 'সংলাপ'}
                    </span>
                    {(() => {
                      const voice =
                        characters.find((ch) => ch.speaker === cue.speaker)
                          ?.prebuiltVoice || 'Puck';
                      const lh = computeLineAudioHash({
                        text: cue.text,
                        style: cue.delivery ?? '',
                        emotion: cue.emotion,
                        intensity: cue.intensity,
                        pace: cue.pace,
                        inlineTags: cue.inlineTags,
                        voiceName: voice,
                        engine: 'auto',
                        lang: 'bn-BD',
                      });
                      const isCached = cachedLineHashes.has(lh);
                      return (
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                            isCached
                              ? 'bg-[var(--gb-success)]/12 text-[var(--gb-success)]'
                              : 'bg-[var(--gb-accent)]/12 text-[var(--gb-accent)]'
                          }`}
                        >
                          {isCached ? 'ক্যাশড' : 'তৈরি হবে'}
                        </span>
                      );
                    })()}
                  </div>
                </div>

                {/* Verbatim Bengali spoken text */}
                <p className="rounded-xl bg-[var(--gb-surface)] px-3 py-2 text-xs leading-relaxed text-[var(--gb-text)]">
                  {cue.text}
                </p>

                {/* Controls: Emotion, Intensity, Pace, Pause */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <label className="space-y-1">
                    <span className="block text-[10px] font-semibold text-[var(--gb-text-muted)]">
                      আবেগ
                    </span>
                    <select
                      value={cue.emotion || 'স্বাভাবিক'}
                      onChange={(e) =>
                        updateCue(cue.id, { emotion: e.target.value })
                      }
                      className="w-full rounded-lg border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-2 py-1.5 text-xs text-[var(--gb-text)]"
                    >
                      {EMOTION_OPTIONS.map((em) => (
                        <option key={em} value={em}>
                          {em}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="block text-[10px] font-semibold text-[var(--gb-text-muted)]">
                      তীব্রতা
                    </span>
                    <select
                      value={cue.intensity || 'medium'}
                      onChange={(e) =>
                        updateCue(cue.id, {
                          intensity: e.target.value as EmotionIntensity,
                        })
                      }
                      className="w-full rounded-lg border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-2 py-1.5 text-xs text-[var(--gb-text)]"
                    >
                      {INTENSITY_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="block text-[10px] font-semibold text-[var(--gb-text-muted)]">
                      গতি
                    </span>
                    <select
                      value={cue.pace || 'normal'}
                      onChange={(e) =>
                        updateCue(cue.id, { pace: e.target.value as SpeechPace })
                      }
                      className="w-full rounded-lg border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-2 py-1.5 text-xs text-[var(--gb-text)]"
                    >
                      {PACE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="block text-[10px] font-semibold text-[var(--gb-text-muted)]">
                      বিরতি (ms)
                    </span>
                    <select
                      value={cue.pauseAfterMs ?? 350}
                      onChange={(e) =>
                        updateCue(cue.id, {
                          pauseAfterMs: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-lg border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-2 py-1.5 text-xs text-[var(--gb-text)] tabular-nums"
                    >
                      {PAUSE_PRESETS.map((ms) => (
                        <option key={ms} value={ms}>
                          {ms} ms
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Style directive input */}
                <input
                  type="text"
                  value={cue.delivery ?? ''}
                  onChange={(e) =>
                    updateCue(cue.id, { delivery: e.target.value })
                  }
                  placeholder="স্টাইল নির্দেশ (যেমন: রাগে কাঁপা গলায়, দ্রুত বা soft whisper)"
                  className="w-full rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface)] px-2.5 py-1.5 text-xs text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)]"
                />

                {/* Inline audio tags */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-[var(--gb-text-muted)]">
                    ট্যাগ:
                  </span>
                  {INLINE_AUDIO_TAGS.map((tag) => {
                    const active = activeTags.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleInlineTag(cue, tag.id)}
                        className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                          active
                            ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                            : 'border-[var(--gb-border)] bg-[var(--gb-surface)] text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]'
                        }`}
                      >
                        {tag.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
