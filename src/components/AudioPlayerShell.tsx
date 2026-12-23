import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  CloudOff,
  Download,
  Globe,
  Info,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Settings,
  SkipBack,
  SkipForward,
  Sliders,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { useMemo } from 'react';
import type { AppStrings } from '../data/i18n';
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
import type { AtmosphereSnapshot } from '../utils/ambienceEngine';
import { getStoryTheme } from '../utils/storyThemes';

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
  onSelectStory: (storyId: string) => void;
  onSelectTrack: (idx: number) => void;
  onChangeAudioLanguage: (lang: AudioLanguageCode) => void;
  onTogglePlayPause: () => void;
  onRetry?: () => void;
  onStepTrack: (delta: -1 | 1) => void;
  onStepBlock: (delta: -1 | 1) => void;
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
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

const SLEEP_OPTIONS: Array<{ value: SleepTimerMode; label: string }> = [
  { value: 'off', label: 'বন্ধ' },
  { value: 5, label: '৫ মি.' },
  { value: 15, label: '১৫ মি.' },
  { value: 30, label: '৩০ মি.' },
  { value: 60, label: '৬০ মি.' },
  { value: 'episode_end', label: 'পর্ব শেষ' },
];

const WAVEFORM_BARS = [
  24, 48, 36, 72, 54, 88, 62, 96, 46, 76, 58, 90, 42, 82, 52, 68, 38, 74, 48,
  30,
];

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getPlaybackStateLabel(state: PlaybackState): {
  label: string;
  tone: 'neutral' | 'accent' | 'success' | 'danger';
} {
  switch (state) {
    case 'loading':
      return { label: 'লোড হচ্ছে...', tone: 'accent' };
    case 'generating':
      return { label: 'অডিও তৈরি হচ্ছে...', tone: 'accent' };
    case 'playing':
      return { label: 'চলছে', tone: 'success' };
    case 'paused':
      return { label: 'বিরতি', tone: 'neutral' };
    case 'buffering':
      return { label: 'বাফারিং...', tone: 'accent' };
    case 'offline':
      return { label: 'অফলাইন', tone: 'danger' };
    case 'failed':
      return { label: 'ব্যর্থ হয়েছে', tone: 'danger' };
    case 'completed':
      return { label: 'সম্পন্ন', tone: 'success' };
    default:
      return { label: 'প্রস্তুত', tone: 'neutral' };
  }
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
  isOnline,
  currentTime,
  duration,
  audioVolume,
  sleepTimerMode,
  sleepTimerRemainingSec,
  error,
  quotaError,
  fallbackNotice,
  activePlaybackEngine,
  activeProviderUsed,
  audioLanguage,
  serverGeminiAvailable,
  serverCartesiaAvailable = false,
  strings,
  playbackRate,
  expressive,
  ambienceEnabled,
  ambienceVolume,
  atmosphereSnapshot,
  autoAdvance,
  cachedTrackCounts,
  onSelectStory,
  onSelectTrack,
  onChangeAudioLanguage,
  onTogglePlayPause,
  onRetry,
  onStepTrack,
  onStepBlock,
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
  onDismissFallbackNotice,
  onClearError,
}: AudioPlayerShellProps) {
  const safeDuration = duration > 0 && Number.isFinite(duration) ? duration : 0;
  const hasRealAudio = safeDuration > 0;
  const remainingSec = hasRealAudio ? Math.max(0, safeDuration - currentTime) : 0;
  const progressPercent = hasRealAudio
    ? Math.min(100, (currentTime / safeDuration) * 100)
    : 0;

  const activeTrackCachedCount = activeTrack
    ? cachedTrackCounts.get(activeTrack.id) ?? 0
    : 0;
  const autoEnginesReady = serverGeminiAvailable || serverCartesiaAvailable;
  const theme = useMemo(() => getStoryTheme(activeStory), [activeStory]);
  const stateMeta = getPlaybackStateLabel(playbackState);

  const activeBlock = trackBlocks[activeBlockIndex] ?? trackBlocks[0] ?? null;
  const speakerSummary = useMemo(() => {
    if (!activeBlock || activeBlock.speakers.length === 0) return null;
    return activeBlock.speakers.join(', ');
  }, [activeBlock]);

  // Strict provider-based storage label
  const providerInfo = useMemo(() => {
    if (activePlaybackEngine === 'google_free') {
      return {
        label: 'Google Free — শুধু অনলাইন',
        detail: 'অস্থায়ী স্ট্রিম · ফোনে সেভ হয়নি',
        offlineCapable: false,
        tone: 'neutral' as const,
      };
    }
    if (activePlaybackEngine === 'device') {
      return {
        label: 'ডিভাইস TTS — ম্যানুয়াল',
        detail: 'অডিও ফাইল তৈরি বা সেভ হয় না',
        offlineCapable: false,
        tone: 'neutral' as const,
      };
    }
    if (activePlaybackEngine === 'inworld') {
      return {
        label: 'Inworld AI — অফলাইন সাপোর্টেড',
        detail: activeProviderUsed || 'inworld-tts-2 · স্থায়ীভাবে সংরক্ষণযোগ্য',
        offlineCapable: true,
        tone: 'success' as const,
      };
    }
    if (activePlaybackEngine === 'gemini_25_flash') {
      return {
        label: 'Gemini 2.5 Flash (Experimental) — অফলাইন',
        detail: activeProviderUsed || 'gemini-2.5-flash-preview-tts',
        offlineCapable: true,
        tone: 'success' as const,
      };
    }
    if (activePlaybackEngine === 'gemini_25_pro') {
      return {
        label: 'Gemini 2.5 Pro (Experimental) — অফলাইন',
        detail: activeProviderUsed || 'gemini-2.5-pro-preview-tts',
        offlineCapable: true,
        tone: 'success' as const,
      };
    }
    if (activePlaybackEngine === 'cartesia') {
      return {
        label: 'Cartesia — অফলাইন সাপোর্টেড',
        detail: activeProviderUsed || 'স্থায়ীভাবে সংরক্ষণযোগ্য',
        offlineCapable: true,
        tone: 'success' as const,
      };
    }
    if (activePlaybackEngine === 'gemini') {
      return {
        label: 'Gemini — অফলাইন সাপোর্টেড',
        detail: activeProviderUsed || 'স্থায়ীভাবে সংরক্ষণযোগ্য',
        offlineCapable: true,
        tone: 'success' as const,
      };
    }
    if (activePlaybackEngine === 'cache') {
      return {
        label: 'অফলাইন ক্যাশ প্রস্তুত',
        detail: activeProviderUsed || 'Gemini/Cartesia সংরক্ষিত অডিও',
        offlineCapable: true,
        tone: 'success' as const,
      };
    }
    return null;
  }, [activePlaybackEngine, activeProviderUsed]);

  const isOnlineOnlyEngine =
    activePlaybackEngine === 'google_free' ||
    activePlaybackEngine === 'device';
  const isAudioActivePlaying =
    playbackState === 'playing' && isPlaying && !isLoading;

  return (
    <div className="space-y-6">
      {/* Story Switcher Strip with mini cover art */}
      <section aria-label="গল্প নির্বাচন">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold tracking-wider text-[var(--gb-text-muted)] uppercase">
            {strings.storiesHeader} ({stories.length})
          </span>
          <button
            type="button"
            onClick={onOpenAddStory}
            className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--gb-accent-soft)] px-3 py-1.5 text-xs font-bold text-[var(--gb-accent)] hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{strings.addStory}</span>
          </button>
        </div>

        <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1.5">
          {stories.map((story) => {
            const selected = story.id === activeStory?.id;
            const stTheme = getStoryTheme(story);
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => onSelectStory(story.id)}
                className={`gb-btn-press flex min-h-[58px] shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl border pr-4 pl-2 py-2 text-left ${
                  selected
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-surface)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface)]/75 hover:border-[var(--gb-border-strong)]'
                }`}
              >
                <div className="h-10 w-8 shrink-0 overflow-hidden rounded-lg bg-[var(--gb-surface-alt)]">
                  {stTheme.coverUrl ? (
                    <img
                      src={stTheme.coverUrl}
                      alt={story.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center font-serif text-sm font-bold"
                      style={{
                        backgroundColor: stTheme.tintBg,
                        color: stTheme.accentHex,
                      }}
                    >
                      {story.title.slice(0, 1)}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <span
                    className={`block whitespace-nowrap font-serif text-sm font-bold ${
                      selected
                        ? 'text-[var(--gb-accent)]'
                        : 'text-[var(--gb-text)]'
                    }`}
                  >
                    {story.title}
                  </span>
                  <span className="block whitespace-nowrap text-[11px] text-[var(--gb-text-muted)] tabular-nums">
                    {stTheme.categoryMeta.labelBn} · {story.tracks.length}{' '}
                    {strings.episodesUnit}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Responsive Layout */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Cinematic Player Deck */}
        <section
          aria-label="এখন বাজছে"
          className="gb-card-elevated overflow-hidden rounded-3xl lg:col-span-7"
          style={{ borderColor: activeStory ? theme.borderTint : undefined }}
        >
          {/* Top Story Artwork + Metadata Header */}
          <div
            className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:p-7"
            style={{
              background: `linear-gradient(155deg, ${theme.surfaceTint} 0%, transparent 65%)`,
            }}
          >
            {/* Large 3:4 Cover Artwork */}
            <div className="mx-auto w-36 shrink-0 sm:mx-0 sm:w-40 md:w-44">
              <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] shadow-lg">
                {theme.coverUrl ? (
                  <img
                    src={theme.coverUrl}
                    alt={activeStory?.title ?? 'গল্পের কভার'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    className="flex h-full w-full flex-col items-center justify-center p-4 text-center"
                    style={{ backgroundColor: theme.tintBg }}
                  >
                    <BookOpen
                      className="mb-2 h-8 w-8"
                      style={{ color: theme.accentHex }}
                    />
                    <span className="font-serif text-base font-bold leading-snug text-[var(--gb-text)]">
                      {activeStory?.title}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Unboxed Metadata & State */}
            <div className="flex min-w-0 flex-1 flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[var(--gb-text-muted)]">
                  <span style={{ color: theme.accentHex }} className="font-bold">
                    {theme.categoryMeta.labelBn} · {activeStory?.title}
                  </span>
                  <span className="tabular-nums">
                    {strings.episodeWord}{' '}
                    {(trackIndex + 1).toString().padStart(2, '0')} /{' '}
                    {(activeStory?.tracks.length ?? 0)
                      .toString()
                      .padStart(2, '0')}
                    {trackBlocks.length > 1
                      ? ` · অংশ ${activeBlockIndex + 1}/${trackBlocks.length}`
                      : ''}
                  </span>
                </div>

                <h1 className="mt-2 font-serif text-2xl leading-snug font-bold text-[var(--gb-text)] sm:text-3xl">
                  {activeTrack?.title ?? 'কোনো পর্ব নির্বাচিত নয়'}
                </h1>

                <p className="mt-1.5 text-xs text-[var(--gb-text-secondary)]">
                  রচনা: {activeStory?.author || 'অজানা লেখক'}
                  {speakerSummary ? ` · চরিত্র/কণ্ঠ: ${speakerSummary}` : ''}
                </p>

                {/* Playback State + Connectivity Line (Zero-pill clean text) */}
                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 font-bold ${
                      stateMeta.tone === 'success'
                        ? 'text-[var(--gb-success)]'
                        : stateMeta.tone === 'danger'
                          ? 'text-[var(--gb-danger)]'
                          : stateMeta.tone === 'accent'
                            ? 'text-[var(--gb-accent)]'
                            : 'text-[var(--gb-text-secondary)]'
                    }`}
                  >
                    {playbackState === 'loading' ||
                    playbackState === 'generating' ||
                    playbackState === 'buffering' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : playbackState === 'offline' ? (
                      <CloudOff className="h-3.5 w-3.5" />
                    ) : playbackState === 'failed' ? (
                      <AlertCircle className="h-3.5 w-3.5" />
                    ) : playbackState === 'completed' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : null}
                    <span>{stateMeta.label}</span>
                  </span>

                  {!isOnline && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--gb-danger)]">
                      <CloudOff className="h-3.5 w-3.5" />
                      <span>ইন্টারনেট নেই</span>
                    </span>
                  )}

                  {providerInfo && (
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        providerInfo.offlineCapable
                          ? 'text-[var(--gb-success)]'
                          : 'text-[var(--gb-text-muted)]'
                      }`}
                    >
                      {providerInfo.offlineCapable ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Wifi className="h-3.5 w-3.5" />
                      )}
                      <span>{providerInfo.label}</span>
                    </span>
                  )}
                </div>

                {/* Offline cache status (ONLY shown for real Gemini/Cartesia saved clips, never online-only) */}
                {!isOnlineOnlyEngine && activeTrackCachedCount > 0 && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--gb-success)]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      অফলাইনে সংরক্ষিত: {activeTrackCachedCount}{' '}
                      {strings.partWord} (Gemini/Cartesia)
                    </span>
                  </p>
                )}
              </div>

              {/* Quick Studio + Offline Action Buttons */}
              <div className="mt-4 flex flex-wrap gap-2">
                {activeTrack && onGenerateTrackAudio && !isOnlineOnlyEngine && (
                  <button
                    type="button"
                    onClick={() =>
                      onGenerateTrackAudio(
                        activeTrack.id,
                        activeTrackCachedCount > 0
                      )
                    }
                    className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--gb-accent-soft)] px-3 py-1.5 text-xs font-bold text-[var(--gb-accent)] hover:opacity-90"
                  >
                    {activeTrackCachedCount > 0 ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>আবার তৈরি (অফলাইন)</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" />
                        <span>অফলাইন তৈরি</span>
                      </>
                    )}
                  </button>
                )}
                {activeStory && onOpenStudioForStory && (
                  <button
                    type="button"
                    onClick={() => onOpenStudioForStory(activeStory)}
                    className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-1.5 text-xs font-bold text-[var(--gb-text)] hover:border-[var(--gb-accent)]"
                  >
                    <Sliders className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                    <span>ভয়েস স্টুডিও</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="px-5 pb-6 sm:px-7 sm:pb-7">
            {/* Truthful Waveform (ONLY animates when real audio is playing; flat empty indicator otherwise) */}
            <div
              aria-hidden="true"
              className="flex h-14 items-end gap-1 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-4 py-2.5"
            >
              {hasRealAudio ? (
                WAVEFORM_BARS.map((pct, i) => (
                  <span
                    key={i}
                    style={{
                      height: `${isAudioActivePlaying ? pct : Math.max(18, Math.round(pct * 0.4))}%`,
                      animationDelay: `${(i % 6) * 110}ms`,
                      backgroundColor: isAudioActivePlaying
                        ? theme.accentHex
                        : undefined,
                    }}
                    className={`flex-1 rounded-full transition-all duration-300 ${
                      isAudioActivePlaying
                        ? 'eq-bar opacity-90'
                        : 'bg-[var(--gb-border-strong)] opacity-60'
                    }`}
                  />
                ))
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[11px] font-medium text-[var(--gb-text-muted)]">
                  {playbackState === 'generating'
                    ? 'ভয়েস তৈরি হচ্ছে — একটু অপেক্ষা করুন...'
                    : playbackState === 'loading'
                      ? 'অডিও লোড হচ্ছে...'
                      : 'প্লে বাটনে চাপ দিলে আসল অডিও ও ওয়েভফর্ম দেখা যাবে'}
                </div>
              )}
            </div>

            {/* Seek Bar — truthful only when real audio duration exists */}
            <div className="mt-5">
              <input
                type="range"
                min={0}
                max={hasRealAudio ? safeDuration : 100}
                step={0.5}
                value={hasRealAudio ? currentTime : 0}
                disabled={!hasRealAudio}
                onChange={(e) => onSeekTo(Number(e.target.value))}
                aria-label="অডিও অগ্রগতি"
                style={{
                  background: `linear-gradient(to right, var(--gb-accent) ${progressPercent}%, var(--gb-border-strong) ${progressPercent}%)`,
                }}
                className="gb-slider w-full cursor-pointer disabled:cursor-default disabled:opacity-50"
              />
              <div className="mt-2 flex items-center justify-between text-xs font-medium text-[var(--gb-text-muted)] tabular-nums">
                <span>{hasRealAudio ? formatClock(currentTime) : '--:--'}</span>
                <span>
                  {hasRealAudio
                    ? `-${formatClock(remainingSec)} / ${formatClock(safeDuration)}`
                    : activeTrack
                      ? `আনুমানিক ~${formatClock(activeTrack.estimatedSeconds)}`
                      : '--:--'}
                </span>
              </div>
            </div>

            {/* Non-blocking Info Notice */}
            {fallbackNotice && !error && !quotaError && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-3.5 text-xs text-[var(--gb-text-secondary)]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gb-accent)]" />
                <div className="flex-1 space-y-1">
                  <p className="leading-relaxed">{fallbackNotice}</p>
                  {!autoEnginesReady && (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="cursor-pointer font-bold text-[var(--gb-accent)] underline"
                    >
                      {strings.openSettingsKey}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onDismissFallbackNotice}
                  className="cursor-pointer font-semibold text-[var(--gb-text-muted)] hover:text-[var(--gb-text)]"
                >
                  বন্ধ
                </button>
              </div>
            )}

            {/* Structured Error / Quota Banner */}
            {(error || quotaError) && (
              <div
                role="alert"
                className="mt-4 space-y-3 rounded-2xl border border-[var(--gb-danger)]/60 bg-[var(--gb-danger-soft)] p-4 text-xs"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gb-danger)]" />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-[var(--gb-text)]">
                      {quotaError?.quotaType === 'RPD'
                        ? 'দৈনিক ফ্রি কোটা পূর্ণ হয়েছে'
                        : quotaError?.quotaType === 'RPM'
                          ? `বিরতি (${quotaError.retryAfterSeconds} সেকেন্ড)`
                          : playbackState === 'offline'
                            ? 'অফলাইন অবস্থায় অডিও পাওয়া যায়নি'
                            : 'অডিও তৈরি বা প্লে করা যায়নি'}
                    </p>
                    <p className="mt-1 leading-relaxed text-[var(--gb-text-secondary)]">
                      {quotaError
                        ? quotaError.autoResumePending
                          ? `ফ্রি সীমা অনুযায়ী ${quotaError.retryAfterSeconds} সেকেন্ড পর স্বয়ংক্রিয়ভাবে আবার চেষ্টা করা হবে।`
                          : quotaError.message
                        : error}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClearError}
                    className="shrink-0 cursor-pointer font-bold text-[var(--gb-danger)] underline"
                  >
                    {quotaError?.autoResumePending ? 'বাতিল' : 'বন্ধ'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={onRetry ?? onTogglePlayPause}
                    className="gb-btn-press inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--gb-accent)] px-4 py-2 text-xs font-bold text-[var(--gb-accent-fg)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>আবার চেষ্টা করুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="gb-btn-press inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-4 py-2 text-xs font-bold text-[var(--gb-text)]"
                  >
                    <Settings className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                    <span>{strings.openSettingsKey}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Main Transport Controls */}
            <div className="mt-6 flex items-center justify-center gap-3 sm:gap-5">
              <button
                type="button"
                onClick={() => onStepTrack(-1)}
                disabled={trackIndex <= 0}
                title="আগের পর্ব"
                aria-label="আগের পর্ব"
                className="gb-btn-press inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)] hover:bg-[var(--gb-surface-hover)] hover:text-[var(--gb-text)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <SkipBack className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => onSkipSeconds(-15)}
                disabled={!hasRealAudio}
                title="১৫ সেকেন্ড পেছনে"
                aria-label="১৫ সেকেন্ড পেছনে"
                className="gb-btn-press relative inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)] hover:bg-[var(--gb-surface-hover)] hover:text-[var(--gb-text)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <RotateCcw className="h-5 w-5" />
                <span className="sr-only">-15s</span>
              </button>

              <button
                type="button"
                onClick={onTogglePlayPause}
                aria-label={isPlaying ? 'বিরতি' : 'প্লে'}
                className="gb-btn-press inline-flex h-[68px] w-[68px] cursor-pointer items-center justify-center rounded-full bg-[var(--gb-accent)] text-[var(--gb-accent-fg)] shadow-lg hover:bg-[var(--gb-accent-hover)]"
              >
                {isLoading || playbackState === 'buffering' ? (
                  <Loader2 className="h-7 w-7 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-7 w-7 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-7 w-7 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onSkipSeconds(15)}
                disabled={!hasRealAudio}
                title="১৫ সেকেন্ড সামনে"
                aria-label="১৫ সেকেন্ড সামনে"
                className="gb-btn-press relative inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)] hover:bg-[var(--gb-surface-hover)] hover:text-[var(--gb-text)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <RotateCw className="h-5 w-5" />
                <span className="sr-only">+15s</span>
              </button>

              <button
                type="button"
                onClick={() => onStepTrack(1)}
                disabled={
                  !activeStory || trackIndex >= activeStory.tracks.length - 1
                }
                title="পরের পর্ব"
                aria-label="পরের পর্ব"
                className="gb-btn-press inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)] hover:bg-[var(--gb-surface-hover)] hover:text-[var(--gb-text)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <SkipForward className="h-5 w-5" />
              </button>
            </div>

            {/* Scene Sub-navigation */}
            {trackBlocks.length > 1 && (
              <div className="mt-4 flex items-center justify-center gap-4 text-xs font-medium text-[var(--gb-text-muted)]">
                <button
                  type="button"
                  onClick={() => onStepBlock(-1)}
                  disabled={activeBlockIndex <= 0}
                  className="min-h-[38px] cursor-pointer rounded-lg px-2.5 hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  আগের অংশ
                </button>
                <span className="tabular-nums">
                  অংশ {activeBlockIndex + 1} / {trackBlocks.length}
                </span>
                <button
                  type="button"
                  onClick={() => onStepBlock(1)}
                  disabled={activeBlockIndex >= trackBlocks.length - 1}
                  className="min-h-[38px] cursor-pointer rounded-lg px-2.5 hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  পরের অংশ
                </button>
              </div>
            )}

            {/* Studio Control Strip: Speed, Sleep Timer, Volume, Language, Drama, SFX */}
            <div className="mt-6 space-y-4 border-t border-[var(--gb-border)] pt-5 text-xs">
              {/* Speed Selector (0.75x - 2x) */}
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                <span className="font-semibold text-[var(--gb-text-muted)]">
                  {strings.speedLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SPEED_OPTIONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onUpdatePlaybackRate(r)}
                      className={`gb-btn-press min-h-[36px] min-w-[52px] cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                        playbackRate === r
                          ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                          : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]'
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Sleep Timer */}
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--gb-text-muted)]">
                  <Clock className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                  <span>স্লিপ টাইমার</span>
                  {sleepTimerRemainingSec !== null && (
                    <span className="font-mono font-bold text-[var(--gb-accent)] tabular-nums">
                      ({formatClock(sleepTimerRemainingSec)})
                    </span>
                  )}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SLEEP_OPTIONS.map((opt) => (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() => onChangeSleepTimer(opt.value)}
                      className={`gb-btn-press min-h-[34px] cursor-pointer whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                        sleepTimerMode === opt.value
                          ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                          : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Main Voice Volume */}
              <div className="flex items-center gap-3">
                <span className="inline-flex w-24 shrink-0 items-center gap-1.5 font-semibold text-[var(--gb-text-muted)]">
                  {audioVolume === 0 ? (
                    <VolumeX className="h-3.5 w-3.5" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                  )}
                  <span>কণ্ঠ ভলিউম</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  aria-label="মূল কণ্ঠ ভলিউম"
                  value={Math.round(audioVolume * 100)}
                  onChange={(e) =>
                    onChangeAudioVolume(Number(e.target.value) / 100)
                  }
                  style={{
                    background: `linear-gradient(to right, var(--gb-accent) ${Math.round(audioVolume * 100)}%, var(--gb-border-strong) ${Math.round(audioVolume * 100)}%)`,
                  }}
                  className="gb-slider min-w-0 flex-1 cursor-pointer"
                />
                <span className="w-10 shrink-0 text-right font-bold tabular-nums text-[var(--gb-text)]">
                  {Math.round(audioVolume * 100)}%
                </span>
              </div>

              {/* Compact Toggles Row */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <label className="flex flex-col gap-1">
                  <span className="font-medium text-[var(--gb-text-muted)]">
                    {strings.voiceLanguageLabel}
                  </span>
                  <div className="relative">
                    <Globe className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--gb-accent)]" />
                    <select
                      value={audioLanguage}
                      onChange={(e) =>
                        onChangeAudioLanguage(
                          e.target.value as AudioLanguageCode
                        )
                      }
                      aria-label={strings.voiceLanguageLabel}
                      className="min-h-[38px] w-full cursor-pointer rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] pr-2 pl-8 text-xs font-bold text-[var(--gb-text)]"
                    >
                      {AUDIO_LANGUAGE_OPTIONS.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.nativeLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>

                <div className="flex flex-col gap-1">
                  <span className="font-medium text-[var(--gb-text-muted)]">
                    {strings.ambienceLabel}
                  </span>
                  <button
                    type="button"
                    onClick={onToggleAmbience}
                    className={`gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 font-bold ${
                      ambienceEnabled
                        ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                        : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                    }`}
                  >
                    {ambienceEnabled ? (
                      <>
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>{strings.onText}</span>
                      </>
                    ) : (
                      <>
                        <VolumeX className="h-3.5 w-3.5" />
                        <span>{strings.offText}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="font-medium text-[var(--gb-text-muted)]">
                    {strings.nextEpisodeLabel}
                  </span>
                  <button
                    type="button"
                    onClick={onToggleAutoAdvance}
                    className={`gb-btn-press min-h-[38px] cursor-pointer rounded-xl border px-2.5 font-bold ${
                      autoAdvance
                        ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                        : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                    }`}
                  >
                    {autoAdvance ? strings.autoNextOn : strings.singleEpisode}
                  </button>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="font-medium text-[var(--gb-text-muted)]">
                    {strings.voiceModeLabel}
                  </span>
                  <button
                    type="button"
                    onClick={onToggleExpressive}
                    className={`gb-btn-press min-h-[38px] cursor-pointer rounded-xl border px-2.5 font-bold ${
                      expressive
                        ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                        : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                    }`}
                  >
                    {expressive ? 'Drama' : 'Lite'}
                  </button>
                </div>
              </div>

              {/* SFX Volume & Test Bar (SFX-only, no continuous ambient noise) */}
              {ambienceEnabled && (
                <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <Volume2 className="h-3.5 w-3.5 shrink-0 text-[var(--gb-accent)]" />
                    <span className="truncate text-[11px] font-semibold text-[var(--gb-text-secondary)]">
                      {atmosphereSnapshot?.moodLabelBn ?? 'সাউন্ড ইফেক্ট'}
                      {atmosphereSnapshot?.activeSfxLabelBn
                        ? ` · ${atmosphereSnapshot.activeSfxLabelBn}`
                        : ''}
                    </span>
                  </div>
                  <div className="flex min-w-[140px] flex-1 items-center gap-2">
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
                    <span className="w-9 shrink-0 text-right text-[11px] font-bold tabular-nums text-[var(--gb-text)]">
                      {Math.round(ambienceVolume * 100)}%
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onPreviewAmbience}
                    className="gb-btn-press inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--gb-accent)] hover:border-[var(--gb-accent)]"
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>টেস্ট শুনুন</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Episode Playlist */}
        <aside
          aria-label={strings.playlistTitle}
          className="gb-card overflow-hidden rounded-3xl lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-[var(--gb-border)] px-5 py-4">
            <div>
              <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
                {strings.playlistTitle}
              </h2>
              <p className="text-[11px] text-[var(--gb-text-muted)]">
                শুধু Gemini/Cartesia অডিও অফলাইনে সেভ থাকে
              </p>
            </div>
            <span className="text-xs font-semibold text-[var(--gb-text-muted)] tabular-nums">
              {activeStory?.tracks.length ?? 0} {strings.episodesUnit}
            </span>
          </div>

          <div className="max-h-[580px] divide-y divide-[var(--gb-border)] overflow-y-auto">
            {activeStory?.tracks.map((track, idx) => {
              const isCurrent = idx === trackIndex;
              const cachedCount = cachedTrackCounts.get(track.id) ?? 0;
              return (
                <div
                  key={track.id}
                  className={`flex items-center transition-colors ${
                    isCurrent
                      ? 'bg-[var(--gb-accent-soft)] text-[var(--gb-text)]'
                      : 'text-[var(--gb-text-secondary)] hover:bg-[var(--gb-surface-alt)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTrack(idx)}
                    className="flex min-h-[62px] flex-1 cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`w-6 shrink-0 font-mono text-xs font-bold tabular-nums ${
                          isCurrent
                            ? 'text-[var(--gb-accent)]'
                            : 'text-[var(--gb-text-muted)]'
                        }`}
                      >
                        {isCurrent && isLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : isCurrent && isPlaying ? (
                          <Volume2 className="h-4 w-4 text-[var(--gb-accent)]" />
                        ) : (
                          track.number.toString().padStart(2, '0')
                        )}
                      </span>

                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-bold ${
                            isCurrent
                              ? 'text-[var(--gb-accent)]'
                              : 'text-[var(--gb-text)]'
                          }`}
                        >
                          {track.title}
                        </p>
                        <p className="truncate text-xs text-[var(--gb-text-muted)]">
                          {cachedCount > 0 ? (
                            <span className="font-semibold text-[var(--gb-success)]">
                              {cachedCount} অংশ অফলাইন
                            </span>
                          ) : (
                            track.subtitle
                          )}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 font-mono text-xs text-[var(--gb-text-muted)] tabular-nums">
                      ~{formatClock(track.estimatedSeconds)}
                    </span>
                  </button>

                  {onGenerateTrackAudio && !isOnlineOnlyEngine && (
                    <button
                      type="button"
                      onClick={() =>
                        onGenerateTrackAudio(track.id, cachedCount > 0)
                      }
                      title={
                        cachedCount > 0
                          ? `${track.title} এর ভয়েস আবার তৈরি করুন`
                          : `${track.title} এর অফলাইন ভয়েস তৈরি করুন`
                      }
                      aria-label={
                        cachedCount > 0
                          ? `${track.title} এর ভয়েস আবার তৈরি করুন`
                          : `${track.title} এর অফলাইন ভয়েস তৈরি করুন`
                      }
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center border-l border-[var(--gb-border)] text-[var(--gb-text-muted)] hover:text-[var(--gb-accent)]"
                    >
                      {cachedCount > 0 ? (
                        <RefreshCw className="h-3.5 w-3.5" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}

                  {cachedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onDeleteTrackAudio(track.id)}
                      title={`${track.title} এর অফলাইন অডিও মুছুন`}
                      aria-label={`${track.title} এর অডিও মুছুন`}
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center border-l border-[var(--gb-border)] text-[var(--gb-text-muted)] hover:text-[var(--gb-danger)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
