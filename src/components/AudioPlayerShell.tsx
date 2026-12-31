import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Check,
  Clock,
  Download,
  FileText,
  Gauge,
  Globe,
  Loader2,
  MoreVertical,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  Settings,
  SkipBack,
  SkipForward,
  Sliders,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useUiText, type AppStrings } from '../data/i18n';
import {
  AUDIO_LANGUAGE_OPTIONS,
  type AudioLanguageCode,
} from '../data/languages';
import type { AudioStory, StoryTrack } from '../data/madamTypes';
import type {
  ActivePlaybackEngine,
  PlaybackState,
  QuotaErrorInfo,
  SceneBlock,
  SleepTimerMode,
} from '../hooks/useAudioDramaPlayer';
import {
  type BlockDurationMap,
  computeBlocksTimeline,
  formatPlaybackClock,
  setBlockDuration,
} from '../services/durationCache';
import {
  clearSfxNotice,
  type SfxNotice,
  subscribeSfxNotice,
} from '../services/sfxCacheService';
import { exportMergedTrackWavFile } from '../services/audioStorage';
import {
  addBookmark,
  type BookmarkItem,
  deleteBookmark,
  loadBookmarks,
  subscribeUserLibrary,
  updateBookmarkNote,
} from '../services/userLibraryService';
import type { AtmosphereSnapshot } from '../utils/ambienceEngine';
import { getStoryTheme } from '../utils/storyThemes';
import { BottomSheet } from './BottomSheet';

interface AudioPlayerShellProps {
  stories: AudioStory[];
  activeStory: AudioStory | undefined;
  activeTrack: StoryTrack | undefined;
  trackIndex: number;
  trackBlocks: SceneBlock[];
  activeBlockIndex: number;
  isPlaying: boolean;
  isLoading: boolean;
  playbackState: PlaybackState;
  isOnline: boolean;
  currentTime: number;
  duration: number;
  audioVolume: number;
  sleepTimerMode: SleepTimerMode;
  sleepTimerRemainingSec: number | null;
  error: string | null;
  quotaError: QuotaErrorInfo | null;
  fallbackNotice: string | null;
  activePlaybackEngine: ActivePlaybackEngine;
  activeProviderUsed: string | null;
  audioLanguage: AudioLanguageCode;
  serverGeminiAvailable: boolean;
  serverCartesiaAvailable?: boolean;
  strings: AppStrings;
  playbackRate: number;
  expressive: boolean;
  ambienceEnabled: boolean;
  ambienceVolume: number;
  atmosphereSnapshot?: AtmosphereSnapshot;
  autoAdvance: boolean;
  cachedTrackCounts: Map<string, number>;
  blockDurations?: BlockDurationMap;
  onSelectStory: (storyId: string) => void;
  onSelectTrack: (idx: number) => void;
  onChangeAudioLanguage: (lang: AudioLanguageCode) => void;
  onTogglePlayPause: () => void;
  onRetry?: () => void;
  onStepTrack: (delta: -1 | 1) => void;
  onStepBlock: (delta: -1 | 1) => void;
  onSeekToBlock?: (blockIndex: number, startTimeSec?: number) => void;
  onSeekTo: (seconds: number) => void;
  onSkipSeconds: (delta: number) => void;
  onUpdatePlaybackRate: (rate: number) => void;
  onChangeAudioVolume: (volume: number) => void;
  onChangeSleepTimer: (mode: SleepTimerMode) => void;
  onToggleExpressive: () => void;
  onToggleAmbience: () => void;
  onChangeAmbienceVolume: (volume: number) => void;
  onPreviewAmbience: () => void;
  onToggleAutoAdvance: () => void;
  onOpenAddStory: () => void;
  onOpenStudioForStory?: (story: AudioStory) => void;
  onOpenSettings: () => void;
  onGenerateTrackAudio?: (trackId: string, forceRegenerate: boolean) => void;
  onDeleteTrackAudio: (trackId: string) => void;
  onDismissFallbackNotice: () => void;
  onClearError: () => void;
  onRestartStory?: () => void;
  onJumpToBookmark?: (trackIndex: number, blockIndex: number, timeSec: number) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

const SLEEP_OPTIONS: Array<{ value: SleepTimerMode; label: string }> = [
  { value: 'off', label: 'বন্ধ' },
  { value: 5, label: '৫ মিনিট' },
  { value: 15, label: '১৫ মিনিট' },
  { value: 30, label: '৩০ মিনিট' },
  { value: 60, label: '৬০ মিনিট' },
  { value: 'episode_end', label: 'পর্ব শেষ' },
];

type ActiveSheet = 'none' | 'speed' | 'sleep' | 'bookmarks' | 'script' | 'more';

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getTtsEngineHint(
  providerUsed: string | null,
  activeEngine: ActivePlaybackEngine
): { label: string; dotClass: string } | null {
  const raw = (providerUsed ?? '').toLowerCase();
  const isOffline =
    activeEngine === 'cache' ||
    raw.includes('অফলাইন ক্যাশ') ||
    raw.includes('সার্ভার ক্যাশ');

  if (!providerUsed && !activeEngine) return null;

  let name: string | null = null;
  let dotClass = 'bg-[var(--gb-accent)]';

  if (raw.includes('cartesia') || raw.includes('sonic') || activeEngine === 'cartesia') {
    name = 'Cartesia Sonic';
    dotClass = 'bg-emerald-500';
  } else if (raw.includes('gemini-2.5-pro') || activeEngine === 'gemini_25_pro') {
    name = 'Gemini 2.5 Pro';
    dotClass = 'bg-sky-500';
  } else if (raw.includes('gemini-2.5-flash') || activeEngine === 'gemini_25_flash') {
    name = 'Gemini 2.5 Flash';
    dotClass = 'bg-sky-500';
  } else if (raw.includes('gemini-3.8-flash-lite')) {
    name = 'Gemini 3.8 Lite';
    dotClass = 'bg-[var(--gb-accent)]';
  } else if (raw.includes('gemini') || activeEngine === 'gemini') {
    name = 'Gemini 3.8';
    dotClass = 'bg-[var(--gb-accent)]';
  } else if (raw.includes('google') || activeEngine === 'google_free') {
    name = 'Google Free';
    dotClass = 'bg-[var(--gb-text-muted)]';
  } else if (activeEngine === 'device' || raw.includes('ডিভাইস')) {
    name = 'ডিভাইস TTS';
    dotClass = 'bg-[var(--gb-text-muted)]';
  } else if (providerUsed) {
    name = providerUsed.split('·')[0].trim();
    dotClass = 'bg-[var(--gb-accent)]';
  }

  if (!name) return null;
  const suffix =
    isOffline && activeEngine !== 'device' && activeEngine !== 'google_free'
      ? ' · অফলাইন'
      : activeEngine === 'google_free'
        ? ' · অনলাইন'
        : '';
  return { label: `${name}${suffix}`, dotClass };
}

function getShortErrorLine(
  error: string | null,
  quotaError: QuotaErrorInfo | null,
  playbackState: PlaybackState
): string {
  if (quotaError?.quotaType === 'RPD') {
    return 'আজকের ফ্রি সীমা শেষ হয়েছে';
  }
  if (quotaError?.quotaType === 'RPM') {
    return `${quotaError.retryAfterSeconds} সেকেন্ড পর আবার চেষ্টা করুন`;
  }
  if (playbackState === 'offline') {
    return 'ইন্টারনেট নেই';
  }
  if (error) {
    const first = error.split(/[.\n।]/)[0]?.trim() || error.trim();
    return first.length > 52 ? `${first.slice(0, 52)}…` : first;
  }
  return 'অডিও চালানো যায়নি';
}

export function AudioPlayerShell({
  stories,
  activeStory,
  activeTrack,
  trackIndex,
  trackBlocks,
  activeBlockIndex,
  isPlaying,
  isLoading,
  playbackState,
  currentTime,
  duration,
  audioVolume,
  sleepTimerMode,
  sleepTimerRemainingSec,
  error,
  quotaError,
  activePlaybackEngine,
  activeProviderUsed,
  audioLanguage,
  strings,
  playbackRate,
  expressive,
  ambienceEnabled,
  ambienceVolume,
  atmosphereSnapshot,
  autoAdvance,
  cachedTrackCounts,
  blockDurations,
  onSelectStory,
  onSelectTrack,
  onChangeAudioLanguage,
  onTogglePlayPause,
  onRetry,
  onStepTrack,
  onStepBlock,
  onSeekToBlock,
  onSeekTo,
  onSkipSeconds,
  onUpdatePlaybackRate,
  onChangeAudioVolume,
  onChangeSleepTimer,
  onToggleExpressive,
  onToggleAmbience,
  onChangeAmbienceVolume,
  onPreviewAmbience,
  onToggleAutoAdvance,
  onOpenAddStory,
  onOpenStudioForStory,
  onOpenSettings,
  onGenerateTrackAudio,
  onDeleteTrackAudio,
  onClearError,
  onRestartStory,
  onJumpToBookmark,
}: AudioPlayerShellProps) {
  const { isEn, t } = useUiText();
  const [openSheet, setOpenSheet] = useState<ActiveSheet>('none');
  const [localMeasuredDurations, setLocalMeasuredDurations] = useState<
    Record<string, number>
  >({});
  const [sfxNotice, setSfxNotice] = useState<SfxNotice | null>(null);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [bookmarkNoteDraft, setBookmarkNoteDraft] = useState('');
  const [editingBookmarkId, setEditingBookmarkId] = useState<string | null>(null);
  const [editingBookmarkText, setEditingBookmarkText] = useState('');
  const [exportingTrackId, setExportingTrackId] = useState<string | null>(null);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const activeScriptBlockRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => subscribeSfxNotice(setSfxNotice), []);

