import {
  AlertCircle,
  CheckCircle2,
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
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppStrings } from '../data/i18n';
import {
  AUDIO_LANGUAGE_OPTIONS,
  type AudioLanguageCode,
} from '../data/languages';
import type { AudioStory, StoryTrack } from '../data/madamTypes';
import type {
  ActivePlaybackEngine,
  QuotaErrorInfo,
  SceneBlock,
} from '../hooks/useAudioDramaPlayer';
import type { AtmosphereSnapshot } from '../utils/ambienceEngine';

interface AudioPlayerShellProps {
  stories: AudioStory[];
  activeStory: AudioStory | undefined;
  activeTrack: StoryTrack | undefined;
  trackIndex: number;
  trackBlocks: SceneBlock[];
  activeBlockIndex: number;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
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
  onToggleExpressive: () => void;
  onToggleAmbience: () => void;
  onChangeAmbienceVolume: (volume: number) => void;
  onPreviewAmbience: () => void;
  onToggleAutoAdvance: () => void;
  onOpenAddStory: () => void;
  onOpenSettings: () => void;
  onGenerateTrackAudio?: (trackId: string, forceRegenerate: boolean) => void;
  onDeleteTrackAudio: (trackId: string) => void;
  onDismissFallbackNotice: () => void;
  onClearError: () => void;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

const EQ_HEIGHTS = [36, 70, 52, 92, 64, 86, 44, 78, 58, 90, 48, 72];

export function AudioPlayerShell({
  stories,
  activeStory,
  activeTrack,
  trackIndex,
  trackBlocks,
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
  onToggleExpressive,
  onToggleAmbience,
  onChangeAmbienceVolume,
  onPreviewAmbience,
  onToggleAutoAdvance,
  onOpenAddStory,
  onOpenSettings,
  onGenerateTrackAudio,
  onDeleteTrackAudio,
  onDismissFallbackNotice,
  onClearError,
}: AudioPlayerShellProps) {
  const safeDuration = duration > 0 ? duration : 0;
  const progressPercent =
    safeDuration > 0 ? Math.min(100, (currentTime / safeDuration) * 100) : 0;
  const activeTrackCachedCount = activeTrack
    ? cachedTrackCounts.get(activeTrack.id) ?? 0
    : 0;
  const autoEnginesReady = serverGeminiAvailable || serverCartesiaAvailable;

  return (
    <div className="space-y-6">
      {/* Compact Story Strip */}
      <section aria-label="গল্প নির্বাচন">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold tracking-wider text-[var(--gb-text-muted)] uppercase">
            {strings.storiesHeader} ({stories.length})
          </span>
          <button
            type="button"
            onClick={onOpenAddStory}
            className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--gb-accent-soft)] px-3 py-1.5 text-xs font-bold text-[var(--gb-accent)] hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{strings.addStory}</span>
          </button>
        </div>

