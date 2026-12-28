import {
  AlertCircle,
  BookOpen,
  Copy,
  Download,
  FileText,
  Loader2,
  MoreVertical,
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
  type BlockDurationMap,
  computeStoryDurationSummary,
  formatDurationHm,
  type StoryDurationSummary,
} from '../services/durationCache';
import type { PlaybackHistoryMap } from '../utils/playbackHistory';
import { getStoryTheme } from '../utils/storyThemes';
import { BottomSheet } from './BottomSheet';

interface StoriesLibraryViewProps {
  stories: AudioStory[];
  activeStoryId?: string;
  storageByStory: Map<string, { clipCount: number; totalBytes: number }>;
  byTrackId?: Map<string, number>;
  blockDurations?: BlockDurationMap;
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
  blockDurations,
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
  const [menuStory, setMenuStory] = useState<AudioStory | null>(null);
  const [scriptModalStory, setScriptModalStory] = useState<AudioStory | null>(
    null
  );
  const [confirmDeleteStory, setConfirmDeleteStory] =
    useState<AudioStory | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<{
    text: string;
    retry?: () => void;
  } | null>(null);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return stories;
    return stories.filter((story) => {
      const hay = `${story.title} ${story.author}`.toLowerCase();
      return hay.includes(q);
    });
  }, [searchQuery, stories]);

  const storyDurations = useMemo(() => {
    const map: Record<string, StoryDurationSummary> = {};
    const dMap = blockDurations ?? {};
    for (const story of stories) {
      map[story.id] = computeStoryDurationSummary(
        story,
        dMap,
        buildTrackSceneBlocks
      );
    }
    return map;
  }, [blockDurations, stories]);

  const handleCopyHtml = async (story: AudioStory) => {
    const html = buildLocalStoryHtml(story);
    try {
      await navigator.clipboard.writeText(html);
      setErrorMsg(null);
      setStatusMsg('কপি হয়েছে');
    } catch {
      setErrorMsg({
        text: 'কপি করা যায়নি',
        retry: () => void handleCopyHtml(story),
      });
    }
  };

  const handleExportHtml = async (story: AudioStory) => {
    try {
      await exportLocalHtmlFile(story);
      setErrorMsg(null);
      setStatusMsg('HTML সেভ হয়েছে');
    } catch {
      setErrorMsg({
        text: 'HTML এক্সপোর্ট হয়নি',
        retry: () => void handleExportHtml(story),
      });
    }
  };

  const menuStoryStats = menuStory ? storageByStory.get(menuStory.id) : undefined;
  const menuStoryMeta = useMemo(() => {
    if (!menuStory) {
      return { totalBlocks: 0, cachedBlocks: 0, isReady: false, isBuilding: false };
    }
    const effectiveVoice = inferStoryDefaultVoice(menuStory);
    let totalBlocks = 0;
    let cachedBlocks = 0;
    for (const tr of menuStory.tracks) {
      const blkCount = buildTrackSceneBlocks(
        tr,
        effectiveVoice,
        menuStory.characterDirections
      ).length;
      totalBlocks += blkCount;
      if (byTrackId) {
        cachedBlocks += Math.min(blkCount, byTrackId.get(tr.id) ?? 0);
      }
    }
    return {
      totalBlocks,
      cachedBlocks,
      isReady: totalBlocks > 0 && cachedBlocks >= totalBlocks,
      isBuilding:
        Boolean(autoBuildState?.active) &&
        autoBuildState?.storyId === menuStory.id,
    };
  }, [autoBuildState, byTrackId, menuStory]);

  const menuHasHistory = menuStory ? Boolean(playbackHistory[menuStory.id]) : false;

  return (
    <section className="space-y-6">
      {/* Minimal Header */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="gb-text-title font-serif font-bold text-[var(--gb-text)]">
          গল্পসমূহ
        </h1>

        <div className="flex items-center gap-2">
          {deletedBuiltinsCount > 0 && onRestoreBuiltinStories && (
            <button
              type="button"
              onClick={onRestoreBuiltinStories}
              aria-label="মুছে ফেলা গল্প ফিরিয়ে আনুন"
              className="gb-text-meta gb-btn-press inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-3 font-semibold text-[var(--gb-text)]"
            >
              <RefreshCw className="h-4 w-4 text-[var(--gb-accent)]" />
              <span>({deletedBuiltinsCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAddNewStory}
            className="gb-text-meta gb-btn-press inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--gb-accent)] px-4 font-bold text-[var(--gb-accent-fg)] hover:bg-[var(--gb-accent-hover)]"
          >
            <Plus className="h-4 w-4" />
            <span>নতুন গল্প</span>
          </button>
        </div>
      </div>

      {/* Slim Search Bar */}
      {stories.length > 3 && (
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--gb-text-muted)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="গল্প খুঁজুন"
            aria-label="গল্প খুঁজুন"
            className="gb-text-body min-h-[46px] w-full rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] pr-4 pl-10 text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)] focus:border-[var(--gb-accent)] focus:outline-none"
          />
        </div>
      )}

      {/* One-line Error or Status */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[var(--gb-danger)]/40 bg-[var(--gb-danger-soft)] px-3.5 py-2.5"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-[var(--gb-danger)]" />
          <span className="gb-text-meta min-w-0 flex-1 truncate font-medium text-[var(--gb-danger)]">
            {errorMsg.text}
          </span>
          {errorMsg.retry && (
            <button
              type="button"
              onClick={errorMsg.retry}
              className="gb-text-meta shrink-0 cursor-pointer rounded-lg bg-[var(--gb-accent)] px-2.5 py-1 font-bold text-[var(--gb-accent-fg)]"
            >
              আবার চেষ্টা
            </button>
          )}
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            aria-label="বন্ধ করুন"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--gb-danger)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {statusMsg && !errorMsg && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-4 py-2.5">
          <span className="gb-text-meta truncate text-[var(--gb-text-secondary)]">
            {statusMsg}
          </span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="gb-text-meta shrink-0 cursor-pointer font-bold text-[var(--gb-accent)]"
          >
            বন্ধ
          </button>
        </div>
      )}

      {/* Pure Cover Grid: Title & Episode Count Only */}
      {filteredStories.length === 0 ? (
        <div className="py-16 text-center">
          <p className="gb-text-body text-[var(--gb-text-muted)]">
            কোনো গল্প পাওয়া যায়নি
          </p>
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="gb-text-meta mt-4 min-h-[42px] cursor-pointer rounded-xl bg-[var(--gb-accent)] px-4 font-bold text-[var(--gb-accent-fg)]"
            >
              সব গল্প দেখুন
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddNewStory}
              className="gb-text-meta mt-4 inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-4 font-bold text-[var(--gb-accent-fg)]"
            >
              <Plus className="h-4 w-4" />
              <span>{strings?.addStory ?? 'নতুন গল্প'}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
          {filteredStories.map((story) => {
            const isCurrent = story.id === activeStoryId;
            const theme = getStoryTheme(story);
            return (
              <article key={story.id} className="group flex flex-col">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => onPlayStory(story.id)}
                    aria-label={`${story.title} শুনুন`}
                    className={`block aspect-[3/4] w-full cursor-pointer overflow-hidden rounded-2xl border bg-[var(--gb-surface-alt)] shadow-[var(--gb-shadow-soft)] transition-transform duration-200 active:scale-[0.98] ${
                      isCurrent
                        ? 'border-[var(--gb-accent)] ring-2 ring-[var(--gb-accent)]'
                        : 'border-[var(--gb-border)]'
                    }`}
                  >
                    {theme.coverUrl ? (
                      <img
                        src={theme.coverUrl}
                        alt={story.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center"
                        style={{ backgroundColor: theme.tintBg }}
                      >
                        <BookOpen
                          className="h-7 w-7"
                          style={{ color: theme.accentHex }}
                        />
                        <span className="gb-text-body line-clamp-2 font-serif font-bold text-[var(--gb-text)]">
                          {story.title}
                        </span>
                      </div>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setMenuStory(story)}
                    aria-label={`${story.title} আরও অপশন`}
                    className="absolute top-2 right-2 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs hover:bg-black/70"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </div>

                {/* Below Cover: ONLY Story Title & Episode Count */}
                <button
                  type="button"
                  onClick={() => onPlayStory(story.id)}
                  className="mt-2.5 cursor-pointer text-left"
                >
                  <h2
                    className={`gb-text-body truncate font-serif font-bold ${
                      isCurrent
                        ? 'text-[var(--gb-accent)]'
                        : 'text-[var(--gb-text)]'
                    }`}
                  >
                    {story.title}
                  </h2>
                  <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)] tabular-nums">
                    {story.tracks.length} {strings?.episodesUnit ?? 'পর্ব'}
                    {storyDurations[story.id] &&
                    storyDurations[story.id].totalSec > 0
                      ? ` · ${formatDurationHm(
                          storyDurations[story.id].totalSec,
                          storyDurations[story.id].isEstimated
                        )}`
                      : ''}
                  </p>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Story Action Bottom Sheet */}
      <BottomSheet
        open={Boolean(menuStory)}
        title={menuStory?.title ?? ''}
        onClose={() => setMenuStory(null)}
        maxHeightClass="max-h-[84vh]"
      >
        {menuStory && (
          <div className="space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--gb-border)] pb-3">
              <span className="gb-text-meta text-[var(--gb-text-muted)]">
                {menuStory.author || 'অজানা লেখক'}
              </span>
              <span className="gb-text-meta text-[var(--gb-text-muted)] tabular-nums">
                {menuStory.tracks.length} {strings?.episodesUnit ?? 'পর্ব'}
                {storyDurations[menuStory.id] &&
                storyDurations[menuStory.id].totalSec > 0
                  ? ` · ${formatDurationHm(
                      storyDurations[menuStory.id].totalSec,
                      storyDurations[menuStory.id].isEstimated
                    )}`
                  : ''}
                {menuStoryStats && menuStoryStats.totalBytes > 0
                  ? ` · ${formatBytesBn(menuStoryStats.totalBytes)}`
                  : ''}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const id = menuStory.id;
                  setMenuStory(null);
                  if (menuHasHistory && onResumeStory) {
                    onResumeStory(id);
                  } else {
                    onPlayStory(id);
                  }
                }}
                className="gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--gb-accent)] font-bold text-[var(--gb-accent-fg)]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{menuHasHistory ? 'চালিয়ে যান' : 'শুনুন'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = menuStory;
                  setMenuStory(null);
                  onEditStory(target);
                }}
                className="gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] font-semibold text-[var(--gb-text)]"
              >
                <Sliders className="h-4 w-4 text-[var(--gb-accent)]" />
                <span>ভয়েস স্টুডিও</span>
              </button>

              {menuStoryMeta.isBuilding ? (
                <button
                  type="button"
                  onClick={() => {
                    const id = menuStory.id;
                    setMenuStory(null);
                    onCancelAutoBuild?.(id);
                  }}
                  className="gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-danger)]/50 bg-[var(--gb-danger-soft)] font-semibold text-[var(--gb-danger)]"
                >
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>থামান</span>
                </button>
              ) : (
                <>
                  {!menuStoryMeta.isReady && onGenerateStoryAudio && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = menuStory;
                        setMenuStory(null);
                        onGenerateStoryAudio(target);
                      }}
                      className="gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] font-semibold text-[var(--gb-text)]"
                    >
                      <Download className="h-4 w-4 text-[var(--gb-accent)]" />
                      <span>অডিও তৈরি</span>
                    </button>
                  )}
                  {menuStoryMeta.cachedBlocks > 0 && onRegenerateStoryAudio && (
                    <button
                      type="button"
                      onClick={() => {
                        const target = menuStory;
                        setMenuStory(null);
                        onRegenerateStoryAudio(target);
                      }}
                      className="gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] font-semibold text-[var(--gb-text)]"
                    >
                      <RefreshCw className="h-4 w-4 text-[var(--gb-accent)]" />
                      <span>আবার তৈরি</span>
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  const target = menuStory;
                  setMenuStory(null);
                  setScriptModalStory(target);
                }}
                className="gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] font-semibold text-[var(--gb-text)]"
              >
                <BookOpen className="h-4 w-4 text-[var(--gb-accent)]" />
                <span>স্ক্রিপ্ট</span>
              </button>
            </div>

            {/* Episodes List */}
            {menuStory.tracks.length > 0 && (
              <div className="border-t border-[var(--gb-border)] pt-4">
                <p className="gb-text-meta mb-2 font-semibold text-[var(--gb-text-muted)]">
                  পর্বসমূহ
                </p>
                <div className="max-h-52 divide-y divide-[var(--gb-border)] overflow-y-auto rounded-2xl border border-[var(--gb-border)]">
                  {menuStory.tracks.map((tr, idx) => {
                    const epInfo =
                      storyDurations[menuStory.id]?.byTrackId[tr.id];
                    const epLabel = epInfo
                      ? formatDurationHm(epInfo.totalSec, epInfo.isEstimated)
                      : formatClock(tr.estimatedSeconds);
                    return (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => {
                          const id = menuStory.id;
                          setMenuStory(null);
                          if (onPlayStoryTrack) {
                            onPlayStoryTrack(id, idx);
                          } else {
                            onPlayStory(id);
                          }
                        }}
                        className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left hover:bg-[var(--gb-surface-alt)]"
                      >
                        <span className="gb-text-body min-w-0 flex-1 truncate text-[var(--gb-text)]">
                          {tr.number}. {tr.title}
                        </span>
                        <span className="gb-text-meta shrink-0 text-[var(--gb-text-muted)] tabular-nums">
                          {epLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Utility Row */}
            <div className="flex items-center justify-between gap-2 border-t border-[var(--gb-border)] pt-3">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const target = menuStory;
                    setMenuStory(null);
                    void handleCopyHtml(target);
                  }}
                  aria-label="HTML কপি"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = menuStory;
                    setMenuStory(null);
                    void handleExportHtml(target);
                  }}
                  aria-label="HTML ডাউনলোড"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]"
                >
                  <Download className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const target = menuStory;
                  setMenuStory(null);
                  setConfirmDeleteStory(target);
                }}
                className="gb-text-meta inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-3 font-semibold text-[var(--gb-danger)] hover:bg-[var(--gb-danger-soft)]"
              >
                <Trash2 className="h-4 w-4" />
                <span>মুছুন</span>
              </button>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Delete Confirmation Modal */}
      <BottomSheet
        open={Boolean(confirmDeleteStory)}
        title="গল্প মুছবেন?"
        onClose={() => setConfirmDeleteStory(null)}
      >
        {confirmDeleteStory && (
          <div className="space-y-5">
            <p className="gb-text-body text-[var(--gb-text-secondary)]">
              “{confirmDeleteStory.title}” ও এর অফলাইন অডিও মুছে যাবে।
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteStory(null)}
                className="gb-text-body min-h-[46px] cursor-pointer rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] font-semibold text-[var(--gb-text)]"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = confirmDeleteStory.id;
                  setConfirmDeleteStory(null);
                  onDeleteStory(id);
                  setStatusMsg('গল্প মুছে ফেলা হয়েছে');
                }}
                className="gb-text-body min-h-[46px] cursor-pointer rounded-xl bg-[var(--gb-danger)] font-bold text-white"
              >
                মুছুন
              </button>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Script Viewer Modal */}
      {scriptModalStory && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
        >
          <div className="gb-card-elevated flex max-h-[86vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl text-[var(--gb-text)]">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--gb-border)] px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-2">
                <FileText className="h-5 w-5 shrink-0 text-[var(--gb-accent)]" />
                <h3 className="gb-text-body truncate font-serif font-bold">
                  {scriptModalStory.title}
                </h3>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const target = scriptModalStory;
                    setScriptModalStory(null);
                    onEditStory(target);
                  }}
                  className="gb-text-meta min-h-[38px] cursor-pointer rounded-xl bg-[var(--gb-accent)] px-3 font-bold text-[var(--gb-accent-fg)]"
                >
                  পরিবর্তন
                </button>
                <button
                  type="button"
                  onClick={() => setScriptModalStory(null)}
                  aria-label="বন্ধ করুন"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              {scriptModalStory.tracks.map((track) => (
                <div
                  key={track.id}
                  className="border-b border-[var(--gb-border)] pb-5 last:border-b-0"
                >
                  <h4 className="gb-text-body font-serif font-bold text-[var(--gb-accent)]">
                    {track.title}
                  </h4>
                  <div className="mt-3 space-y-3">
                    {track.cues.map((cue) => (
                      <div key={cue.id}>
                        <p className="gb-text-meta font-semibold text-[var(--gb-text-muted)]">
                          {cue.speaker}
                        </p>
                        <p className="gb-text-body mt-0.5 text-[var(--gb-text)]">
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
