import {
  AlertCircle,
  CheckCircle2,
  Globe,
  Info,
  Loader2,
  Pause,
  Play,
  Plus,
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
  strings: AppStrings;
  playbackRate: number;
  expressive: boolean;
  ambienceEnabled: boolean;
  atmosphereSnapshot?: AtmosphereSnapshot;
  autoAdvance: boolean;
  cachedTrackCounts: Map<string, number>;
  onSelectStory: (storyId: string) => void;
  onSelectTrack: (idx: number) => void;
  onChangeAudioLanguage: (lang: AudioLanguageCode) => void;
  onTogglePlayPause: () => void;
  onPlayWithDeviceTts: () => void;
  onStepTrack: (delta: -1 | 1) => void;
  onStepBlock: (delta: -1 | 1) => void;
  onSeekTo: (seconds: number) => void;
  onSkipSeconds: (delta: number) => void;
  onUpdatePlaybackRate: (rate: number) => void;
  onToggleExpressive: () => void;
  onToggleAmbience: () => void;
  onToggleAutoAdvance: () => void;
  onOpenAddStory: () => void;
  onOpenSettings: () => void;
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

const EQ_HEIGHTS = [38, 72, 54, 92, 65, 84, 46, 78, 60, 88, 50, 70];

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
  strings,
  playbackRate,
  expressive,
  ambienceEnabled,
  atmosphereSnapshot,
  autoAdvance,
  cachedTrackCounts,
  onSelectStory,
  onSelectTrack,
  onChangeAudioLanguage,
  onTogglePlayPause,
  onPlayWithDeviceTts,
  onStepTrack,
  onStepBlock,
  onSeekTo,
  onSkipSeconds,
  onUpdatePlaybackRate,
  onToggleExpressive,
  onToggleAmbience,
  onToggleAutoAdvance,
  onOpenAddStory,
  onOpenSettings,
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

  return (
    <div className="space-y-6">
      {/* Compact Story Strip */}
      <section aria-label="গল্প নির্বাচন" className="border-b border-[#262320] pb-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-widest text-[#78716C] uppercase">
            {strings.storiesHeader} ({stories.length})
          </span>
          <button
            type="button"
            onClick={onOpenAddStory}
            className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-xs font-semibold text-[#D95D39] hover:underline"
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
                className={`min-h-[48px] shrink-0 cursor-pointer border px-4 py-2 text-left transition-colors ${
                  selected
                    ? 'border-[#D95D39] bg-[#1E1A18]'
                    : 'border-[#262320] bg-[#161412] hover:border-[#3E3935]'
                }`}
              >
                <span className="block font-serif text-sm font-bold text-[#F4F1EA] whitespace-nowrap">
                  {story.title}
                </span>
                <span className="block text-xs text-[#A8A29E] tabular-nums whitespace-nowrap">
                  {story.tracks.length} {strings.episodesUnit}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Single-Column Phone Audio Deck & Playlist */}
      <div className="grid items-start gap-5">
        {/* Audio Player Deck */}
        <section
          aria-label="এখন বাজছে"
          className="border border-[#262320] bg-[#181614] p-5"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#A8A29E] tabular-nums">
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

          <div className="mt-5">
            <h1 className="font-serif text-2xl leading-snug font-bold text-[#F4F1EA] sm:text-3xl">
              {activeTrack?.title ?? 'কোনো পর্ব নির্বাচিত নয়'}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#A8A29E]">
              {activeTrack?.subtitle && <span>{activeTrack.subtitle}</span>}
              {activePlaybackEngine === 'cache' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#74C69D]">
                    {activeProviderUsed || strings.offlineSaved}
                  </span>
                </>
              )}
              {activePlaybackEngine === 'gemini' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#D95D39]">
                    {activeProviderUsed || strings.serverGeminiBadge}
                  </span>
                </>
              )}
              {activePlaybackEngine === 'cartesia' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#D95D39]">
                    {activeProviderUsed || 'Cartesia Sonic TTS'}
                  </span>
                </>
              )}
              {activePlaybackEngine === 'google_free' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#74C69D]">
                    {activeProviderUsed || 'Google Free TTS'}
                  </span>
                </>
              )}
              {activePlaybackEngine === 'device' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#D95D39]">{strings.deviceVoiceBadge}</span>
                </>
              )}
              {activeTrackCachedCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#D95D39]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {strings.offlineSaved} ({activeTrackCachedCount} {strings.partWord})
                    </span>
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Acoustic Equalizer Bars */}
          <div
            aria-hidden="true"
            className="mt-6 flex h-14 items-end gap-1.5 border-y border-[#262320] py-3"
          >
            {EQ_HEIGHTS.map((pct, i) => (
              <span
                key={i}
                style={{
                  height: `${pct}%`,
                  animationDelay: `${(i % 5) * 140}ms`,
                }}
                className={`flex-1 transition-all duration-300 ${
                  isPlaying && !isLoading
                    ? 'eq-bar bg-[#D95D39]'
                    : 'bg-[#2E2A27] opacity-60'
                }`}
              />
            ))}
          </div>

          {/* Seek Bar */}
          <div className="mt-5">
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
                background: `linear-gradient(to right, #D95D39 ${progressPercent}%, #2E2A27 ${progressPercent}%)`,
              }}
              className="h-2 w-full cursor-pointer appearance-none accent-[#D95D39] disabled:cursor-default"
            />
            <div className="mt-2 flex items-center justify-between text-xs text-[#A8A29E] tabular-nums">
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

          {/* Non-blocking Fallback / Dubbing Info Notice */}
          {fallbackNotice && !error && !quotaError && (
            <div className="mt-5 flex items-start gap-2.5 border border-[#2F2B28] bg-[#141210] p-3 text-xs text-[#D6CFC4]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D39]" />
              <div className="flex-1 space-y-1.5">
                <p className="leading-relaxed">{fallbackNotice}</p>
                {!serverGeminiAvailable && (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="cursor-pointer font-semibold text-[#D95D39] underline"
                  >
                    {strings.openSettingsKey}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onDismissFallbackNotice}
                className="cursor-pointer text-[#78716C] hover:text-[#F4F1EA]"
              >
                {strings.offText}
              </button>
            </div>
          )}

          {/* Quota / Error Banner */}
          {(error || quotaError) && (
            <div
              role="alert"
              className="mt-5 space-y-3 border border-[#D95D39] bg-[#211714] p-3.5 text-xs"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D39]" />
                <div className="flex-1">
                  <p className="font-semibold text-[#F4F1EA]">
                    {quotaError?.quotaType === 'RPD'
                      ? 'দৈনিক ফ্রি কোটা পূর্ণ হয়েছে'
                      : quotaError?.quotaType === 'RPM'
                        ? `বিরতি (${quotaError.retryAfterSeconds} সেকেন্ড)`
                        : 'অডিও ত্রুটি'}
                  </p>
                  <p className="mt-0.5 leading-relaxed text-[#D6CFC4]">
                    {quotaError
                      ? quotaError.autoResumePending
                        ? `ফ্রি সীমা অনুযায়ী ${quotaError.retryAfterSeconds} সেকেন্ড পর স্বয়ংক্রিয়ভাবে অডিও চালু হবে।`
                        : quotaError.message
                      : error}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClearError}
                  className="cursor-pointer font-semibold text-[#D95D39] underline"
                >
                  {quotaError?.autoResumePending ? 'বাতিল' : 'বন্ধ'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onPlayWithDeviceTts}
                  className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 bg-[#D95D39] px-4 py-2 text-xs font-bold text-[#11100F]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>{strings.playWithDeviceTts}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 border border-[#2F2B28] bg-[#181614] px-4 py-2 text-xs font-semibold text-[#F4F1EA]"
                >
                  <Settings className="h-3.5 w-3.5 text-[#D95D39]" />
                  <span>{strings.openSettingsKey}</span>
                </button>
              </div>
            </div>
          )}

          {/* Touch-Friendly Transport Controls (>=44px touch targets) */}
          <div className="mt-6 flex items-center justify-center gap-2 sm:gap-5">
            <button
              type="button"
              onClick={() => onStepTrack(-1)}
              disabled={trackIndex <= 0}
              title="আগের পর্ব"
              aria-label="আগের পর্ব"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center text-[#D6CFC4] transition-colors hover:text-[#F4F1EA] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <SkipBack className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => onSkipSeconds(-15)}
              disabled={safeDuration <= 0}
              title="১৫ সেকেন্ড পেছনে"
              aria-label="১৫ সেকেন্ড পেছনে"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center text-[#A8A29E] transition-colors hover:text-[#F4F1EA] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <RotateCcw className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={onTogglePlayPause}
              aria-label={isPlaying ? 'বিরতি' : 'প্লে'}
              className="inline-flex h-16 w-16 cursor-pointer items-center justify-center rounded-full bg-[#D95D39] text-[#11100F] transition-transform active:scale-95 hover:bg-[#E46F4D]"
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
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center text-[#A8A29E] transition-colors hover:text-[#F4F1EA] disabled:cursor-not-allowed disabled:opacity-30"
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
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center text-[#D6CFC4] transition-colors hover:text-[#F4F1EA] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <SkipForward className="h-5 w-5" />
            </button>
          </div>

          {/* Scene Sub-navigation */}
          {trackBlocks.length > 1 && (
            <div className="mt-5 flex items-center justify-center gap-4 text-xs text-[#A8A29E]">
              <button
                type="button"
                onClick={() => onStepBlock(-1)}
                disabled={activeBlockIndex <= 0}
                className="min-h-[40px] cursor-pointer px-2 underline decoration-[#3A3531] underline-offset-4 hover:text-[#F4F1EA] disabled:cursor-not-allowed disabled:opacity-30"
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
                className="min-h-[40px] cursor-pointer px-2 underline decoration-[#3A3531] underline-offset-4 hover:text-[#F4F1EA] disabled:cursor-not-allowed disabled:opacity-30"
              >
                পরের অংশ
              </button>
            </div>
          )}

          {/* Playback Quick Strip + Multi-Language Selector */}
          <div className="mt-7 space-y-4 border-t border-[#262320] pt-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#221F1D] pb-4">
              <div className="flex items-center gap-2 text-[#A8A29E]">
                <Globe className="h-4 w-4 text-[#D95D39]" />
                <span className="font-semibold text-[#F4F1EA]">
                  {strings.voiceLanguageLabel}
                </span>
              </div>
              <select
                value={audioLanguage}
                onChange={(e) =>
                  onChangeAudioLanguage(e.target.value as AudioLanguageCode)
                }
                aria-label={strings.voiceLanguageLabel}
                className="min-h-[38px] cursor-pointer border border-[#2F2B28] bg-[#11100F] px-3 py-1.5 text-xs font-semibold text-[#F4F1EA] focus:border-[#D95D39] focus:outline-none"
              >
                {AUDIO_LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[#78716C]">{strings.speedLabel}</span>
                <div className="flex gap-1">
                  {[0.9, 1, 1.2, 1.5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onUpdatePlaybackRate(r)}
                      className={`min-h-[36px] flex-1 cursor-pointer border px-1.5 py-1 font-semibold tabular-nums ${
                        playbackRate === r
                          ? 'border-[#D95D39] bg-[#D95D39] text-[#11100F]'
                          : 'border-[#2E2A27] text-[#A8A29E] hover:text-[#F4F1EA]'
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[#78716C]">{strings.ambienceLabel}</span>
                <button
                  type="button"
                  onClick={onToggleAmbience}
                  className={`inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1.5 border px-2.5 py-1 font-semibold ${
                    ambienceEnabled
                      ? 'border-[#D95D39] bg-[#241A17] text-[#F4F1EA]'
                      : 'border-[#2E2A27] text-[#A8A29E] hover:text-[#F4F1EA]'
                  }`}
                >
                  {ambienceEnabled ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#D95D39]" />
                      <span>{strings.onText}</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5" />
                      <span>{strings.offText}</span>
                    </>
                  )}
                </button>
                {ambienceEnabled && atmosphereSnapshot && (
                  <span className="truncate text-[10px] text-[#A8A29E]">
                    {atmosphereSnapshot.moodLabelBn}
                    {atmosphereSnapshot.activeSfxLabelBn
                      ? ` · SFX: ${atmosphereSnapshot.activeSfxLabelBn}`
                      : ''}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[#78716C]">{strings.nextEpisodeLabel}</span>
                <button
                  type="button"
                  onClick={onToggleAutoAdvance}
                  className={`min-h-[36px] cursor-pointer border px-2.5 py-1 font-semibold ${
                    autoAdvance
                      ? 'border-[#D95D39] bg-[#241A17] text-[#F4F1EA]'
                      : 'border-[#2E2A27] text-[#A8A29E] hover:text-[#F4F1EA]'
                  }`}
                >
                  {autoAdvance ? strings.autoNextOn : strings.singleEpisode}
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[#78716C]">{strings.voiceModeLabel}</span>
                <button
                  type="button"
                  onClick={onToggleExpressive}
                  className={`min-h-[36px] cursor-pointer border px-2.5 py-1 font-semibold ${
                    expressive
                      ? 'border-[#D95D39] bg-[#241A17] text-[#F4F1EA]'
                      : 'border-[#2E2A27] text-[#A8A29E] hover:text-[#F4F1EA]'
                  }`}
                >
                  {expressive ? 'Drama' : 'Lite'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Playlist / Tracklist */}
        <aside
          aria-label={strings.playlistTitle}
          className="border border-[#262320] bg-[#161412]"
        >
          <div className="flex items-center justify-between border-b border-[#262320] px-5 py-4">
            <h2 className="font-serif text-lg font-bold text-[#F4F1EA]">
              {strings.playlistTitle}
            </h2>
            <span className="text-xs text-[#78716C] tabular-nums">
              {activeStory?.tracks.length ?? 0}
              {strings.tracksUnit}
            </span>
          </div>

          <div className="max-h-[460px] divide-y divide-[#221F1D] overflow-y-auto">
            {activeStory?.tracks.map((track, idx) => {
              const isCurrent = idx === trackIndex;
              const cachedCount = cachedTrackCounts.get(track.id) ?? 0;
              return (
                <div
                  key={track.id}
                  className={`flex items-center transition-colors ${
                    isCurrent
                      ? 'bg-[#221D1A] text-[#F4F1EA]'
                      : 'text-[#D6CFC4] hover:bg-[#1C1917]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTrack(idx)}
                    className="flex min-h-[56px] flex-1 cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`w-6 shrink-0 font-mono text-xs font-semibold tabular-nums ${
                          isCurrent ? 'text-[#D95D39]' : 'text-[#78716C]'
                        }`}
                      >
                        {isCurrent && isLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : isCurrent && isPlaying ? (
                          <Volume2 className="h-4 w-4 text-[#D95D39]" />
                        ) : (
                          track.number.toString().padStart(2, '0')
                        )}
                      </span>

                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-semibold ${
                            isCurrent ? 'text-[#D95D39]' : 'text-[#F4F1EA]'
                          }`}
                        >
                          {track.title}
                        </p>
                        <p className="truncate text-xs text-[#78716C]">
                          {cachedCount > 0
                            ? `${cachedCount} অংশ অফলাইন`
                            : track.subtitle}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 font-mono text-xs text-[#78716C] tabular-nums">
                      ~{formatClock(track.estimatedSeconds)}
                    </span>
                  </button>

                  {cachedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onDeleteTrackAudio(track.id)}
                      title={`${track.title} এর ক্যাশ অডিও মুছুন`}
                      aria-label={`${track.title} এর অডিও মুছুন`}
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center border-l border-[#221F1D] text-[#78716C] hover:text-[#D95D39]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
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