  useEffect(() => {
    const refresh = () => setBookmarks(loadBookmarks(activeStory?.id));
    refresh();
    return subscribeUserLibrary(refresh);
  }, [activeStory?.id]);

  // Smoothly auto-scroll active dialogue block into view whenever script sheet is open
  useEffect(() => {
    if (openSheet !== 'script') return;
    const tid = window.setTimeout(() => {
      activeScriptBlockRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 80);
    return () => window.clearTimeout(tid);
  }, [activeBlockIndex, openSheet]);

  const safeDuration =
    duration > 0 && Number.isFinite(duration) ? duration : 0;
  const hasRealAudio = safeDuration > 0;
  const activeBlockId = trackBlocks[activeBlockIndex]?.id ?? null;

  useEffect(() => {
    if (!activeBlockId || safeDuration <= 0) return;
    setBlockDuration(activeBlockId, safeDuration);
    setLocalMeasuredDurations((prev) => {
      if (
        prev[activeBlockId] !== undefined &&
        Math.abs(prev[activeBlockId] - safeDuration) < 0.25
      ) {
        return prev;
      }
      return { ...prev, [activeBlockId]: safeDuration };
    });
  }, [activeBlockId, safeDuration]);

  const effectiveDurationMap = useMemo<BlockDurationMap>(
    () => ({ ...(blockDurations ?? {}), ...localMeasuredDurations }),
    [blockDurations, localMeasuredDurations]
  );

  // Full-episode continuous timeline using persisted exact durations + text-length estimates
  const episodeTimeline = useMemo(() => {
    const info = computeBlocksTimeline(trackBlocks, effectiveDurationMap, {
      fallbackEstimatedSeconds: activeTrack?.estimatedSeconds,
      activeBlockIndex,
      activeBlockExactSec: safeDuration,
    });
    const count = trackBlocks.length;
    if (count === 0) {
      return {
        durations: [] as number[],
        offsets: [] as number[],
        totalSec: hasRealAudio ? safeDuration : info.totalSec,
        elapsedSec: hasRealAudio ? Math.min(safeDuration, currentTime) : 0,
        isEstimated: !hasRealAudio,
      };
    }

    const clampedActiveIdx = Math.max(
      0,
      Math.min(count - 1, activeBlockIndex)
    );
    const localPos =
      currentTime > 0
        ? Math.max(
            0,
            Math.min(
              info.blockDurations[clampedActiveIdx] ?? safeDuration,
              currentTime
            )
          )
        : 0;
    const elapsedSec = Math.min(
      info.totalSec,
      (info.blockOffsets[clampedActiveIdx] ?? 0) + localPos
    );

    return {
      durations: info.blockDurations,
      offsets: info.blockOffsets,
      totalSec: info.totalSec,
      elapsedSec,
      isEstimated: info.isEstimated,
    };
  }, [
    activeBlockIndex,
    activeTrack?.estimatedSeconds,
    currentTime,
    effectiveDurationMap,
    hasRealAudio,
    safeDuration,
    trackBlocks,
  ]);

  const progressPercent =
    episodeTimeline.totalSec > 0
      ? Math.min(
          100,
          (episodeTimeline.elapsedSec / episodeTimeline.totalSec) * 100
        )
      : 0;

  const handleEpisodeSeek = (targetEpisodeSec: number) => {
    if (trackBlocks.length <= 1) {
      onSeekTo(targetEpisodeSec);
      return;
    }
    const { durations, offsets, totalSec } = episodeTimeline;
    const clampedTarget = Math.max(0, Math.min(totalSec, targetEpisodeSec));
    let targetIdx = Math.max(0, trackBlocks.length - 1);
    for (let i = 0; i < trackBlocks.length; i++) {
      if (clampedTarget < (offsets[i] ?? 0) + (durations[i] ?? 0)) {
        targetIdx = i;
        break;
      }
    }
    const localSec = Math.max(0, clampedTarget - (offsets[targetIdx] ?? 0));
    if (targetIdx === activeBlockIndex) {
      onSeekTo(localSec);
    } else if (onSeekToBlock) {
      onSeekToBlock(targetIdx, localSec);
    } else {
      onSeekTo(localSec);
    }
  };

  const ttsHint = useMemo(
    () => getTtsEngineHint(activeProviderUsed, activePlaybackEngine),
    [activePlaybackEngine, activeProviderUsed]
  );

  const activeTrackCachedCount = activeTrack
    ? cachedTrackCounts.get(activeTrack.id) ?? 0
    : 0;
  const isOnlineOnlyEngine =
    activePlaybackEngine === 'google_free' ||
    activePlaybackEngine === 'device';

  const theme = useMemo(() => getStoryTheme(activeStory), [activeStory]);
  const activeBlock = trackBlocks[activeBlockIndex] ?? trackBlocks[0] ?? null;
  const speakerSummary = useMemo(() => {
    if (!activeBlock || activeBlock.speakers.length === 0) return null;
    return activeBlock.speakers.join(', ');
  }, [activeBlock]);

  const hasError = Boolean(error || quotaError);
  const shortErrorLine = hasError
    ? getShortErrorLine(error, quotaError, playbackState)
    : null;

  const sleepActive = sleepTimerMode !== 'off';
  const speedModified = playbackRate !== 1;

  const handleSaveCurrentBookmark = () => {
    if (!activeStory || !activeTrack) return;
    const snippet =
      activeBlock?.cues
        .map((c) => `${c.speaker}: ${c.text}`)
        .join(' ')
        .slice(0, 110) ?? activeTrack.title;
    addBookmark({
      storyId: activeStory.id,
      trackId: activeTrack.id,
      trackTitle: activeTrack.title,
      trackIndex,
      blockIndex: activeBlockIndex,
      timeSec: Math.max(0, currentTime),
      episodeTimeSec: Math.max(0, episodeTimeline.elapsedSec),
      note: bookmarkNoteDraft,
      snippet,
    });
    setBookmarkNoteDraft('');
  };

  const handleExportEpisode = async (targetTrack: StoryTrack) => {
    if (!activeStory || exportingTrackId) return;
    setExportingTrackId(targetTrack.id);
    setExportFeedback(null);
    try {
      const safeName =
        `${activeStory.title}_${targetTrack.title}`
          .replace(/[^\p{L}\p{N}_-]+/gu, '_')
          .slice(0, 48) || 'episode';
      const msg = await exportMergedTrackWavFile({
        storyId: activeStory.id,
        trackId: targetTrack.id,
        filename: `${safeName}.wav`,
        shareTitle: `${activeStory.title} — ${targetTrack.title}`,
      });
      setExportFeedback(msg);
    } catch (err) {
      setExportFeedback(
        err instanceof Error ? err.message : 'পর্বটি এক্সপোর্ট করা যায়নি।'
      );
    } finally {
      setExportingTrackId(null);
    }
  };

  return (
    <>
      <section
        aria-label="অডিও প্লেয়ার"
        className="mx-auto flex h-full min-h-0 w-full max-w-sm flex-1 flex-col items-center justify-between gap-2 overflow-hidden py-1 sm:gap-3 sm:py-3"
      >
        {/* 1. Large Cover Artwork (shrinks flexibly to fit any screen height) */}
        <div className="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden py-1">
          <div className="aspect-[3/4] h-full max-h-[288px] max-w-[min(70vw,288px)] min-h-0 overflow-hidden rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] shadow-[var(--gb-shadow)]">
            {theme.coverUrl ? (
              <img
                src={theme.coverUrl}
                alt={activeStory?.title ?? 'গল্পের কভার'}
                className="h-full w-full object-cover"
              />
            ) : (
              <div
                className="flex h-full w-full flex-col items-center justify-center gap-3 p-4 text-center"
                style={{ backgroundColor: theme.tintBg }}
              >
                <BookOpen
                  className="h-10 w-10 shrink-0"
                  style={{ color: theme.accentHex }}
                />
                <span className="gb-text-title line-clamp-3 font-serif font-bold text-[var(--gb-text)]">
                  {activeStory?.title ?? 'গল্পের বই'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 2. Story Title & Episode Title */}
        <div className="w-full shrink-0 px-2 pt-1 text-center">
          <h1 className="gb-text-title truncate font-serif font-bold text-[var(--gb-text)]">
            {activeStory?.title ?? 'কোনো গল্প নির্বাচিত নয়'}
          </h1>
          <p className="gb-text-body mt-0.5 truncate text-[var(--gb-text-muted)]">
            {activeTrack?.title ?? 'পর্ব নির্বাচিত নয়'}
          </p>
          {ttsHint && (
            <p
              aria-label={`ভয়েস ইঞ্জিন: ${ttsHint.label}`}
              className="mt-1 flex items-center justify-center gap-1.5 text-[11px] font-medium text-[var(--gb-text-muted)]"
            >
              <span
                className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full ${ttsHint.dotClass}`}
              />
              <span className="truncate">{ttsHint.label}</span>
            </p>
          )}
        </div>

        {/* 3. One-line concise Error Bar (only when an error occurs) */}
        {shortErrorLine && (
          <div
            role="alert"
            className="flex w-full shrink-0 items-center gap-2 rounded-xl border border-[var(--gb-danger)]/40 bg-[var(--gb-danger-soft)] px-3 py-1.5"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-[var(--gb-danger)]" />
            <span className="gb-text-meta min-w-0 flex-1 truncate font-medium text-[var(--gb-danger)]">
              {shortErrorLine}
            </span>
            <button
              type="button"
              onClick={onRetry ?? onTogglePlayPause}
              className="gb-text-meta gb-btn-press shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-[var(--gb-accent)] px-2.5 py-1 font-bold text-[var(--gb-accent-fg)]"
            >
              আবার চেষ্টা
            </button>
            <button
              type="button"
              onClick={onClearError}
              aria-label="বন্ধ করুন"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--gb-danger)] hover:bg-[var(--gb-danger)]/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* 4. Full-Episode Progress Bar & Time */}
        <div className="w-full shrink-0 pt-1">
          <input
            type="range"
            min={0}
            max={episodeTimeline.totalSec > 0 ? episodeTimeline.totalSec : 100}
            step={0.5}
            value={episodeTimeline.elapsedSec}
            disabled={episodeTimeline.totalSec <= 0}
            onChange={(e) => handleEpisodeSeek(Number(e.target.value))}
            aria-label={isEn ? 'Episode audio progress' : 'পর্বের অডিও অগ্রগতি'}
            style={{
              background: `linear-gradient(to right, var(--gb-accent) ${progressPercent}%, var(--gb-border-strong) ${progressPercent}%)`,
            }}
            className="gb-slider w-full cursor-pointer disabled:cursor-default disabled:opacity-45"
          />
          <div className="gb-text-meta mt-1.5 flex items-center justify-between text-[var(--gb-text-muted)] tabular-nums">
            <span>{formatPlaybackClock(episodeTimeline.elapsedSec)}</span>
            {trackBlocks.length > 1 && (
              <span className="text-[11px] opacity-80">
                {strings.partWord} {activeBlockIndex + 1}/{trackBlocks.length}
              </span>
            )}
            <span>
              {formatPlaybackClock(
                episodeTimeline.totalSec,
                episodeTimeline.isEstimated
              )}
            </span>
          </div>
        </div>

        {/* 5. Transport Row: Previous, Play/Pause, Next */}
        <div className="flex w-full shrink-0 items-center justify-center gap-7 sm:gap-8">
          <button
            type="button"
            onClick={() => onStepTrack(-1)}
            disabled={trackIndex <= 0}
            aria-label={isEn ? 'Previous episode' : 'আগের পর্ব'}
            className="gb-btn-press inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full text-[var(--gb-text)] hover:bg-[var(--gb-surface-alt)] disabled:cursor-not-allowed disabled:opacity-30 sm:h-14 sm:w-14"
          >
            <SkipBack className="h-6 w-6 fill-current sm:h-7 sm:w-7" />
          </button>

          <button
            type="button"
            onClick={onTogglePlayPause}
            aria-label={isPlaying ? t('বিরতি', 'Pause') : t('প্লে', 'Play')}
            className="gb-btn-press inline-flex h-16 w-16 cursor-pointer items-center justify-center rounded-full bg-[var(--gb-accent)] text-[var(--gb-accent-fg)] shadow-[var(--gb-shadow)] hover:bg-[var(--gb-accent-hover)] sm:h-[74px] sm:w-[74px]"
          >
            {isLoading || playbackState === 'buffering' ? (
              <Loader2 className="h-7 w-7 animate-spin sm:h-8 sm:w-8" />
            ) : isPlaying ? (
              <Pause className="h-7 w-7 fill-current sm:h-8 sm:w-8" />
            ) : (
              <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onStepTrack(1)}
            disabled={
              !activeStory || trackIndex >= activeStory.tracks.length - 1
            }
            aria-label={isEn ? 'Next episode' : 'পরের পর্ব'}
            className="gb-btn-press inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full text-[var(--gb-text)] hover:bg-[var(--gb-surface-alt)] disabled:cursor-not-allowed disabled:opacity-30 sm:h-14 sm:w-14"
          >
            <SkipForward className="h-6 w-6 fill-current sm:h-7 sm:w-7" />
          </button>
        </div>

        {/* 6. Minimal Bottom Icon Controls: Speed, Timer, Bookmark, Script, More */}
        <div className="flex w-full shrink-0 items-center justify-between px-1 pt-0.5">
          <button
            type="button"
            onClick={() => setOpenSheet('speed')}
            aria-label={t('গতি', 'Speed')}
            className={`gb-btn-press flex min-h-[44px] min-w-[54px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1 ${
              speedModified
                ? 'text-[var(--gb-accent)]'
                : 'text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]'
            }`}
          >
            <Gauge className="h-5 w-5" />
            <span className="text-[11px] font-semibold tabular-nums">
              {speedModified ? `${playbackRate}x` : t('গতি', 'Speed')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setOpenSheet('sleep')}
            aria-label={t('স্লিপ টাইমার', 'Sleep timer')}
            className={`gb-btn-press flex min-h-[44px] min-w-[54px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1 ${
              sleepActive
                ? 'text-[var(--gb-accent)]'
                : 'text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]'
            }`}
          >
            <Clock className="h-5 w-5" />
            <span className="text-[11px] font-semibold tabular-nums">
              {sleepTimerRemainingSec !== null
                ? formatClock(sleepTimerRemainingSec)
                : sleepTimerMode === 'episode_end'
                  ? t('পর্ব শেষ', 'Ep end')
                  : t('টাইমার', 'Timer')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setOpenSheet('bookmarks')}
            aria-label={t('বুকমার্ক ও নোট', 'Bookmarks & Notes')}
            className={`gb-btn-press relative flex min-h-[44px] min-w-[54px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1 ${
              bookmarks.length > 0
                ? 'text-[var(--gb-accent)]'
                : 'text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]'
            }`}
          >
            <Bookmark className={`h-5 w-5 ${bookmarks.length > 0 ? 'fill-current/20' : ''}`} />
            <span className="text-[11px] font-semibold tabular-nums">
              {bookmarks.length > 0
                ? isEn
                  ? `Notes (${bookmarks.length})`
                  : `নোট (${bookmarks.length})`
                : t('বুকমার্ক', 'Saved')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setOpenSheet('script')}
            aria-label={t('চলমান স্ক্রিপ্ট', 'Live script')}
            className="gb-btn-press flex min-h-[44px] min-w-[54px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1 text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]"
          >
            <FileText className="h-5 w-5" />
            <span className="text-[11px] font-semibold">{t('স্ক্রিপ্ট', 'Script')}</span>
          </button>

          <button
            type="button"
            onClick={() => setOpenSheet('more')}
            aria-label={t('আরও', 'More')}
            className="gb-btn-press flex min-h-[44px] min-w-[54px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl px-2 py-1 text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]"
          >
            <MoreVertical className="h-5 w-5" />
            <span className="text-[11px] font-semibold">{t('আরও', 'More')}</span>
          </button>
        </div>

        {sfxNotice && (
          <div
            role="status"
            className={`mt-1 flex w-full max-w-md items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-[11px] ${
              sfxNotice.code === 'rate_limited'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
            }`}
          >
            <span className="min-w-0 truncate">{sfxNotice.message}</span>
            <button
              type="button"
              onClick={clearSfxNotice}
              aria-label="বার্তা বন্ধ করুন"
              className="shrink-0 cursor-pointer text-[var(--gb-text-muted)] hover:text-[var(--gb-text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Bottom Sheet: Playback Speed */}
      <BottomSheet
        open={openSheet === 'speed'}
        title={t('গতি', 'Speed')}
        onClose={() => setOpenSheet('none')}
      >
        <div className="space-y-5">
          <div className="grid grid-cols-5 gap-2">
            {SPEED_OPTIONS.map((rate) => {
              const active = playbackRate === rate;
              return (
                <button
                  key={rate}
                  type="button"
                  onClick={() => {
                    onUpdatePlaybackRate(rate);
                    setOpenSheet('none');
                  }}
                  className={`gb-text-body gb-btn-press flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border font-bold tabular-nums ${
                    active
                      ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                      : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text)] hover:border-[var(--gb-border-strong)]'
                  }`}
                >
                  {rate}x
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-[var(--gb-border)] pt-4">
            <button
              type="button"
              disabled={!hasRealAudio}
              onClick={() => onSkipSeconds(-15)}
              className="gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] font-semibold text-[var(--gb-text)] disabled:opacity-35"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{t('১৫ সে. পেছনে', 'Back 15s')}</span>
            </button>
            <button
              type="button"
              disabled={!hasRealAudio}
              onClick={() => onSkipSeconds(15)}
              className="gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] font-semibold text-[var(--gb-text)] disabled:opacity-35"
            >
              <RotateCw className="h-4 w-4" />
              <span>{t('১৫ সে. সামনে', 'Forward 15s')}</span>
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Bottom Sheet: Sleep Timer */}
      <BottomSheet
        open={openSheet === 'sleep'}
        title={t('স্লিপ টাইমার', 'Sleep Timer')}
        onClose={() => setOpenSheet('none')}
      >
        <div className="divide-y divide-[var(--gb-border)]">
          {SLEEP_OPTIONS.map((opt) => {
            const active = sleepTimerMode === opt.value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => {
                  onChangeSleepTimer(opt.value);
                  setOpenSheet('none');
                }}
                className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 py-2 text-left"
              >
                <span
                  className={`gb-text-body ${
                    active
                      ? 'font-bold text-[var(--gb-accent)]'
                      : 'text-[var(--gb-text)]'
                  }`}
                >
                  {opt.label}
                </span>
                {active && (
                  <span className="inline-flex items-center gap-2">
                    {sleepTimerRemainingSec !== null && (
                      <span className="gb-text-meta font-semibold text-[var(--gb-accent)] tabular-nums">
                        {formatClock(sleepTimerRemainingSec)}
                      </span>
                    )}
                    <Check className="h-5 w-5 text-[var(--gb-accent)]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </BottomSheet>

      {/* Bottom Sheet: Bookmarks & Notes */}
      <BottomSheet
        open={openSheet === 'bookmarks'}
        title={t('বুকমার্ক ও নোট', 'Bookmarks & Notes')}
        onClose={() => setOpenSheet('none')}
        maxHeightClass="max-h-[82dvh]"
      >
        <div className="space-y-4">
          {activeStory && activeTrack && (
            <div className="space-y-2.5 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="gb-text-meta font-semibold text-[var(--gb-text)]">
                  {activeTrack.title} · {formatPlaybackClock(episodeTimeline.elapsedSec)}
                </span>
                {trackBlocks.length > 1 && (
                  <span className="gb-text-meta text-[var(--gb-text-muted)] tabular-nums">
                    অংশ {activeBlockIndex + 1}
                  </span>
                )}
              </div>
              <input
                type="text"
                value={bookmarkNoteDraft}
                onChange={(e) => setBookmarkNoteDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveCurrentBookmark();
                }}
                placeholder="ছোট নোট লিখুন (ঐচ্ছিক)"
                className="gb-text-meta min-h-[42px] w-full rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-3 text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)] focus:border-[var(--gb-accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveCurrentBookmark}
                className="gb-text-meta gb-btn-press inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--gb-accent)] font-bold text-[var(--gb-accent-fg)]"
              >
                <Bookmark className="h-4 w-4" />
                <span>এই মুহূর্তটি সেভ করুন</span>
              </button>
            </div>
          )}

          {bookmarks.length === 0 ? (
            <p className="gb-text-meta py-6 text-center text-[var(--gb-text-muted)]">
              এখনো কোনো বুকমার্ক নেই। প্রিয় সংলাপে ট্যাপ করে সেভ করুন।
            </p>
          ) : (
            <div className="divide-y divide-[var(--gb-border)] overflow-hidden rounded-2xl border border-[var(--gb-border)]">
              {bookmarks.map((bm) => {
                const isEditing = editingBookmarkId === bm.id;
                return (
                  <div key={bm.id} className="space-y-2 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenSheet('none');
                          if (onJumpToBookmark) {
                            onJumpToBookmark(bm.trackIndex, bm.blockIndex, bm.timeSec);
                          } else {
                            if (bm.trackIndex !== trackIndex) {
                              onSelectTrack(bm.trackIndex);
                            }
                            onSeekToBlock?.(bm.blockIndex, bm.timeSec);
                          }
                        }}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <p className="gb-text-meta font-bold text-[var(--gb-accent)] tabular-nums">
                          {bm.trackTitle} · {formatPlaybackClock(bm.episodeTimeSec)}
                        </p>
                        {bm.note && !isEditing && (
                          <p className="gb-text-body mt-0.5 font-medium text-[var(--gb-text)]">
                            {bm.note}
                          </p>
                        )}
                        <p className="gb-text-meta mt-0.5 line-clamp-2 text-[var(--gb-text-muted)]">
                          {bm.snippet}
                        </p>
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditing) {
                              updateBookmarkNote(bm.id, editingBookmarkText);
                              setEditingBookmarkId(null);
                            } else {
                              setEditingBookmarkId(bm.id);
                              setEditingBookmarkText(bm.note);
                            }
                          }}
                          aria-label={isEditing ? 'নোট সেভ করুন' : 'নোট এডিট করুন'}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-accent)]"
                        >
                          {isEditing ? (
                            <Check className="h-4 w-4 text-[var(--gb-accent)]" />
                          ) : (
                            <Pencil className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBookmark(bm.id)}
                          aria-label="বুকমার্ক মুছুন"
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--gb-text-muted)] hover:bg-[var(--gb-danger-soft)] hover:text-[var(--gb-danger)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <input
                        type="text"
                        value={editingBookmarkText}
                        onChange={(e) => setEditingBookmarkText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            updateBookmarkNote(bm.id, editingBookmarkText);
                            setEditingBookmarkId(null);
                          }
                        }}
                        autoFocus
                        placeholder="নোট লিখুন..."
                        className="gb-text-meta min-h-[38px] w-full rounded-lg border border-[var(--gb-accent)] bg-[var(--gb-surface-alt)] px-3 text-[var(--gb-text)] focus:outline-none"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </BottomSheet>

      {/* Bottom Sheet: Live Synced Script */}
      <BottomSheet
        open={openSheet === 'script'}
        title={activeTrack?.title ?? t('চলমান স্ক্রিপ্ট', 'Live Script')}
        onClose={() => setOpenSheet('none')}
        maxHeightClass="max-h-[84dvh]"
      >
        <div className="space-y-3">
          {trackBlocks.length === 0 ? (
            <p className="gb-text-meta py-6 text-center text-[var(--gb-text-muted)]">
              {t('এই পর্বের স্ক্রিপ্ট পাওয়া যায়নি।', 'No script found for this episode.')}
            </p>
          ) : (
            <>
              <p className="gb-text-meta text-[var(--gb-text-muted)]">
                {t(
                  'চলমান অংশটি হাইলাইট হচ্ছে। যেকোনো অংশে ট্যাপ করে সরাসরি শুনুন।',
                  'The active part is highlighted. Tap any part to jump straight there.'
                )}
              </p>
              <div className="space-y-2.5">
                {trackBlocks.map((blk, idx) => {
                  const isActive = idx === activeBlockIndex;
                  return (
                    <button
                      key={blk.id}
                      ref={isActive ? activeScriptBlockRef : null}
                      type="button"
                      onClick={() => {
                        if (onSeekToBlock) {
                          onSeekToBlock(idx, 0);
                        }
                      }}
                      className={`w-full cursor-pointer rounded-2xl border p-3.5 text-left transition-colors ${
                        isActive
                          ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)]'
                          : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)]/50 hover:border-[var(--gb-border-strong)]'
                      }`}
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span
                          className={`gb-text-meta font-bold tabular-nums ${
                            isActive
                              ? 'text-[var(--gb-accent)]'
                              : 'text-[var(--gb-text-muted)]'
                          }`}
                        >
                          অংশ {idx + 1}/{trackBlocks.length}
                          {isActive ? ' · এখন চলছে' : ''}
                        </span>
                        <span className="gb-text-meta text-[var(--gb-text-muted)] tabular-nums">
                          {formatPlaybackClock(episodeTimeline.offsets[idx] ?? 0)}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {blk.cues.map((cue) => (
                          <p
                            key={cue.id}
                            className={`gb-text-body leading-relaxed ${
                              isActive
                                ? 'font-medium text-[var(--gb-text)]'
                                : 'text-[var(--gb-text-secondary)]'
                            }`}
                          >
                            <span className="font-semibold text-[var(--gb-accent)]">
                              {cue.speaker}:{' '}
                            </span>
                            {cue.text}
                          </p>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </BottomSheet>

      {/* Bottom Sheet: More (⋮) — All metadata, episodes, studio, audio controls */}
      <BottomSheet
        open={openSheet === 'more'}
        title={activeStory?.title ?? t('আরও', 'More')}
        onClose={() => setOpenSheet('none')}
        maxHeightClass="max-h-[85dvh]"
      >
        <div className="space-y-6">
          {/* Author & Characters */}
          <div className="space-y-1.5 border-b border-[var(--gb-border)] pb-4">
            <p className="gb-text-body text-[var(--gb-text)]">
              <span className="text-[var(--gb-text-muted)]">{t('রচনা: ', 'Author: ')}</span>
              <span className="font-semibold">
                {activeStory?.author || t('অজানা লেখক', 'Unknown author')}
              </span>
            </p>
            {speakerSummary && (
              <p className="gb-text-meta text-[var(--gb-text-secondary)]">
                <span className="text-[var(--gb-text-muted)]">{t('চরিত্র/কণ্ঠ: ', 'Cast: ')}</span>
                {speakerSummary}
              </p>
            )}
            <p className="gb-text-meta text-[var(--gb-text-muted)] tabular-nums">
              {strings.episodeWord} {trackIndex + 1} /{' '}
              {activeStory?.tracks.length ?? 0}
              {trackBlocks.length > 1
                ? ` · ${strings.partWord} ${activeBlockIndex + 1}/${trackBlocks.length}`
                : ''}
            </p>
          </div>

          {/* Primary Story Actions */}
          <div className="grid grid-cols-2 gap-2.5">
            {activeStory && onOpenStudioForStory && (
              <button
                type="button"
                onClick={() => {
                  setOpenSheet('none');
                  onOpenStudioForStory(activeStory);
                }}
                className="gb-text-body gb-btn-press inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)] hover:border-[var(--gb-accent)]"
              >
                <Sliders className="h-4 w-4 text-[var(--gb-accent)]" />
                <span>{t('ভয়েস স্টুডিও', 'Voice Studio')}</span>
              </button>
            )}

            {activeTrack && onGenerateTrackAudio && !isOnlineOnlyEngine && (
              <button
                type="button"
                onClick={() => {
                  setOpenSheet('none');
                  onGenerateTrackAudio(
                    activeTrack.id,
                    activeTrackCachedCount > 0
                  );
                }}
                className="gb-text-body gb-btn-press inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--gb-accent)] px-3 font-bold text-[var(--gb-accent-fg)]"
              >
                {activeTrackCachedCount > 0 ? (
                  <>
                    <RefreshCw className="h-4 w-4" />
                    <span>{t('আবার তৈরি', 'Regenerate')}</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>{t('অফলাইন তৈরি', 'Build Offline')}</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setOpenSheet('none');
                onOpenAddStory();
              }}
              className="gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)]"
            >
              <Plus className="h-4 w-4 text-[var(--gb-accent)]" />
              <span>{t('নতুন গল্প', 'New Story')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOpenSheet('none');
                onOpenSettings();
              }}
              className="gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)]"
            >
              <Settings className="h-4 w-4 text-[var(--gb-accent)]" />
              <span>{strings.navSettings}</span>
            </button>

            {activeTrack && activeTrackCachedCount > 0 && (
              <button
                type="button"
                disabled={exportingTrackId === activeTrack.id}
                onClick={() => void handleExportEpisode(activeTrack)}
                className="gb-text-body gb-btn-press col-span-2 inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-accent)]/50 bg-[var(--gb-accent-soft)] px-3 font-bold text-[var(--gb-accent)] disabled:opacity-50"
              >
                {exportingTrackId === activeTrack.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>{t('এই পর্ব এক ফাইলে সেভ করুন (WAV/MP3)', 'Export Episode (WAV/MP3)')}</span>
              </button>
            )}

            {exportFeedback && (
              <p className="gb-text-meta col-span-2 text-center font-medium text-[var(--gb-accent)]">
                {exportFeedback}
              </p>
            )}

            {activeStory && onRestartStory && (
              <button
                type="button"
                onClick={() => {
                  setOpenSheet('none');
                  onRestartStory();
                }}
                className="gb-text-body gb-btn-press col-span-2 inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)] hover:border-[var(--gb-accent)]"
              >
                <RotateCcw className="h-4 w-4 text-[var(--gb-accent)]" />
                <span>{t('শুরু থেকে শোনো', 'Restart from beginning')}</span>
              </button>
            )}
          </div>

          {/* Scene Block Stepper (only when track has multiple parts) */}
          {trackBlocks.length > 1 && (
            <div className="flex items-center justify-between border-t border-[var(--gb-border)] pt-4">
              <button
                type="button"
                onClick={() => onStepBlock(-1)}
                disabled={activeBlockIndex <= 0}
                className="gb-text-meta min-h-[40px] cursor-pointer rounded-xl px-3 font-semibold text-[var(--gb-text)] hover:bg-[var(--gb-surface-alt)] disabled:opacity-35"
              >
                {strings.prevPart}
              </button>
              <span className="gb-text-meta text-[var(--gb-text-muted)] tabular-nums">
                {strings.partWord} {activeBlockIndex + 1} / {trackBlocks.length}
              </span>
              <button
                type="button"
                onClick={() => onStepBlock(1)}
                disabled={activeBlockIndex >= trackBlocks.length - 1}
                className="gb-text-meta min-h-[40px] cursor-pointer rounded-xl px-3 font-semibold text-[var(--gb-text)] hover:bg-[var(--gb-surface-alt)] disabled:opacity-35"
              >
                {strings.nextPart}
              </button>
            </div>
          )}

          {/* Quick Audio Settings */}
          <div className="space-y-4 border-t border-[var(--gb-border)] pt-4">
            <div className="flex items-center gap-3">
              {audioVolume === 0 ? (
                <VolumeX className="h-4 w-4 shrink-0 text-[var(--gb-text-muted)]" />
              ) : (
                <Volume2 className="h-4 w-4 shrink-0 text-[var(--gb-accent)]" />
              )}
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                aria-label="কণ্ঠ ভলিউম"
                value={Math.round(audioVolume * 100)}
                onChange={(e) =>
                  onChangeAudioVolume(Number(e.target.value) / 100)
                }
                style={{
                  background: `linear-gradient(to right, var(--gb-accent) ${Math.round(audioVolume * 100)}%, var(--gb-border-strong) ${Math.round(audioVolume * 100)}%)`,
                }}
                className="gb-slider min-w-0 flex-1 cursor-pointer"
              />
              <span className="gb-text-meta w-10 shrink-0 text-right font-semibold text-[var(--gb-text)] tabular-nums">
                {Math.round(audioVolume * 100)}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="relative flex items-center">
                <Globe className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--gb-accent)]" />
                <select
                  value={audioLanguage}
                  onChange={(e) =>
                    onChangeAudioLanguage(e.target.value as AudioLanguageCode)
                  }
                  aria-label={strings.voiceLanguageLabel}
                  className="gb-text-meta min-h-[42px] w-full cursor-pointer rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] pr-2 pl-9 font-semibold text-[var(--gb-text)]"
                >
                  {AUDIO_LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {isEn
                        ? opt.code === 'auto'
                          ? 'Auto (Original)'
                          : opt.englishName.replace(' (Bangladesh)', '')
                        : opt.nativeLabel}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={onToggleExpressive}
                className={`gb-text-meta gb-btn-press min-h-[42px] cursor-pointer rounded-xl border font-bold ${
                  expressive
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                }`}
              >
                {expressive ? 'Drama' : 'Lite'}
              </button>

              <button
                type="button"
                onClick={onToggleAmbience}
                className={`gb-text-meta gb-btn-press min-h-[42px] cursor-pointer rounded-xl border font-bold ${
                  ambienceEnabled
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                }`}
              >
                SFX: {ambienceEnabled ? strings.onText : strings.offText}
              </button>

              <button
                type="button"
                onClick={onToggleAutoAdvance}
                className={`gb-text-meta gb-btn-press min-h-[42px] cursor-pointer rounded-xl border font-bold ${
                  autoAdvance
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                }`}
              >
                {autoAdvance ? strings.autoNextOn : strings.singleEpisode}
              </button>
            </div>

            {ambienceEnabled && (
              <div className="flex items-center gap-2.5 rounded-xl bg-[var(--gb-surface-alt)] px-3 py-2.5">
                <span className="gb-text-meta shrink-0 text-[var(--gb-text-muted)]">
                  {atmosphereSnapshot?.activeSfxLabelBn ?? 'SFX'}
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  aria-label="সাউন্ড ইফেক্ট ভলিউম"
                  value={Math.round(ambienceVolume * 100)}
                  onChange={(e) =>
                    onChangeAmbienceVolume(Number(e.target.value) / 100)
                  }
                  style={{
                    background: `linear-gradient(to right, var(--gb-accent) ${Math.round(ambienceVolume * 100)}%, var(--gb-border-strong) ${Math.round(ambienceVolume * 100)}%)`,
                  }}
                  className="gb-slider min-w-0 flex-1 cursor-pointer"
                />
                <button
                  type="button"
                  onClick={onPreviewAmbience}
                  className="gb-text-meta shrink-0 cursor-pointer font-bold text-[var(--gb-accent)]"
                >
                  টেস্ট
                </button>
              </div>
            )}
          </div>

          {/* Episode List */}
          {activeStory && activeStory.tracks.length > 0 && (
            <div className="border-t border-[var(--gb-border)] pt-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="gb-text-body font-serif font-bold text-[var(--gb-text)]">
                  {strings.playlistTitle}
                </h3>
                <span className="gb-text-meta text-[var(--gb-text-muted)] tabular-nums">
                  {activeStory.tracks.length} {strings.episodesUnit}
                </span>
              </div>
              <div className="divide-y divide-[var(--gb-border)] overflow-hidden rounded-2xl border border-[var(--gb-border)]">
                {activeStory.tracks.map((track, idx) => {
                  const isCurrent = idx === trackIndex;
                  const cachedCount = cachedTrackCounts.get(track.id) ?? 0;
                  return (
                    <div
                      key={track.id}
                      className={`flex items-center ${
                        isCurrent ? 'bg-[var(--gb-accent-soft)]' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTrack(idx);
                          setOpenSheet('none');
                        }}
                        className="flex min-h-[52px] min-w-0 flex-1 cursor-pointer items-center gap-3 px-3.5 py-2 text-left"
                      >
                        <span
                          className={`gb-text-meta w-6 shrink-0 font-bold tabular-nums ${
                            isCurrent
                              ? 'text-[var(--gb-accent)]'
                              : 'text-[var(--gb-text-muted)]'
                          }`}
                        >
                          {track.number.toString().padStart(2, '0')}
                        </span>
                        <span
                          className={`gb-text-body min-w-0 flex-1 truncate ${
                            isCurrent
                              ? 'font-bold text-[var(--gb-accent)]'
                              : 'text-[var(--gb-text)]'
                          }`}
                        >
                          {track.title}
                        </span>
                        <span className="gb-text-meta shrink-0 text-[var(--gb-text-muted)] tabular-nums">
                          {formatClock(track.estimatedSeconds)}
                        </span>
                      </button>

                      {onGenerateTrackAudio && !isOnlineOnlyEngine && (
                        <button
                          type="button"
                          onClick={() =>
                            onGenerateTrackAudio(track.id, cachedCount > 0)
                          }
                          aria-label={
                            cachedCount > 0
                              ? `${track.title} আবার তৈরি`
                              : `${track.title} অফলাইন তৈরি`
                          }
                          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-[var(--gb-text-muted)] hover:text-[var(--gb-accent)]"
                        >
                          {cachedCount > 0 ? (
                            <RefreshCw className="h-4 w-4" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                        </button>
                      )}

                      {cachedCount > 0 && (
                        <button
                          type="button"
                          disabled={exportingTrackId === track.id}
                          onClick={() => void handleExportEpisode(track)}
                          aria-label={`${track.title} এক ফাইলে সেভ`}
                          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-[var(--gb-text-muted)] hover:text-[var(--gb-accent)] disabled:opacity-45"
                        >
                          {exportingTrackId === track.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Save className="h-4 w-4" />
                          )}
                        </button>
                      )}

                      {cachedCount > 0 && (
                        <button
                          type="button"
                          onClick={() => onDeleteTrackAudio(track.id)}
                          aria-label={`${track.title} অডিও মুছুন`}
                          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-[var(--gb-text-muted)] hover:text-[var(--gb-danger)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Switch Story */}
          {stories.length > 1 && (
            <div className="border-t border-[var(--gb-border)] pt-4">
              <h3 className="gb-text-body mb-3 font-serif font-bold text-[var(--gb-text)]">
                অন্য গল্প
              </h3>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {stories.map((story) => {
                  const selected = story.id === activeStory?.id;
                  const stTheme = getStoryTheme(story);
                  return (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() => {
                        onSelectStory(story.id);
                        setOpenSheet('none');
                      }}
                      className="flex w-20 shrink-0 cursor-pointer flex-col items-start gap-1.5 text-left"
                    >
                      <div
                        className={`aspect-[3/4] w-full overflow-hidden rounded-xl border ${
                          selected
                            ? 'border-[var(--gb-accent)] ring-2 ring-[var(--gb-accent)]'
                            : 'border-[var(--gb-border)]'
                        }`}
                      >
                        {stTheme.coverUrl ? (
                          <img
                            src={stTheme.coverUrl}
                            alt={story.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div
                            className="flex h-full w-full items-center justify-center font-serif font-bold"
                            style={{
                              backgroundColor: stTheme.tintBg,
                              color: stTheme.accentHex,
                            }}
                          >
                            {story.title.slice(0, 1)}
                          </div>
                        )}
                      </div>
                      <span
                        className={`gb-text-meta line-clamp-1 w-full font-semibold ${
                          selected
                            ? 'text-[var(--gb-accent)]'
                            : 'text-[var(--gb-text)]'
                        }`}
                      >
                        {story.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </BottomSheet>
    </>
  );
}
