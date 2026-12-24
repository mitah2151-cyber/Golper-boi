import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  Headphones,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AppStrings } from '../data/i18n';
import type { AudioStory } from '../data/madamTypes';
import { inferStoryDefaultVoice } from '../data/storiesRegistry';
import {
  type AutoBuildState,
  buildTrackSceneBlocks,
} from '../hooks/useAudioDramaPlayer';
import { formatBytesBn } from '../services/audioStorage';
import {
  buildLocalStoryHtml,
  exportLocalHtmlFile,
} from '../services/backupService';
import {
  getSortedRecentHistory,
  type PlaybackHistoryMap,
} from '../utils/playbackHistory';
import {
  getStoryTheme,
  STORY_CATEGORIES,
  type StoryCategory,
} from '../utils/storyThemes';

interface StoriesLibraryViewProps {
  stories: AudioStory[];
  activeStoryId?: string;
  storageByStory: Map<string, { clipCount: number; totalBytes: number }>;
  byTrackId?: Map<string, number>;
  autoBuildState?: AutoBuildState;
  playbackHistory?: PlaybackHistoryMap;
  deletedBuiltinsCount?: number;
  strings?: AppStrings;
  onPlayStory: (storyId: string) => void;
  onResumeStory?: (storyId: string) => void;
  onPlayStoryTrack?: (storyId: string, trackIndex: number) => void;
  onAddNewStory: () => void;
  onEditStory: (story: AudioStory) => void;
  onDeleteStory: (storyId: string) => void;
  onRestoreBuiltinStories?: () => void;
  onGenerateStoryAudio?: (story: AudioStory) => void;
  onRegenerateStoryAudio?: (story: AudioStory) => void;
  onCancelAutoBuild?: (storyId: string) => void;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function StoriesLibraryView({
  stories,
  activeStoryId,
  storageByStory,
  byTrackId,
  autoBuildState,
  playbackHistory = {},
  deletedBuiltinsCount = 0,
  strings,
  onPlayStory,
  onResumeStory,
  onPlayStoryTrack,
  onAddNewStory,
  onEditStory,
  onDeleteStory,
  onRestoreBuiltinStories,
  onGenerateStoryAudio,
  onRegenerateStoryAudio,
  onCancelAutoBuild,
}: StoriesLibraryViewProps) {
  const [scriptModalStory, setScriptModalStory] = useState<AudioStory | null>(
    null
  );
  const [confirmDeleteStory, setConfirmDeleteStory] =
    useState<AudioStory | null>(null);
  const [expandedStoryId, setExpandedStoryId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    'all' | StoryCategory
  >('all');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const validStoryIds = useMemo(
    () => new Set(stories.map((s) => s.id)),
    [stories]
  );

  const recentEntries = useMemo(
    () => getSortedRecentHistory(playbackHistory, validStoryIds),
    [playbackHistory, validStoryIds]
  );

  const continueEntry = recentEntries.find((e) => !e.completed) ?? null;
  const continueStory = continueEntry
    ? stories.find((s) => s.id === continueEntry.storyId) ?? null
    : null;

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stories.filter((story) => {
      const theme = getStoryTheme(story);
      if (selectedCategory !== 'all' && theme.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const hay = `${story.title} ${story.author} ${theme.descriptionBn} ${theme.categoryMeta.labelBn} ${theme.categoryMeta.labelEn}`.toLowerCase();
      return hay.includes(q);
    });
  }, [searchQuery, selectedCategory, stories]);

  const handleCopyHtml = async (story: AudioStory) => {
    const html = buildLocalStoryHtml(story);
    try {
      await navigator.clipboard.writeText(html);
      setCopiedId(story.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      setStatusMsg('ক্লিপবোর্ডে কপি করা যায়নি, ডাউনলোড বাটন ব্যবহার করুন।');
    }
  };

  const handleExportHtml = async (story: AudioStory) => {
    try {
      const msg = await exportLocalHtmlFile(story);
      setStatusMsg(`${story.title}: ${msg}`);
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : 'HTML এক্সপোর্ট ব্যর্থ হয়েছে।'
      );
    }
  };

  return (
    <section className="space-y-7">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--gb-border)] pb-5">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[var(--gb-text)] sm:text-3xl">
            {strings?.libraryTitle ?? 'গল্প লাইব্রেরি'}
          </h1>
          <p className="mt-1 text-sm text-[var(--gb-text-muted)]">
            মোট {stories.length}টি বাংলা অডিও নাটক — কভার, পর্ব ও স্টুডিও নিয়ন্ত্রণসহ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {deletedBuiltinsCount > 0 && onRestoreBuiltinStories && (
            <button
              type="button"
              onClick={onRestoreBuiltinStories}
              className="gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-4 py-2 text-xs font-bold text-[var(--gb-text)] hover:border-[var(--gb-accent)]"
            >
              <RefreshCw className="h-4 w-4 text-[var(--gb-accent)]" />
              <span>ডিফল্ট গল্প ফিরিয়ে আনুন ({deletedBuiltinsCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAddNewStory}
            className="gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--gb-accent)] px-4 py-2 text-xs font-bold text-[var(--gb-accent-fg)] hover:bg-[var(--gb-accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span>{strings?.addStory ?? 'নতুন গল্প যোগ করুন'}</span>
          </button>
        </div>
      </div>

      {/* Status Notice */}
      {statusMsg && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-4 py-3 text-xs text-[var(--gb-text-secondary)]">
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="shrink-0 cursor-pointer font-bold text-[var(--gb-accent)]"
          >
            বন্ধ
          </button>
        </div>
      )}

      {/* Continue Listening Spotlight (only shown when real playback history exists) */}
      {continueStory && continueEntry && (
        <div
          className="gb-card-elevated overflow-hidden rounded-3xl"
          style={{ borderColor: getStoryTheme(continueStory).borderTint }}
        >
          {(() => {
            const theme = getStoryTheme(continueStory);
            const track =
              continueStory.tracks[continueEntry.trackIndex] ??
              continueStory.tracks[0];
            const pct =
              continueEntry.duration > 0
                ? Math.min(
                    100,
                    Math.round(
                      (continueEntry.currentTime / continueEntry.duration) * 100
                    )
                  )
                : 0;
            return (
              <div
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
                style={{
                  background: `linear-gradient(125deg, ${theme.surfaceTint} 0%, transparent 70%)`,
                }}
              >
                <div className="h-24 w-18 shrink-0 overflow-hidden rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]">
                  {theme.coverUrl ? (
                    <img
                      src={theme.coverUrl}
                      alt={continueStory.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center font-serif text-xl font-bold"
                      style={{
                        backgroundColor: theme.tintBg,
                        color: theme.accentHex,
                      }}
                    >
                      {continueStory.title.slice(0, 1)}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold tracking-wider text-[var(--gb-accent)] uppercase">
                    শোনা চালিয়ে যান
                  </p>
                  <h2 className="mt-0.5 truncate font-serif text-xl font-bold text-[var(--gb-text)]">
                    {continueStory.title}
                  </h2>
                  <p className="mt-0.5 truncate text-xs text-[var(--gb-text-secondary)]">
                    {track?.title ?? `পর্ব ${continueEntry.trackIndex + 1}`} ·{' '}
                    {continueStory.author}
                  </p>
                  {pct > 0 && (
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--gb-border)]">
                        <div
                          className="h-full rounded-full bg-[var(--gb-accent)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-[var(--gb-text-muted)] tabular-nums">
                        {pct}%
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onResumeStory
                      ? onResumeStory(continueStory.id)
                      : onPlayStory(continueStory.id)
                  }
                  className="gb-btn-press inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--gb-accent)] px-5 py-2.5 text-xs font-bold text-[var(--gb-accent-fg)] hover:bg-[var(--gb-accent-hover)]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>এখনই শুনুন</span>
                </button>
              </div>
            );
          })()}
        </div>
      )}

      {/* Recently Played Strip (only when real history exists) */}
      {recentEntries.length > 1 && (
        <div className="space-y-2.5">
          <h2 className="text-xs font-bold tracking-wider text-[var(--gb-text-muted)] uppercase">
            সম্প্রতি শোনা হয়েছে
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {recentEntries.slice(0, 6).map((entry) => {
              const story = stories.find((s) => s.id === entry.storyId);
              if (!story) return null;
              const stTheme = getStoryTheme(story);
              const tr = story.tracks[entry.trackIndex];
              return (
                <button
                  key={entry.storyId}
                  type="button"
                  onClick={() =>
                    onResumeStory
                      ? onResumeStory(story.id)
                      : onPlayStory(story.id)
                  }
                  className="gb-btn-press flex w-56 shrink-0 cursor-pointer items-center gap-3 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface)] p-2.5 text-left hover:border-[var(--gb-accent)]"
                >
                  <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-[var(--gb-surface-alt)]">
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
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-sm font-bold text-[var(--gb-text)]">
                      {story.title}
                    </p>
                    <p className="truncate text-[11px] text-[var(--gb-text-muted)]">
                      {tr?.title ?? `পর্ব ${entry.trackIndex + 1}`}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Category Filter Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--gb-text-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="গল্প, লেখক বা ধরন খুঁজুন..."
            aria-label="গল্প খুঁজুন"
            className="min-h-[42px] w-full rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] pr-3 pl-10 text-xs text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)] focus:border-[var(--gb-accent)] focus:outline-none"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`gb-btn-press min-h-[38px] shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold ${
              selectedCategory === 'all'
                ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                : 'border-[var(--gb-border)] bg-[var(--gb-surface)] text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]'
            }`}
          >
            সব ({stories.length})
          </button>
          {STORY_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`gb-btn-press min-h-[38px] shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold ${
                  active
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface)] text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]'
                }`}
              >
                {cat.labelBn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stories Grid */}
      {filteredStories.length === 0 ? (
        <div className="gb-card rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-[var(--gb-text)]">
            {stories.length === 0
              ? 'লাইব্রেরিতে কোনো গল্প নেই'
              : 'খোঁজের সাথে মিলে এমন কোনো গল্প পাওয়া যায়নি'}
          </p>
          <p className="mt-1 text-xs text-[var(--gb-text-muted)]">
            {stories.length === 0
              ? 'নতুন গল্প যোগ করুন অথবা মুছে ফেলা ডিফল্ট গল্প ফিরিয়ে আনুন।'
              : 'অন্য নাম বা ক্যাটাগরি দিয়ে চেষ্টা করুন।'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            {stories.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--gb-accent)] px-4 py-2 text-xs font-bold text-[var(--gb-accent-fg)]"
              >
                ফিল্টার মুছুন
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onAddNewStory}
                  className="gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--gb-accent)] px-4 py-2 text-xs font-bold text-[var(--gb-accent-fg)]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{strings?.addStory ?? 'নতুন গল্প যোগ করুন'}</span>
                </button>
                {deletedBuiltinsCount > 0 && onRestoreBuiltinStories && (
                  <button
                    type="button"
                    onClick={onRestoreBuiltinStories}
                    className="gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-4 py-2 text-xs font-bold text-[var(--gb-text)]"
                  >
                    <RefreshCw className="h-4 w-4 text-[var(--gb-accent)]" />
                    <span>ডিফল্ট গল্প ফিরিয়ে আনুন</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredStories.map((story) => {
            const isCurrent = story.id === activeStoryId;
            const theme = getStoryTheme(story);
            const stats = storageByStory.get(story.id);
            const effectiveVoice = inferStoryDefaultVoice(story);
            let totalBlocks = 0;
            let cachedBlocks = 0;
            for (const tr of story.tracks) {
              const blkCount = buildTrackSceneBlocks(
                tr,
                effectiveVoice,
                story.characterDirections
              ).length;
              totalBlocks += blkCount;
              if (byTrackId) {
                cachedBlocks += Math.min(blkCount, byTrackId.get(tr.id) ?? 0);
              }
            }
            const progressPct =
              totalBlocks > 0
                ? Math.round((cachedBlocks / totalBlocks) * 100)
                : 0;
            const isReady = totalBlocks > 0 && cachedBlocks >= totalBlocks;
            const isBuildingThis =
              Boolean(autoBuildState?.active) &&
              autoBuildState?.storyId === story.id;
            const isExpanded = expandedStoryId === story.id;

            return (
              <article
                key={story.id}
                className={`gb-card flex flex-col overflow-hidden rounded-3xl transition-colors ${
                  isCurrent ? 'border-[var(--gb-accent)]' : ''
                }`}
              >
                <div className="flex gap-4 p-5">
                  {/* Cover Art */}
                  <button
                    type="button"
                    onClick={() => onPlayStory(story.id)}
                    aria-label={`${story.title} শুনুন`}
                    className="group relative h-36 w-27 shrink-0 cursor-pointer overflow-hidden rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]"
                  >
                    {theme.coverUrl ? (
                      <img
                        src={theme.coverUrl}
                        alt={story.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full flex-col items-center justify-center p-2 text-center"
                        style={{ backgroundColor: theme.tintBg }}
                      >
                        <Headphones
                          className="mb-1.5 h-6 w-6"
                          style={{ color: theme.accentHex }}
                        />
                        <span className="line-clamp-2 font-serif text-xs font-bold text-[var(--gb-text)]">
                          {story.title}
                        </span>
                      </div>
                    )}
                  </button>

                  {/* Story Details */}
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <span
                          className="font-bold"
                          style={{ color: theme.accentHex }}
                        >
                          {theme.tagsBn.join(' · ')}
                        </span>
                        {isBuildingThis ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--gb-accent)] tabular-nums">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            {autoBuildState!.completedBlocks}/
                            {autoBuildState!.totalBlocks}
                          </span>
                        ) : isReady ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--gb-success)]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            অফলাইন প্রস্তুত
                          </span>
                        ) : isCurrent ? (
                          <span className="font-bold text-[var(--gb-accent)]">
                            বর্তমান গল্প
                          </span>
                        ) : null}
                      </div>

                      <h2 className="mt-1 truncate font-serif text-xl font-bold text-[var(--gb-text)]">
                        {story.title}
                      </h2>
                      <p className="text-xs font-medium text-[var(--gb-text-muted)]">
                        {story.author} · {story.tracks.length}টি পর্ব
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--gb-text-secondary)]">
                        {theme.descriptionBn}
                      </p>
                    </div>

                    {/* Offline Progress Bar (only real Gemini/Cartesia segments) */}
                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px] text-[var(--gb-text-muted)] tabular-nums">
                        <span>
                          অফলাইন: {cachedBlocks}/{totalBlocks} অংশ
                        </span>
                        {stats && stats.totalBytes > 0 && (
                          <span>{formatBytesBn(stats.totalBytes)}</span>
                        )}
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--gb-border)]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${progressPct}%`,
                            backgroundColor: isReady
                              ? 'var(--gb-success)'
                              : 'var(--gb-accent)',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Bar */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--gb-border)] bg-[var(--gb-surface-alt)]/55 px-5 py-3">
                  <button
                    type="button"
                    onClick={() => onPlayStory(story.id)}
                    className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--gb-accent)] px-4 py-1.5 text-xs font-bold text-[var(--gb-accent-fg)] hover:bg-[var(--gb-accent-hover)]"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>{strings?.listenBtn ?? 'শুনুন'}</span>
                  </button>

                  {isBuildingThis ? (
                    <button
                      type="button"
                      onClick={() => onCancelAutoBuild?.(story.id)}
                      className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--gb-danger)] bg-[var(--gb-danger-soft)] px-3 py-1.5 text-xs font-bold text-[var(--gb-danger)]"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>থামান</span>
                    </button>
                  ) : (
                    <>
                      {!isReady && onGenerateStoryAudio && (
                        <button
                          type="button"
                          onClick={() => onGenerateStoryAudio(story)}
                          className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--gb-text)] hover:border-[var(--gb-accent)]"
                        >
                          <Download className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                          <span>অডিও তৈরি</span>
                        </button>
                      )}
                      {cachedBlocks > 0 && onRegenerateStoryAudio && (
                        <button
                          type="button"
                          onClick={() => onRegenerateStoryAudio(story)}
                          title="নতুন করে অফলাইন ভয়েস তৈরি করুন"
                          className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--gb-text)] hover:border-[var(--gb-accent)]"
                        >
                          <RefreshCw className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                          <span>আবার</span>
                        </button>
                      )}
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => onEditStory(story)}
                    className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]"
                  >
                    <Sliders className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                    <span>স্টুডিও</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScriptModalStory(story)}
                    className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>স্ক্রিপ্ট</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedStoryId(isExpanded ? null : story.id)
                    }
                    className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]"
                  >
                    <span>পর্বসমূহ</span>
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopyHtml(story)}
                      title="HTML কপি"
                      aria-label="HTML কপি"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface)] hover:text-[var(--gb-text)]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    {copiedId === story.id && (
                      <span className="text-[11px] font-bold text-[var(--gb-success)]">
                        কপি হয়েছে
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleExportHtml(story)}
                      title=".html এক্সপোর্ট"
                      aria-label=".html এক্সপোর্ট"
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface)] hover:text-[var(--gb-text)]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteStory(story)}
                      title="গল্প মুছুন"
                      aria-label={`${story.title} মুছুন`}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--gb-danger)]/80 hover:bg-[var(--gb-danger-soft)] hover:text-[var(--gb-danger)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Expandable Episode List */}
                {isExpanded && (
                  <div className="max-h-60 divide-y divide-[var(--gb-border)] overflow-y-auto border-t border-[var(--gb-border)] bg-[var(--gb-surface)]">
                    {story.tracks.map((tr, idx) => {
                      const trBlkCount = buildTrackSceneBlocks(
                        tr,
                        effectiveVoice,
                        story.characterDirections
                      ).length;
                      const trCached = Math.min(
                        trBlkCount,
                        byTrackId?.get(tr.id) ?? 0
                      );
                      return (
                        <button
                          key={tr.id}
                          type="button"
                          onClick={() =>
                            onPlayStoryTrack
                              ? onPlayStoryTrack(story.id, idx)
                              : onPlayStory(story.id)
                          }
                          className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-2.5 text-left text-xs hover:bg-[var(--gb-surface-alt)]"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-[var(--gb-text)]">
                              {tr.number}. {tr.title}
                            </p>
                            <p className="text-[11px] text-[var(--gb-text-muted)] tabular-nums">
                              {trCached > 0
                                ? `অফলাইন ${trCached}/${trBlkCount} অংশ`
                                : `মোট ${trBlkCount} অংশ`}
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-[var(--gb-text-muted)] tabular-nums">
                            ~{formatClock(tr.estimatedSeconds)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Delete Story Confirmation Modal */}
      {confirmDeleteStory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-story-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div className="gb-card-elevated w-full max-w-md rounded-3xl p-6 text-[var(--gb-text)]">
            <h3
              id="confirm-delete-story-title"
              className="font-serif text-xl font-bold"
            >
              “{confirmDeleteStory.title}” গল্পটি মুছবেন?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--gb-text-secondary)]">
              গল্পটি ও এর সংরক্ষিত সব অফলাইন অডিও ক্লিপ ডিভাইস থেকে মুছে যাবে।{' '}
              {confirmDeleteStory.isBuiltIn
                ? 'প্রয়োজনে পরে “ডিফল্ট গল্প ফিরিয়ে আনুন” বাটন থেকে এটি আবার ফিরিয়ে আনতে পারবেন।'
                : 'মুছে ফেলার পর এটি পুনরুদ্ধার করা যাবে না (যদি ব্যাকআপ ZIP না থাকে)।'}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteStory(null)}
                className="gb-btn-press min-h-[42px] cursor-pointer rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-4 py-2 text-xs font-bold text-[var(--gb-text)]"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = confirmDeleteStory.id;
                  const title = confirmDeleteStory.title;
                  setConfirmDeleteStory(null);
                  onDeleteStory(id);
                  setStatusMsg(`“${title}” গল্পটি মুছে ফেলা হয়েছে।`);
                }}
                className="gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--gb-danger)] px-4 py-2 text-xs font-bold text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>হ্যাঁ, মুছুন</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Script Viewer Modal */}
      {scriptModalStory && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div className="gb-card-elevated flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl text-[var(--gb-text)]">
            <div className="flex items-center justify-between border-b border-[var(--gb-border)] px-6 py-4">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-[var(--gb-accent)]" />
                <h3 className="font-serif text-lg font-bold">
                  {scriptModalStory.title} — সম্পূর্ণ স্ক্রিপ্ট
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = scriptModalStory;
                    setScriptModalStory(null);
                    onEditStory(target);
                  }}
                  className="gb-btn-press inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-3 py-1.5 text-xs font-bold text-[var(--gb-accent-fg)]"
                >
                  <span>স্ক্রিপ্ট পরিবর্তন</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScriptModalStory(null)}
                  aria-label="বন্ধ করুন"
                  className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6 text-sm leading-relaxed">
              {scriptModalStory.tracks.map((track) => (
                <div
                  key={track.id}
                  className="border-b border-[var(--gb-border)] pb-5 last:border-b-0"
                >
                  <h4 className="font-serif text-base font-bold text-[var(--gb-accent)]">
                    {track.title}
                  </h4>
                  <div className="mt-3 space-y-3">
                    {track.cues.map((cue) => (
                      <div key={cue.id}>
                        <p className="text-xs font-semibold text-[var(--gb-text-muted)]">
                          {cue.speaker} · {cue.delivery}
                        </p>
                        <p className="mt-0.5 text-[var(--gb-text)]">
                          {cue.text}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
