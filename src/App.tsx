import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import {
  Archive,
  BookOpen,
  CheckCircle2,
  Headphones,
  Loader2,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AddStoryModal } from './components/AddStoryModal';
import { AudioPlayerShell } from './components/AudioPlayerShell';
import { BackupStorageView } from './components/BackupStorageView';
import { BookSplashScreen } from './components/BookSplashScreen';
import { MiniPlayer } from './components/MiniPlayer';
import { SettingsView, type ThemeMode } from './components/SettingsView';
import { StoriesLibraryView } from './components/StoriesLibraryView';
import { getAppStrings } from './data/i18n';
import {
  UI_LANGUAGE_OPTIONS,
  type UiLanguageCode,
} from './data/languages';
import type { AudioStory } from './data/madamTypes';
import {
  BUILTIN_STORIES,
  parseRawTextToTracks,
} from './data/storiesRegistry';
import {
  invalidateServerCacheForStoryTracks,
  useAudioDramaPlayer,
} from './hooks/useAudioDramaPlayer';
import {
  deleteNonGeminiCartesiaAudio,
  deleteStoryAudio,
  deleteTrackAudio,
  formatBytesBn,
  getAudioStorageSummary,
  requestPersistentBrowserStorage,
  type StoryStorageBreakdown,
} from './services/audioStorage';
import {
  deleteStoryFromDb,
  getAllStories,
  getDeletedBuiltinIds,
  initDatabaseAndLoadStories,
  restoreDeletedBuiltinStories,
  saveStoryToDb,
} from './services/localDatabase';

type AppTab = 'player' | 'library' | 'backup' | 'settings';

const UI_LANG_STORAGE_KEY = 'madam_ui_lang_v1';
const THEME_STORAGE_KEY = 'golper_boi_theme_v1';

function loadUiLanguage(): UiLanguageCode {
  try {
    const raw = localStorage.getItem(UI_LANG_STORAGE_KEY);
    if (raw === 'bn' || raw === 'en') return raw;
  } catch {
    // Ignore storage issues
  }
  return 'bn';
}

function loadTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark') return raw;
  } catch {
    // Ignore storage issues
  }
  return 'dark';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('player');
  const [uiLanguage, setUiLanguageState] = useState<UiLanguageCode>(() =>
    loadUiLanguage()
  );
  const [theme, setThemeState] = useState<ThemeMode>(() => loadTheme());
  const [stories, setStories] = useState<AudioStory[]>(BUILTIN_STORIES);
  const [dbInitialized, setDbInitialized] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingStory, setEditingStory] = useState<AudioStory | null>(null);

  const [totalBytes, setTotalBytes] = useState<number>(0);
  const [totalClips, setTotalClips] = useState<number>(0);
  const [otherClipsCount, setOtherClipsCount] = useState<number>(0);
  const [otherBytes, setOtherBytes] = useState<number>(0);
  const [cleanupNotice, setCleanupNotice] = useState<string | null>(null);
  const [deletedBuiltinsCount, setDeletedBuiltinsCount] = useState<number>(() =>
    getDeletedBuiltinIds().length
  );
  const [byStory, setByStory] = useState<StoryStorageBreakdown[]>([]);
  const [byTrackId, setByTrackId] = useState<Map<string, number>>(new Map());

  const strings = useMemo(() => getAppStrings(uiLanguage), [uiLanguage]);

  // Keep <html class="dark"> and theme-color meta tag in sync
  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#101722' : '#F6F7FA');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage issues
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const handleChangeUiLanguage = useCallback((lang: UiLanguageCode) => {
    setUiLanguageState(lang);
    try {
      localStorage.setItem(UI_LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage issues
    }
  }, []);

  const refreshStorageSummary = useCallback(async () => {
    try {
      const summary = await getAudioStorageSummary();
      setTotalBytes(summary.totalBytes);
      setTotalClips(summary.totalClips);
      setOtherClipsCount(summary.otherClipsCount);
      setOtherBytes(summary.otherBytes);
      setByStory(summary.byStory);
      setByTrackId(summary.byTrackId);
    } catch {
      // Ignore transient summary errors
    }
  }, []);

  const refreshAllData = useCallback(async () => {
    const loadedStories = await getAllStories();
    setStories(loadedStories);
    setDeletedBuiltinsCount(getDeletedBuiltinIds().length);
    await refreshStorageSummary();
    return loadedStories;
  }, [refreshStorageSummary]);

  // Boot local SQLite/IndexedDB storage and swap seamlessly from native splash to animated splash
  useEffect(() => {
    let active = true;
    void SplashScreen.hide().catch(() => undefined);
    (async () => {
      try {
        const initialStories = await initDatabaseAndLoadStories();
        void requestPersistentBrowserStorage();
        if (active) {
          setStories(initialStories);
          setDeletedBuiltinsCount(getDeletedBuiltinIds().length);
        }
        // One-time automatic purge of previously saved non-Gemini/Cartesia voice clips
        const purgeFlagKey = 'golper_boi_purged_other_voices_v1';
        let alreadyPurged = false;
        try {
          alreadyPurged = localStorage.getItem(purgeFlagKey) === '1';
        } catch {
          alreadyPurged = false;
        }
        if (!alreadyPurged) {
          const localRes = await deleteNonGeminiCartesiaAudio().catch(() => ({
            deletedCount: 0,
            freedBytes: 0,
          }));
          try {
            await fetch('/api/audio-cache/purge-other', { method: 'POST' });
          } catch {
            // Ignore when offline or running pure local APK
          }
          try {
            localStorage.setItem(purgeFlagKey, '1');
          } catch {
            // Ignore storage errors
          }
          if (active && localRes.deletedCount > 0) {
            setCleanupNotice(
              `Gemini + Cartesia ছাড়া তৈরি ${localRes.deletedCount}টি সংরক্ষিত ভয়েস ক্লিপ (${formatBytesBn(localRes.freedBytes)}) ডিলিট করা হয়েছে।`
            );
          }
        }
        await refreshStorageSummary();
      } finally {
        if (active) {
          setDbInitialized(true);
        }
        await SplashScreen.hide().catch(() => undefined);
      }
    })();

    return () => {
      active = false;
    };
  }, [refreshStorageSummary]);

  const player = useAudioDramaPlayer(stories, () => {
    void refreshStorageSummary();
  });

  // Handle Android hardware Back button
  useEffect(() => {
    let removeListener: (() => Promise<void>) | null = null;
    CapApp.addListener('backButton', () => {
      if (isAddModalOpen || editingStory) {
        setIsAddModalOpen(false);
        setEditingStory(null);
        return;
      }
      if (activeTab !== 'player') {
        setActiveTab('player');
        return;
      }
      void CapApp.exitApp();
    })
      .then((handle) => {
        removeListener = () => handle.remove();
      })
      .catch(() => undefined);

    return () => {
      void removeListener?.();
    };
  }, [activeTab, editingStory, isAddModalOpen]);

  const customStories = useMemo(
    () => stories.filter((s) => !s.isBuiltIn),
    [stories]
  );

  const storageByStoryMap = useMemo(
    () =>
      new Map(
        byStory.map((row) => [
          row.storyId,
          { clipCount: row.clipCount, totalBytes: row.totalBytes },
        ])
      ),
    [byStory]
  );

  const handleSaveNewStory = useCallback(
    async (story: AudioStory) => {
      await saveStoryToDb(story);
      await refreshAllData();
      player.selectStory(story.id, false);
      setActiveTab('player');
      // Immediately convert the uploaded story into cached offline audio without requiring playback
      player.enqueueStoryAudioBuild(story);
    },
    [player, refreshAllData]
  );

  const handleUpdateStory = useCallback(
    async (updatedStory: AudioStory, changedTrackIds?: string[]) => {
      const prevStory = stories.find((s) => s.id === updatedStory.id);
      if (changedTrackIds && changedTrackIds.length > 0) {
        player.resetActiveAudioIfMatching(updatedStory.id, changedTrackIds);
        for (const tid of changedTrackIds) {
          await deleteTrackAudio(tid);
        }
        if (prevStory) {
          await invalidateServerCacheForStoryTracks(
            prevStory,
            changedTrackIds,
            player.audioLanguage
          );
        }
      }
      await saveStoryToDb(updatedStory);
      await refreshAllData();
      if (changedTrackIds && changedTrackIds.length > 0) {
        player.enqueueStoryAudioBuild(updatedStory, changedTrackIds, {
          forceRegenerate: true,
        });
      } else if (changedTrackIds === undefined) {
        player.enqueueStoryAudioBuild(updatedStory);
      }
    },
    [player, refreshAllData, stories]
  );

  const handleAppendEpisode = useCallback(
    async (storyId: string, rawText: string, episodeTitle: string) => {
      const target = stories.find((s) => s.id === storyId);
      if (!target) {
        throw new Error('গল্পটি খুঁজে পাওয়া যায়নি।');
      }
      const nextEpNumber = target.tracks.length + 1;
      const newTracks = parseRawTextToTracks(
        target.id,
        rawText,
        target.defaultVoice,
        target.tracks[0]?.ambience ?? 'hotel_night',
        nextEpNumber
      );
      if (newTracks.length === 0) {
        throw new Error('কোনো পর্ব তৈরি করা যায়নি।');
      }
      if (newTracks.length === 1 && episodeTitle) {
        newTracks[0].title = episodeTitle;
      }

      const updatedStory: AudioStory = {
        ...target,
        tracks: [...target.tracks, ...newTracks],
        subtitle: `${target.tracks.length + newTracks.length} পর্বের অডিওবুক`,
      };

      await saveStoryToDb(updatedStory);
      await refreshAllData();
      player.enqueueStoryAudioBuild(
        updatedStory,
        newTracks.map((t) => t.id)
      );
    },
    [player, refreshAllData, stories]
  );

  const handleDeleteStory = useCallback(
    async (storyId: string) => {
      const target = stories.find((s) => s.id === storyId);
      player.cancelAutoBuild(storyId);
      player.resetActiveAudioIfMatching(storyId);
      await deleteStoryAudio(storyId);
      if (target) {
        await invalidateServerCacheForStoryTracks(
          target,
          undefined,
          player.audioLanguage
        );
      }
      await deleteStoryFromDb(storyId);
      const remaining = await refreshAllData();
      if (player.activeStory?.id === storyId && remaining.length > 0) {
        player.selectStory(remaining[0].id, false);
      }
    },
    [player, refreshAllData, stories]
  );

  const handleRestoreBuiltinStories = useCallback(async () => {
    await restoreDeletedBuiltinStories();
    const loaded = await refreshAllData();
    if (!player.activeStory && loaded.length > 0) {
      player.selectStory(loaded[0].id, false);
    }
  }, [player, refreshAllData]);

  const handleDeleteTrackAudio = useCallback(
    async (trackId: string) => {
      const ownerStory =
        stories.find((s) => s.tracks.some((t) => t.id === trackId)) ??
        player.activeStory;
      player.resetActiveAudioIfMatching(ownerStory?.id, [trackId]);
      await deleteTrackAudio(trackId);
      if (ownerStory) {
        await invalidateServerCacheForStoryTracks(
          ownerStory,
          [trackId],
          player.audioLanguage
        );
      }
      await refreshStorageSummary();
    },
    [player, refreshStorageSummary, stories]
  );

  const navItems: Array<{
    id: AppTab;
    label: string;
    Icon: typeof Headphones;
  }> = [
    { id: 'player', label: strings.navPlayer, Icon: Headphones },
    { id: 'library', label: strings.navLibrary, Icon: BookOpen },
    { id: 'backup', label: strings.navBackup, Icon: Archive },
    { id: 'settings', label: strings.navSettings, Icon: Settings },
  ];

  const showMiniPlayer = Boolean(
    player.playingStory &&
      (activeTab !== 'player' || !player.isViewingPlayingTrack)
  );
  const viewingPlayingTrack =
    !player.playingStory || player.isViewingPlayingTrack;
  const showErrorOnViewedTrack =
    viewingPlayingTrack || player.playbackState === 'failed';

  return (
    <div className="flex min-h-screen w-full flex-col bg-[var(--gb-bg)] text-[var(--gb-text)]">
      {showSplash && (
        <BookSplashScreen
          ready={dbInitialized}
          onFinish={() => setShowSplash(false)}
        />
      )}
      {/* Unified Header (Mobile compact + Wide PC top navigation) */}
      <header className="sticky top-0 z-30 border-b border-[var(--gb-border)] bg-[var(--gb-surface)]/92 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Left: Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('player')}
            className="flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]">
              <Headphones className="h-4 w-4" />
            </span>
            <span className="font-serif text-lg font-bold tracking-tight text-[var(--gb-text)]">
              {strings.appName}
            </span>
          </button>

          {/* Center: Desktop inline navigation links */}
          <nav
            aria-label="প্রধান নেভিগেশন"
            className="hidden items-center gap-1 lg:flex"
          >
            {navItems.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-bold ${
                    active
                      ? 'bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                      : 'text-[var(--gb-text-secondary)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Storage size, Language toggle, Theme toggle */}
          <div className="flex shrink-0 items-center gap-2 text-xs">
            {totalClips > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('backup')}
                className="hidden cursor-pointer whitespace-nowrap rounded-lg px-2 py-1 font-medium text-[var(--gb-text-muted)] tabular-nums hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)] sm:inline"
              >
                {formatBytesBn(totalBytes)}
              </button>
            )}

            <div
              role="group"
              aria-label={strings.uiLanguageTitle}
              className="flex items-center rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-0.5"
            >
              {UI_LANGUAGE_OPTIONS.map((opt) => {
                const active = uiLanguage === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => handleChangeUiLanguage(opt.code)}
                    className={`cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      active
                        ? 'bg-[var(--gb-surface)] text-[var(--gb-accent)] shadow-xs'
                        : 'text-[var(--gb-text-muted)] hover:text-[var(--gb-text)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleToggleTheme}
              title={theme === 'dark' ? 'লাইট থিম চালু করুন' : 'ডার্ক থিম চালু করুন'}
              aria-label={theme === 'dark' ? 'লাইট থিম চালু করুন' : 'ডার্ক থিম চালু করুন'}
              className="gb-btn-press inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text)] hover:border-[var(--gb-accent)] hover:text-[var(--gb-accent)]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Live Automatic Background Audio Generation Strip */}
        {(player.autoBuildState.active ||
          player.autoBuildState.statusMessage ||
          player.autoBuildState.errorMessage) && (
          <div className="border-t border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-4 py-2.5 text-xs sm:px-6">
            <div className="mx-auto max-w-6xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  {player.autoBuildState.active ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--gb-accent)]" />
                  ) : player.autoBuildState.errorMessage ? (
                    <X className="h-4 w-4 shrink-0 text-[var(--gb-danger)]" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--gb-success)]" />
                  )}
                  <span
                    className={`truncate font-medium ${
                      player.autoBuildState.errorMessage
                        ? 'text-[var(--gb-danger)]'
                        : 'text-[var(--gb-text)]'
                    }`}
                  >
                    {player.autoBuildState.errorMessage
                      ? player.autoBuildState.errorMessage
                      : player.autoBuildState.statusMessage
                        ? player.autoBuildState.statusMessage
                        : `অডিও তৈরি হচ্ছে: ${player.autoBuildState.storyTitle ?? ''} (${player.autoBuildState.completedBlocks}/${player.autoBuildState.totalBlocks})`}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {player.autoBuildState.errorMessage && (
                    <button
                      type="button"
                      onClick={() => player.retryAutoBuild()}
                      className="gb-btn-press inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--gb-accent)] px-2.5 py-1 text-xs font-bold text-[var(--gb-accent-fg)]"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>আবার চেষ্টা করুন</span>
                    </button>
                  )}
                  {player.autoBuildState.active ? (
                    <button
                      type="button"
                      onClick={() => player.cancelAutoBuild()}
                      className="cursor-pointer font-bold text-[var(--gb-danger)] hover:underline"
                    >
                      বাতিল
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => player.dismissAutoBuildNotice()}
                      className="cursor-pointer font-semibold text-[var(--gb-text-muted)] hover:text-[var(--gb-text)]"
                    >
                      বন্ধ
                    </button>
                  )}
                </div>
              </div>

              {player.autoBuildState.active &&
                player.autoBuildState.totalBlocks > 0 && (
                  <div className="relative mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--gb-border)]">
                    <div
                      className="gb-progress-shimmer relative h-full rounded-full bg-[var(--gb-accent)] transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (player.autoBuildState.completedBlocks /
                              player.autoBuildState.totalBlocks) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                )}
            </div>
          </div>
        )}
      </header>

      {/* Main Responsive Content */}
      <main
        className={`mx-auto w-full max-w-6xl flex-1 px-4 pt-5 sm:px-6 ${
          showMiniPlayer ? 'pb-44 lg:pb-28' : 'pb-28 lg:pb-12'
        }`}
      >
        {cleanupNotice && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[var(--gb-success)]/40 bg-[var(--gb-success-soft)] px-4 py-3 text-xs font-medium text-[var(--gb-text)]">
            <span>{cleanupNotice}</span>
            <button
              type="button"
              onClick={() => setCleanupNotice(null)}
              className="shrink-0 cursor-pointer font-bold text-[var(--gb-success)]"
            >
              বন্ধ
            </button>
          </div>
        )}
        {!dbInitialized ? (
          <div className="py-20 text-center text-sm text-[var(--gb-text-muted)]">
            {strings.loadingLibrary}
          </div>
        ) : (
          <div key={activeTab} className="gb-tab-enter">
            {activeTab === 'player' ? (
              <AudioPlayerShell
                stories={stories}
                activeStory={player.activeStory}
                activeTrack={player.activeTrack}
                trackIndex={player.trackIndex}
                trackBlocks={player.trackBlocks}
                activeBlockIndex={player.activeBlockIndex}
                isPlaying={viewingPlayingTrack ? player.isPlaying : false}
                isLoading={viewingPlayingTrack ? player.isLoading : false}
                playbackState={
                  viewingPlayingTrack ? player.playbackState : 'idle'
                }
                isOnline={player.isOnline}
                currentTime={viewingPlayingTrack ? player.currentTime : 0}
                duration={viewingPlayingTrack ? player.duration : 0}
                audioVolume={player.audioVolume}
                sleepTimerMode={player.sleepTimerMode}
                sleepTimerRemainingSec={player.sleepTimerRemainingSec}
                error={showErrorOnViewedTrack ? player.error : null}
                quotaError={showErrorOnViewedTrack ? player.quotaError : null}
                fallbackNotice={
                  viewingPlayingTrack ? player.fallbackNotice : null
                }
                activePlaybackEngine={
                  viewingPlayingTrack ? player.activePlaybackEngine : null
                }
                activeProviderUsed={
                  viewingPlayingTrack ? player.activeProviderUsed : null
                }
                audioLanguage={player.audioLanguage}
                serverGeminiAvailable={player.serverGeminiAvailable}
                serverEdgeAvailable={player.serverEdgeAvailable}
                serverCartesiaAvailable={player.serverCartesiaAvailable}
                strings={strings}
                playbackRate={player.playbackRate}
                expressive={player.expressive}
                ambienceEnabled={player.ambienceEnabled}
                ambienceVolume={player.ambienceVolume}
                atmosphereSnapshot={player.atmosphereSnapshot}
                autoAdvance={player.autoAdvance}
                cachedTrackCounts={byTrackId}
                onSelectStory={(id) => player.selectStory(id, false)}
                onSelectTrack={(idx) => player.selectTrack(idx, true)}
                onChangeAudioLanguage={player.setAudioLanguage}
                onTogglePlayPause={player.togglePlayPause}
                onRetry={player.retryActiveBlock}
                onStepTrack={player.stepTrack}
                onStepBlock={player.stepBlock}
                onSeekTo={player.seekTo}
                onSkipSeconds={player.skipSeconds}
                onUpdatePlaybackRate={player.updatePlaybackRate}
                onChangeAudioVolume={player.updateAudioVolume}
                onChangeSleepTimer={player.setSleepTimer}
                onToggleExpressive={() => player.setExpressive((v) => !v)}
                onToggleAmbience={player.toggleAmbience}
                onChangeAmbienceVolume={player.updateAmbienceVolume}
                onPreviewAmbience={player.previewAmbience}
                onToggleAutoAdvance={() => player.setAutoAdvance((v) => !v)}
                onOpenAddStory={() => {
                  setEditingStory(null);
                  setIsAddModalOpen(true);
                }}
                onOpenStudioForStory={(story) => {
                  setEditingStory(story);
                  setIsAddModalOpen(true);
                }}
                onOpenSettings={() => setActiveTab('settings')}
                onGenerateTrackAudio={(trackId, forceRegenerate) => {
                  if (!player.activeStory) return;
                  if (forceRegenerate) {
                    void player.regenerateStoryAudio(player.activeStory, [
                      trackId,
                    ]);
                  } else {
                    player.enqueueStoryAudioBuild(player.activeStory, [
                      trackId,
                    ]);
                  }
                }}
                onDeleteTrackAudio={(trackId) => void handleDeleteTrackAudio(trackId)}
                onDismissFallbackNotice={player.dismissFallbackNotice}
                onClearError={player.clearError}
              />
            ) : activeTab === 'library' ? (
              <StoriesLibraryView
                stories={stories}
                activeStoryId={player.activeStory?.id}
                storageByStory={storageByStoryMap}
                byTrackId={byTrackId}
                autoBuildState={player.autoBuildState}
                playbackHistory={player.playbackHistory}
                deletedBuiltinsCount={deletedBuiltinsCount}
                strings={strings}
                onPlayStory={(storyId) => {
                  player.selectStory(storyId, false);
                  setActiveTab('player');
                }}
                onResumeStory={(storyId) => {
                  player.resumeStoryFromHistory(storyId, true);
                  setActiveTab('player');
                }}
                onPlayStoryTrack={(storyId, trackIdx) => {
                  player.selectStoryAndTrack(storyId, trackIdx, true);
                  setActiveTab('player');
                }}
                onAddNewStory={() => {
                  setEditingStory(null);
                  setIsAddModalOpen(true);
                }}
                onEditStory={(story) => {
                  setEditingStory(story);
                  setIsAddModalOpen(true);
                }}
                onDeleteStory={(storyId) => void handleDeleteStory(storyId)}
                onRestoreBuiltinStories={() => void handleRestoreBuiltinStories()}
                onGenerateStoryAudio={(story) =>
                  player.enqueueStoryAudioBuild(story)
                }
                onRegenerateStoryAudio={(story) =>
                  void player.regenerateStoryAudio(story)
                }
                onCancelAutoBuild={(storyId) => player.cancelAutoBuild(storyId)}
              />
            ) : activeTab === 'backup' ? (
              <BackupStorageView
                stories={stories}
                totalBytes={totalBytes}
                totalClips={totalClips}
                otherClipsCount={otherClipsCount}
                otherBytes={otherBytes}
                byStory={byStory}
                byTrackId={byTrackId}
                expressive={player.expressive}
                audioLanguage={player.audioLanguage}
                strings={strings}
                onRefreshData={async () => {
                  await refreshAllData();
                }}
                onResetActiveAudio={(targetStoryId) =>
                  player.resetActiveAudioIfMatching(targetStoryId)
                }
              />
            ) : (
              <SettingsView
                expressive={player.expressive}
                ambienceEnabled={player.ambienceEnabled}
                ambienceVolume={player.ambienceVolume}
                autoAdvance={player.autoAdvance}
                voiceSourcePreference={player.voiceSourcePreference}
                audioLanguage={player.audioLanguage}
                uiLanguage={uiLanguage}
                theme={theme}
                serverGeminiAvailable={player.serverGeminiAvailable}
                serverEdgeAvailable={player.serverEdgeAvailable}
                serverCartesiaAvailable={player.serverCartesiaAvailable}
                freeApisStatus={player.freeApisStatus}
                strings={strings}
                onChangeVoiceSourcePreference={player.setVoiceSourcePreference}
                onChangeAudioLanguage={player.setAudioLanguage}
                onChangeUiLanguage={handleChangeUiLanguage}
                onChangeTheme={setThemeState}
                onToggleExpressive={() => player.setExpressive((v) => !v)}
                onToggleAmbience={player.toggleAmbience}
                onChangeAmbienceVolume={player.updateAmbienceVolume}
                onPreviewAmbience={player.previewAmbience}
                onToggleAutoAdvance={() => player.setAutoAdvance((v) => !v)}
              />
            )}
          </div>
        )}

      </main>

      {showMiniPlayer && player.playingStory && (
        <MiniPlayer
          story={player.playingStory}
          track={player.playingTrack ?? undefined}
          isPlaying={player.isPlaying}
          isLoading={player.isLoading}
          onOpenPlayingStory={() => {
            player.focusPlayingStory();
            setActiveTab('player');
          }}
          onTogglePlayPause={player.togglePlayingStoryPlayPause}
        />
      )}

      {/* Mobile Bottom Navigation Bar (hidden on lg+ desktop) */}
      <nav
        aria-label="প্রধান নেভিগেশন"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--gb-border)] bg-[var(--gb-surface)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`gb-btn-press flex min-h-[60px] cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-bold ${
                  active
                    ? 'text-[var(--gb-accent)]'
                    : 'text-[var(--gb-text-muted)] hover:text-[var(--gb-text)]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <AddStoryModal
        isOpen={isAddModalOpen}
        editingStory={editingStory}
        existingCustomStories={customStories}
        byTrackId={byTrackId}
        autoBuildState={player.autoBuildState}
        preferredTtsProvider={
          player.voiceSourcePreference === 'device'
            ? 'auto'
            : player.voiceSourcePreference
        }
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingStory(null);
        }}
        onSaveNewStory={handleSaveNewStory}
        onUpdateStory={handleUpdateStory}
        onAppendEpisodeToStory={handleAppendEpisode}
        onGenerateTracks={(story, trackIds, forceRegenerate) => {
          if (forceRegenerate) {
            void player.regenerateStoryAudio(story, trackIds);
          } else {
            player.enqueueStoryAudioBuild(story, trackIds);
          }
        }}
        onRetryFailed={(story) => player.retryFailedSegmentsOnly(story)}
      />
    </div>
  );
}
