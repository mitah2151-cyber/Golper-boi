import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Heart,
  Layers,
  Loader2,
  MoreVertical,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useUiText, type AppStrings } from '../data/i18n';
import type { AudioStory } from '../data/madamTypes';
import { inferStoryDefaultVoice } from '../data/storiesRegistry';
import {
  type AutoBuildState,
  buildTrackSceneBlocks,
} from '../hooks/useAudioDramaPlayer';
import { exportMergedTrackWavFile, formatBytesBn } from '../services/audioStorage';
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
import {
  loadFavoriteStoryIds,
  loadStoryCategories,
  resolveStoryCategory,
  setStoryCategory,
  STORY_FOLDER_CATEGORIES,
  type StoryFolderCategory,
  subscribeUserLibrary,
  toggleFavoriteStory,
} from '../services/userLibraryService';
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
  onGenerateMultipleStories?: (stories: AudioStory[]) => void;
  onRegenerateStoryAudio?: (story: AudioStory) => void;
  onCancelAutoBuild?: (storyId: string) => void;
  onChangeAutoBuildConcurrency?: (limit: 1 | 2 | 3) => void;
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
  onGenerateMultipleStories,
  onRegenerateStoryAudio,
  onCancelAutoBuild,
  onChangeAutoBuildConcurrency,
}: StoriesLibraryViewProps) {
  const { isEn, t } = useUiText();
  const [menuStory, setMenuStory] = useState<AudioStory | null>(null);
  const [scriptModalStory, setScriptModalStory] = useState<AudioStory | null>(
    null
  );
  const [confirmDeleteStory, setConfirmDeleteStory] =
    useState<AudioStory | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() =>
    loadFavoriteStoryIds()
  );
  const [storyCategories, setStoryCategories] = useState<
    Record<string, StoryFolderCategory>
  >(() => loadStoryCategories());
  const [exportingTrackId, setExportingTrackId] = useState<string | null>(null);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<{
    text: string;
    retry?: () => void;
  } | null>(null);

  useEffect(() => {
    const sync = () => {
      setFavoriteIds(loadFavoriteStoryIds());
      setStoryCategories(loadStoryCategories());
    };
    return subscribeUserLibrary(sync);
  }, []);

  const activeJobsById = useMemo(() => {
    const map = new Map<
      string,
      NonNullable<AutoBuildState['activeJobs']>[number]
    >();
    for (const job of autoBuildState?.activeJobs ?? []) {
      map.set(job.storyId, job);
    }
    return map;
  }, [autoBuildState?.activeJobs]);

  const errorJobsById = useMemo(() => {
    const map = new Map<
      string,
      NonNullable<AutoBuildState['errorJobs']>[number]
    >();
    for (const job of autoBuildState?.errorJobs ?? []) {
      map.set(job.storyId, job);
    }
    return map;
  }, [autoBuildState?.errorJobs]);

  const queuedIdSet = useMemo(
    () => new Set(autoBuildState?.queuedStoryIds ?? []),
    [autoBuildState?.queuedStoryIds]
  );

  const toggleSelectStory = (storyId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(storyId)) {
        next.delete(storyId);
      } else {
        next.add(storyId);
      }
      return next;
    });
  };

  const handleStartMultiBuild = () => {
    const targets = stories.filter((s) => selectedIds.has(s.id));
    if (targets.length === 0) return;
    if (onGenerateMultipleStories) {
      onGenerateMultipleStories(targets);
    } else if (onGenerateStoryAudio) {
      for (const s of targets) onGenerateStoryAudio(s);
    }
    setMultiSelectMode(false);
    setSelectedIds(new Set());
    setErrorMsg(null);
    setStatusMsg(`${targets.length}টি গল্পের অডিও তৈরি শুরু হয়েছে`);
  };

  const storyOfflineMap = useMemo(() => {
    const map = new Map<
      string,
      { totalBlocks: number; cachedBlocks: number; status: 'full' | 'partial' | 'none' }
    >();
    for (const story of stories) {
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
      const status: 'full' | 'partial' | 'none' =
        totalBlocks > 0 && cachedBlocks >= totalBlocks
          ? 'full'
          : cachedBlocks > 0
            ? 'partial'
            : 'none';
      map.set(story.id, { totalBlocks, cachedBlocks, status });
    }
    return map;
  }, [byTrackId, stories]);

  const storyProgressPctMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const story of stories) {
      const hist = playbackHistory[story.id];
      if (!hist || story.tracks.length === 0) continue;
      if (hist.completed) {
        map.set(story.id, 100);
        continue;
      }
      const trackRatio = Math.max(0, Math.min(story.tracks.length - 1, hist.trackIndex)) / story.tracks.length;
      const inTrackRatio =
        hist.duration > 0 ? Math.min(1, hist.currentTime / hist.duration) : 0;
      const pct = Math.min(
        99,
        Math.round((trackRatio + inTrackRatio / story.tracks.length) * 100)
      );
      if (pct > 0) map.set(story.id, pct);
    }
    return map;
  }, [playbackHistory, stories]);

  const resolvedStoryCategoryMap = useMemo(() => {
    const map = new Map<string, StoryFolderCategory>();
    for (const story of stories) {
      map.set(
        story.id,
        storyCategories[story.id] ?? resolveStoryCategory(story)
      );
    }
    return map;
  }, [stories, storyCategories]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    let favCount = 0;
    let listeningCount = 0;
    let doneCount = 0;
    let offlineCount = 0;
    for (const story of stories) {
      if (favoriteIds.has(story.id)) favCount++;
      const hist = playbackHistory[story.id];
      if (hist?.completed) doneCount++;
      else if (hist) listeningCount++;
      if (storyOfflineMap.get(story.id)?.status === 'full') offlineCount++;
      const cat = resolvedStoryCategoryMap.get(story.id) ?? 'other';
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
    }
    return { counts, favCount, listeningCount, doneCount, offlineCount };
  }, [
    favoriteIds,
    playbackHistory,
    resolvedStoryCategoryMap,
    stories,
    storyOfflineMap,
  ]);

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stories.filter((story) => {
      if (q) {
        const hay = `${story.title} ${story.author}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (activeFilter === 'fav') {
        return favoriteIds.has(story.id);
      }
      if (activeFilter === 'listening') {
        const hist = playbackHistory[story.id];
        return Boolean(hist && !hist.completed);
      }
      if (activeFilter === 'done') {
        return Boolean(playbackHistory[story.id]?.completed);
      }
      if (activeFilter === 'offline') {
        return storyOfflineMap.get(story.id)?.status === 'full';
      }
      if (activeFilter.startsWith('cat:')) {
        const targetCat = activeFilter.slice(4);
        return (resolvedStoryCategoryMap.get(story.id) ?? 'other') === targetCat;
      }
      return true;
    });
  }, [
    activeFilter,
    favoriteIds,
    playbackHistory,
    resolvedStoryCategoryMap,
    searchQuery,
    stories,
    storyOfflineMap,
  ]);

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

  const handleExportEpisodeFile = async (
    story: AudioStory,
    trackId: string,
    trackTitle: string
  ) => {
    if (exportingTrackId) return;
    setExportingTrackId(trackId);
    setErrorMsg(null);
    try {
      const safeName =
        `${story.title}_${trackTitle}`
          .replace(/[^\p{L}\p{N}_-]+/gu, '_')
          .slice(0, 48) || 'episode';
      const msg = await exportMergedTrackWavFile({
        storyId: story.id,
        trackId,
        filename: `${safeName}.wav`,
        shareTitle: `${story.title} — ${trackTitle}`,
      });
      setStatusMsg(msg);
    } catch (err) {
      setErrorMsg({
        text: err instanceof Error ? err.message : 'পর্বটি সেভ করা যায়নি',
      });
    } finally {
      setExportingTrackId(null);
    }
  };

  const menuStoryStats = menuStory ? storageByStory.get(menuStory.id) : undefined;
  const menuStoryMeta = useMemo(() => {
    if (!menuStory) {
      return {
        totalBlocks: 0,
        cachedBlocks: 0,
        isReady: false,
        isBuilding: false,
        isQueued: false,
      };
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
        activeJobsById.has(menuStory.id) ||
        (Boolean(autoBuildState?.active) &&
          autoBuildState?.storyId === menuStory.id),
      isQueued: queuedIdSet.has(menuStory.id),
    };
  }, [activeJobsById, autoBuildState, byTrackId, menuStory, queuedIdSet]);

  const menuHasHistory = menuStory ? Boolean(playbackHistory[menuStory.id]) : false;

  return (
    <section className="space-y-6">
      {/* Minimal Header */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="gb-text-title font-serif font-bold text-[var(--gb-text)]">
          {t('গল্পসমূহ', 'Stories')}
        </h1>

        <div className="flex items-center gap-2">
          {deletedBuiltinsCount > 0 && onRestoreBuiltinStories && (
            <button
              type="button"
              onClick={onRestoreBuiltinStories}
              aria-label={t('মুছে ফেলা গল্প ফিরিয়ে আনুন', 'Restore deleted stories')}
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
            <span>{t('নতুন গল্প', 'New Story')}</span>
          </button>
        </div>
      </div>

      {/* Slim Search + Multi-story Audio Build Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {stories.length > 3 && (
          <div className="relative min-w-[200px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--gb-text-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('গল্প খুঁজুন', 'Search stories')}
              aria-label={t('গল্প খুঁজুন', 'Search stories')}
              className="gb-text-body min-h-[44px] w-full rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] pr-4 pl-10 text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)] focus:border-[var(--gb-accent)] focus:outline-none"
            />
          </div>
        )}

        {(onGenerateMultipleStories || onGenerateStoryAudio) &&
          stories.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setMultiSelectMode((prev) => {
                  if (prev) setSelectedIds(new Set());
                  return !prev;
                });
              }}
              className={`gb-text-meta gb-btn-press inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border px-3.5 font-semibold ${
                multiSelectMode
                  ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                  : 'border-[var(--gb-border)] bg-[var(--gb-surface)] text-[var(--gb-text)] hover:bg-[var(--gb-surface-alt)]'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>{multiSelectMode ? t('বাছাই শেষ', 'Done') : t('মাল্টি অডিও', 'Batch Audio')}</span>
            </button>
          )}
      </div>

      {/* Category, Status & Offline Readiness Filter Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: `${t('সব', 'All')} (${stories.length})` },
          ...(categoryCounts.favCount > 0
            ? [{ id: 'fav', label: `${t('প্রিয়', 'Favorites')} (${categoryCounts.favCount})` }]
            : [{ id: 'fav', label: t('প্রিয়', 'Favorites') }]),
          ...(categoryCounts.listeningCount > 0
            ? [{ id: 'listening', label: `${t('শুনছি', 'Listening')} (${categoryCounts.listeningCount})` }]
            : [{ id: 'listening', label: t('শুনছি', 'Listening') }]),
          ...(categoryCounts.doneCount > 0
            ? [{ id: 'done', label: `${t('শেষ হয়েছে', 'Finished')} (${categoryCounts.doneCount})` }]
            : [{ id: 'done', label: t('শেষ হয়েছে', 'Finished') }]),
          ...(categoryCounts.offlineCount > 0
            ? [{ id: 'offline', label: `${t('অফলাইন রেডি', 'Offline Ready')} (${categoryCounts.offlineCount})` }]
            : [{ id: 'offline', label: t('অফলাইন রেডি', 'Offline Ready') }]),
          ...STORY_FOLDER_CATEGORIES.map((c) => {
            const cnt = categoryCounts.counts.get(c.id) ?? 0;
            return {
              id: `cat:${c.id}`,
              label: cnt > 0 ? `${c.label} (${cnt})` : c.label,
            };
          }),
        ].map((chip) => {
          const active = activeFilter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => setActiveFilter(chip.id)}
              className={`gb-text-meta gb-btn-press min-h-[36px] shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-3 font-semibold tabular-nums ${
                active
                  ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                  : 'border-[var(--gb-border)] bg-[var(--gb-surface)] text-[var(--gb-text-secondary)] hover:border-[var(--gb-border-strong)]'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Multi-Select Batch Action Bar */}
      {multiSelectMode && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--gb-accent)]/40 bg-[var(--gb-surface)] px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="gb-text-meta font-bold text-[var(--gb-text)] tabular-nums">
              {isEn
                ? `${selectedIds.size} selected`
                : `${selectedIds.size}টি গল্প নির্বাচিত`}
            </span>
            <button
              type="button"
              onClick={() => {
                if (selectedIds.size === filteredStories.length) {
                  setSelectedIds(new Set());
                } else {
                  setSelectedIds(new Set(filteredStories.map((s) => s.id)));
                }
              }}
              className="gb-text-meta cursor-pointer font-semibold text-[var(--gb-accent)]"
            >
              {selectedIds.size === filteredStories.length &&
              filteredStories.length > 0
                ? t('সব বাদ দিন', 'Deselect all')
                : t('সব বাছুন', 'Select all')}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMultiSelectMode(false);
                setSelectedIds(new Set());
              }}
              className="gb-text-meta min-h-[38px] cursor-pointer rounded-xl border border-[var(--gb-border)] px-3 font-semibold text-[var(--gb-text-muted)]"
            >
              {t('বাতিল', 'Cancel')}
            </button>
            <button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={handleStartMultiBuild}
              className="gb-text-meta gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-3.5 font-bold text-[var(--gb-accent-fg)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t('অডিও তৈরি', 'Build Audio')} ({selectedIds.size})</span>
            </button>
          </div>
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
            {t('কোনো গল্প পাওয়া যায়নি', 'No stories found')}
          </p>
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="gb-text-meta mt-4 min-h-[42px] cursor-pointer rounded-xl bg-[var(--gb-accent)] px-4 font-bold text-[var(--gb-accent-fg)]"
            >
              {t('সব গল্প দেখুন', 'Show all stories')}
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddNewStory}
              className="gb-text-meta mt-4 inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-4 font-bold text-[var(--gb-accent-fg)]"
            >
              <Plus className="h-4 w-4" />
              <span>{strings?.addStory ?? t('নতুন গল্প', 'New Story')}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
          {filteredStories.map((story) => {
            const isCurrent = story.id === activeStoryId;
            const isSelected = selectedIds.has(story.id);
            const activeJob = activeJobsById.get(story.id);
            const errorJob = errorJobsById.get(story.id);
            const isQueued = !activeJob && !errorJob && queuedIdSet.has(story.id);
            const jobPct =
              activeJob && activeJob.totalBlocks > 0
                ? Math.min(
                    100,
                    Math.round(
                      (activeJob.completedBlocks / activeJob.totalBlocks) * 100
                    )
                  )
                : 0;
            const theme = getStoryTheme(story);
            return (
              <article key={story.id} className="group flex flex-col">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      if (multiSelectMode) {
                        toggleSelectStory(story.id);
                      } else {
                        onPlayStory(story.id);
                      }
                    }}
                    aria-label={
                      multiSelectMode
                        ? `${story.title} নির্বাচন করুন`
                        : `${story.title} শুনুন`
                    }
                    className={`block aspect-[3/4] w-full cursor-pointer overflow-hidden rounded-2xl border bg-[var(--gb-surface-alt)] shadow-[var(--gb-shadow-soft)] transition-transform duration-200 active:scale-[0.98] ${
                      multiSelectMode && isSelected
                        ? 'border-[var(--gb-accent)] ring-2 ring-[var(--gb-accent)]'
                        : isCurrent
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

                  {/* Top-left: Multi-select checkbox OR live build/queue badge */}
                  {multiSelectMode ? (
                    <button
                      type="button"
                      onClick={() => toggleSelectStory(story.id)}
                      aria-label={
                        isSelected
                          ? `${story.title} বাদ দিন`
                          : `${story.title} বাছুন`
                      }
                      className={`absolute top-2 left-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 shadow-sm ${
                        isSelected
                          ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                          : 'border-white/90 bg-black/45 text-transparent backdrop-blur-xs'
                      }`}
                    >
                      <Check className="h-4 w-4 stroke-[3]" />
                    </button>
                  ) : activeJob ? (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[11px] font-bold text-white backdrop-blur-xs tabular-nums">
                      <Loader2 className="h-3 w-3 animate-spin text-[var(--gb-accent)]" />
                      <span>
                        {activeJob.completedBlocks}/{activeJob.totalBlocks}
                      </span>
                    </span>
                  ) : isQueued ? (
                    <span className="absolute top-2 left-2 inline-flex items-center rounded-full bg-black/65 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                      {t('লাইনে আছে', 'Queued')}
                    </span>
                  ) : errorJob ? (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-[var(--gb-danger)]/90 px-2 py-1 text-[11px] font-semibold text-white">
                      <AlertCircle className="h-3 w-3" />
                      <span>{t('ব্যর্থ', 'Failed')}</span>
                    </span>
                  ) : (() => {
                    const off = storyOfflineMap.get(story.id);
                    if (!off || off.status === 'none') return null;
                    if (off.status === 'full') {
                      return (
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-emerald-600/90 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-xs">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>{t('অফলাইন', 'Offline')}</span>
                        </span>
                      );
                    }
                    return (
                      <span className="absolute top-2 left-2 inline-flex items-center rounded-full bg-black/60 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-xs tabular-nums">
                        {off.cachedBlocks}/{off.totalBlocks}
                      </span>
                    );
                  })()}

                  {/* Bottom progress bar overlay while building OR subtle listening % */}
                  {activeJob ? (
                    <div className="pointer-events-none absolute inset-x-2 bottom-2 h-1.5 overflow-hidden rounded-full bg-black/55 backdrop-blur-xs">
                      <div
                        className="h-full rounded-full bg-[var(--gb-accent)] transition-all duration-300"
                        style={{ width: `${jobPct}%` }}
                      />
                    </div>
                  ) : (() => {
                    const pct = storyProgressPctMap.get(story.id);
                    if (!pct) return null;
                    return (
                      <div className="pointer-events-none absolute inset-x-2 bottom-2 h-1 overflow-hidden rounded-full bg-black/45">
                        <div
                          className="h-full rounded-full bg-[var(--gb-accent)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    );
                  })()}

                  {!multiSelectMode && (
                    <button
                      type="button"
                      onClick={() => setMenuStory(story)}
                      aria-label={`${story.title} আরও অপশন`}
                      className="absolute top-2 right-2 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs hover:bg-black/70"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Below Cover: ONLY Story Title & Episode Count */}
                <button
                  type="button"
                  onClick={() => {
                    if (multiSelectMode) {
                      toggleSelectStory(story.id);
                    } else {
                      onPlayStory(story.id);
                    }
                  }}
                  className="mt-2.5 cursor-pointer text-left"
                >
                  <h2
                    className={`gb-text-body truncate font-serif font-bold ${
                      isCurrent || (multiSelectMode && isSelected)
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
            <div className="flex items-center justify-between gap-2 border-b border-[var(--gb-border)] pb-3">
              <span className="gb-text-meta min-w-0 truncate text-[var(--gb-text-muted)]">
                {menuStory.author || 'অজানা লেখক'}
              </span>
              <div className="flex shrink-0 items-center gap-2">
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
                <button
                  type="button"
                  onClick={() => toggleFavoriteStory(menuStory.id)}
                  aria-label={favoriteIds.has(menuStory.id) ? 'প্রিয় থেকে সরান' : 'প্রিয় তালিকায় রাখুন'}
                  className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border ${
                    favoriteIds.has(menuStory.id)
                      ? 'border-rose-500/40 bg-rose-500/10 text-rose-500'
                      : 'border-[var(--gb-border)] text-[var(--gb-text-muted)] hover:text-rose-500'
                  }`}
                >
                  <Heart
                    className={`h-4 w-4 ${favoriteIds.has(menuStory.id) ? 'fill-current' : ''}`}
                  />
                </button>
              </div>
            </div>

            {/* Folder Category Picker */}
            <div className="flex flex-wrap items-center gap-1.5">
              {STORY_FOLDER_CATEGORIES.map((cat) => {
                const currentCat =
                  resolvedStoryCategoryMap.get(menuStory.id) ?? 'other';
                const active = currentCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setStoryCategory(menuStory.id, cat.id)}
                    className={`gb-text-meta min-h-[30px] cursor-pointer rounded-lg border px-2.5 font-semibold ${
                      active
                        ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                        : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)]/60 text-[var(--gb-text-muted)]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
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
                <span>{menuHasHistory ? t('চালিয়ে যান', 'Resume') : t('শুনুন', 'Listen')}</span>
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
                <span>{t('ভয়েস স্টুডিও', 'Voice Studio')}</span>
              </button>

              {menuStoryMeta.isBuilding || menuStoryMeta.isQueued ? (
                <button
                  type="button"
                  onClick={() => {
                    const id = menuStory.id;
                    setMenuStory(null);
                    onCancelAutoBuild?.(id);
                  }}
                  className="gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-danger)]/50 bg-[var(--gb-danger-soft)] font-semibold text-[var(--gb-danger)]"
                >
                  {menuStoryMeta.isBuilding ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <X className="h-4 w-4" />
                  )}
                  <span>
                    {menuStoryMeta.isBuilding ? t('থামান', 'Stop') : t('লাইন থেকে সরান', 'Remove from queue')}
                  </span>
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
                      <span>{t('অডিও তৈরি', 'Build Audio')}</span>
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
                      <span>{t('আবার তৈরি', 'Regenerate')}</span>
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
                <span>{t('স্ক্রিপ্ট', 'Script')}</span>
              </button>
            </div>

            {/* Episodes List */}
            {menuStory.tracks.length > 0 && (
              <div className="border-t border-[var(--gb-border)] pt-4">
                <p className="gb-text-meta mb-2 font-semibold text-[var(--gb-text-muted)]">
                  {t('পর্বসমূহ', 'Episodes')}
                </p>
                <div className="max-h-52 divide-y divide-[var(--gb-border)] overflow-y-auto rounded-2xl border border-[var(--gb-border)]">
                  {menuStory.tracks.map((tr, idx) => {
                    const epInfo =
                      storyDurations[menuStory.id]?.byTrackId[tr.id];
                    const epLabel = epInfo
                      ? formatDurationHm(epInfo.totalSec, epInfo.isEstimated)
                      : formatClock(tr.estimatedSeconds);
                    const trCached = (byTrackId?.get(tr.id) ?? 0) > 0;
                    return (
                      <div key={tr.id} className="flex items-center hover:bg-[var(--gb-surface-alt)]">
                        <button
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
                          className="flex min-h-[48px] min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left"
                        >
                          <span className="gb-text-body min-w-0 flex-1 truncate text-[var(--gb-text)]">
                            {tr.number}. {tr.title}
                          </span>
                          <span className="gb-text-meta shrink-0 text-[var(--gb-text-muted)] tabular-nums">
                            {epLabel}
                          </span>
                        </button>
                        {trCached && (
                          <button
                            type="button"
                            disabled={exportingTrackId === tr.id}
                            onClick={() =>
                              void handleExportEpisodeFile(menuStory, tr.id, tr.title)
                            }
                            aria-label={`${tr.title} এক ফাইলে সেভ`}
                            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-[var(--gb-text-muted)] hover:text-[var(--gb-accent)] disabled:opacity-45"
                          >
                            {exportingTrackId === tr.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Save className="h-4 w-4" />
                            )}
                          </button>
                        )}
                      </div>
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