        <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
          {stories.map((story) => {
            const selected = story.id === activeStory?.id;
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => onSelectStory(story.id)}
                className={`gb-btn-press min-h-[54px] shrink-0 cursor-pointer rounded-2xl border px-4 py-2.5 text-left ${
                  selected
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface)] hover:border-[var(--gb-border-strong)]'
                }`}
              >
                <span
                  className={`block whitespace-nowrap font-serif text-sm font-bold ${
                    selected
                      ? 'text-[var(--gb-accent)]'
                      : 'text-[var(--gb-text)]'
                  }`}
                >
                  {story.title}
                </span>
                <span className="block whitespace-nowrap text-xs text-[var(--gb-text-muted)] tabular-nums">
                  {story.tracks.length} {strings.episodesUnit}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Responsive Layout: Single column on mobile, 2-column on wide PC */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Audio Player Deck */}
        <section
          aria-label="এখন বাজছে"
          className="gb-card-elevated rounded-3xl p-5 sm:p-7 lg:col-span-7"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs font-medium text-[var(--gb-text-muted)] tabular-nums">
            <span>
              {activeStory?.title} · {activeStory?.author}
            </span>
            <span>
              {strings.episodeWord} {(trackIndex + 1).toString().padStart(2, '0')} /{' '}
              {(activeStory?.tracks.length ?? 0).toString().padStart(2, '0')}
              {trackBlocks.length > 1
                ? ` · ${strings.partWord} ${activeBlockIndex + 1}/${trackBlocks.length}`
                : ''}
            </span>
          </div>

          <div className="mt-4">
            <h1 className="font-serif text-2xl leading-snug font-bold text-[var(--gb-text)] sm:text-3xl">
              {activeTrack?.title ?? 'কোনো পর্ব নির্বাচিত নয়'}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--gb-text-secondary)]">
              {activeTrack?.subtitle && <span>{activeTrack.subtitle}</span>}
              {activePlaybackEngine === 'cache' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[var(--gb-success)]">
                    {activeProviderUsed || strings.offlineSaved}
                  </span>
                </>
              )}
              {activePlaybackEngine === 'gemini' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[var(--gb-accent)]">
                    {activeProviderUsed || strings.serverGeminiBadge}
                  </span>
                </>
              )}
              {activePlaybackEngine === 'cartesia' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[var(--gb-accent)]">
                    {activeProviderUsed || 'Cartesia Sonic TTS'}
                  </span>
                </>
              )}
              {activePlaybackEngine === 'google_free' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[var(--gb-success)]">
                    {activeProviderUsed || 'Google Free TTS'}
                  </span>
                </>
              )}
              {activePlaybackEngine === 'device' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[var(--gb-accent)]">
                    {strings.deviceVoiceBadge}
                  </span>
                </>
              )}
              {activeTrackCachedCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--gb-success)]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {strings.offlineSaved} ({activeTrackCachedCount}{' '}
                      {strings.partWord})
                    </span>
                  </span>
                </>
              )}
              {activeTrack && onGenerateTrackAudio && (
                <button
                  type="button"
                  onClick={() =>
                    onGenerateTrackAudio(
                      activeTrack.id,
                      activeTrackCachedCount > 0
                    )
                  }
                  className="gb-btn-press inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--gb-accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--gb-accent)] hover:opacity-90"
                >
                  {activeTrackCachedCount > 0 ? (
                    <>
                      <RefreshCw className="h-3 w-3" />
                      <span>ভয়েস আবার তৈরি</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3 w-3" />
                      <span>ভয়েস তৈরি করুন</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Acoustic Equalizer Bars */}
          <div
            aria-hidden="true"
            className="mt-6 flex h-16 items-end gap-1.5 rounded-2xl bg-[var(--gb-surface-alt)] px-4 py-3"
          >
            {EQ_HEIGHTS.map((pct, i) => (
              <span
                key={i}
                style={{
                  height: `${pct}%`,
                  animationDelay: `${(i % 5) * 140}ms`,
                }}
                className={`flex-1 rounded-full transition-opacity duration-300 ${
                  isPlaying && !isLoading
                    ? 'eq-bar bg-[var(--gb-accent)] opacity-90'
                    : 'bg-[var(--gb-border-strong)] opacity-55'
                }`}
              />
            ))}
          </div>

          {/* Seek Bar */}
          <div className="mt-6">
            <input
              type="range"
              min={0}
              max={safeDuration || 100}
              step={0.5}
              value={safeDuration > 0 ? currentTime : 0}
              disabled={safeDuration <= 0}
              onChange={(e) => onSeekTo(Number(e.target.value))}
              aria-label="অডিও অগ্রগতি"
              style={{
                background: `linear-gradient(to right, var(--gb-accent) ${progressPercent}%, var(--gb-border-strong) ${progressPercent}%)`,
              }}
              className="gb-slider w-full cursor-pointer disabled:cursor-default"
            />
            <div className="mt-2 flex items-center justify-between text-xs font-medium text-[var(--gb-text-muted)] tabular-nums">
              <span>{formatClock(currentTime)}</span>
              <span>
                {safeDuration > 0
                  ? formatClock(safeDuration)
                  : activeTrack
                    ? `~${formatClock(activeTrack.estimatedSeconds)}`
                    : '0:00'}
              </span>
            </div>
          </div>

          {/* Non-blocking Info Notice */}
          {fallbackNotice && !error && !quotaError && (
            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-3.5 text-xs text-[var(--gb-text-secondary)]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gb-accent)]" />
              <div className="flex-1 space-y-1.5">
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
                {strings.offText}
              </button>
            </div>
          )}

          {/* Error / Quota Banner with Clear Retry Button */}
          {(error || quotaError) && (
            <div
              role="alert"
              className="mt-5 space-y-3 rounded-2xl border border-[var(--gb-danger)] bg-[var(--gb-danger-soft)] p-4 text-xs"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gb-danger)]" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-[var(--gb-text)]">
                    {quotaError?.quotaType === 'RPD'
                      ? 'দৈনিক ফ্রি কোটা পূর্ণ হয়েছে'
                      : quotaError?.quotaType === 'RPM'
                        ? `বিরতি (${quotaError.retryAfterSeconds} সেকেন্ড)`
                        : 'অডিও তৈরি হয়নি'}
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
                  className="gb-btn-press inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--gb-accent)] px-4 py-2 text-xs font-bold text-[var(--gb-accent-fg)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>আবার চেষ্টা করুন</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="gb-btn-press inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-4 py-2 text-xs font-bold text-[var(--gb-text)]"
                >
                  <Settings className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                  <span>{strings.openSettingsKey}</span>
                </button>
              </div>
            </div>
          )}

          {/* Large Clear Transport Controls */}
          <div className="mt-7 flex items-center justify-center gap-3 sm:gap-5">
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
              disabled={safeDuration <= 0}
              title="১৫ সেকেন্ড পেছনে"
              aria-label="১৫ সেকেন্ড পেছনে"
              className="gb-btn-press inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[var(--gb-surface-alt)] text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-hover)] hover:text-[var(--gb-text)] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <RotateCcw className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={onTogglePlayPause}
              aria-label={isPlaying ? 'বিরতি' : 'প্লে'}
              style={{ boxShadow: '0 10px 26px -8px var(--gb-accent)' }}
              className="gb-btn-press inline-flex h-[68px] w-[68px] cursor-pointer items-center justify-center rounded-full bg-[var(--gb-accent)] text-[var(--gb-accent-fg)] hover:bg-[var(--gb-accent-hover)]"
            >
              {isLoading ? (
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
              disabled={safeDuration <= 0}
              title="১৫ সেকেন্ড সামনে"
              aria-label="১৫ সেকেন্ড সামনে"
              className="gb-btn-press inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[var(--gb-surface-alt)] text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-hover)] hover:text-[var(--gb-text)] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <RotateCw className="h-5 w-5" />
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
            <div className="mt-5 flex items-center justify-center gap-4 text-xs font-medium text-[var(--gb-text-muted)]">
              <button
                type="button"
                onClick={() => onStepBlock(-1)}
                disabled={activeBlockIndex <= 0}
                className="min-h-[40px] cursor-pointer rounded-lg px-2.5 hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)] disabled:cursor-not-allowed disabled:opacity-35"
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
                className="min-h-[40px] cursor-pointer rounded-lg px-2.5 hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)] disabled:cursor-not-allowed disabled:opacity-35"
              >
                পরের অংশ
              </button>
            </div>
          )}

          {/* Playback Quick Strip */}
          <div className="mt-7 space-y-4 border-t border-[var(--gb-border)] pt-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[var(--gb-text-secondary)]">
                <Globe className="h-4 w-4 text-[var(--gb-accent)]" />
                <span className="font-bold text-[var(--gb-text)]">
                  {strings.voiceLanguageLabel}
                </span>
              </div>
              <select
                value={audioLanguage}
                onChange={(e) =>
                  onChangeAudioLanguage(e.target.value as AudioLanguageCode)
                }
                aria-label={strings.voiceLanguageLabel}
                className="min-h-[40px] cursor-pointer rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-1.5 text-xs font-bold text-[var(--gb-text)] focus:border-[var(--gb-accent)] focus:outline-none"
              >
                {AUDIO_LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="flex flex-col gap-1.5">
                <span className="font-medium text-[var(--gb-text-muted)]">
                  {strings.speedLabel}
                </span>
                <div className="flex gap-1">
                  {[0.9, 1, 1.2, 1.5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onUpdatePlaybackRate(r)}
                      className={`gb-btn-press min-h-[38px] flex-1 cursor-pointer rounded-lg border px-1 py-1 text-[11px] font-bold tabular-nums ${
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

              <div className="flex flex-col gap-1.5">
                <span className="font-medium text-[var(--gb-text-muted)]">
                  {strings.ambienceLabel}
                </span>
                <button
                  type="button"
                  onClick={onToggleAmbience}
                  className={`gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1 font-bold ${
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

              <div className="flex flex-col gap-1.5">
                <span className="font-medium text-[var(--gb-text-muted)]">
                  {strings.nextEpisodeLabel}
                </span>
                <button
                  type="button"
                  onClick={onToggleAutoAdvance}
                  className={`gb-btn-press min-h-[38px] cursor-pointer rounded-xl border px-2.5 py-1 font-bold ${
                    autoAdvance
                      ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                      : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                  }`}
                >
                  {autoAdvance ? strings.autoNextOn : strings.singleEpisode}
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="font-medium text-[var(--gb-text-muted)]">
                  {strings.voiceModeLabel}
                </span>
                <button
                  type="button"
                  onClick={onToggleExpressive}
                  className={`gb-btn-press min-h-[38px] cursor-pointer rounded-xl border px-2.5 py-1 font-bold ${
                    expressive
                      ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                      : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                  }`}
                >
                  {expressive ? 'Drama' : 'Lite'}
                </button>
              </div>
            </div>

            {ambienceEnabled && (
              <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 py-2">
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
        </section>

        {/* Playlist / Tracklist */}
        <aside
          aria-label={strings.playlistTitle}
          className="gb-card overflow-hidden rounded-3xl lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-[var(--gb-border)] px-5 py-4">
            <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
              {strings.playlistTitle}
            </h2>
            <span className="text-xs font-semibold text-[var(--gb-text-muted)] tabular-nums">
              {activeStory?.tracks.length ?? 0}
              {strings.tracksUnit}
            </span>
          </div>

          <div className="max-h-[520px] divide-y divide-[var(--gb-border)] overflow-y-auto">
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
                    className="flex min-h-[60px] flex-1 cursor-pointer items-center justify-between gap-3 px-5 py-3 text-left"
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
                          {cachedCount > 0
                            ? `${cachedCount} অংশ অফলাইন`
                            : track.subtitle}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 font-mono text-xs text-[var(--gb-text-muted)] tabular-nums">
                      ~{formatClock(track.estimatedSeconds)}
                    </span>
                  </button>

                  {onGenerateTrackAudio && (
                    <button
                      type="button"
                      onClick={() =>
                        onGenerateTrackAudio(track.id, cachedCount > 0)
                      }
                      title={
                        cachedCount > 0
                          ? `${track.title} এর ভয়েস আবার তৈরি করুন`
                          : `${track.title} এর ভয়েস তৈরি করুন`
                      }
                      aria-label={
                        cachedCount > 0
                          ? `${track.title} এর ভয়েস আবার তৈরি করুন`
                          : `${track.title} এর ভয়েস তৈরি করুন`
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
                      title={`${track.title} এর ক্যাশ অডিও মুছুন`}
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
