import { App as CapApp } from '@capacitor/app';
import { Preferences } from '@capacitor/preferences';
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
import { PreBuildConfirmSheet } from './components/PreBuildConfirmSheet';
import { SettingsView, type ThemeMode } from './components/SettingsView';
import { StoriesLibraryView } from './components/StoriesLibraryView';
import { getAppTokenHeaders } from './services/appToken';
import {
  estimateAudioGeneration,
  type GenerationEstimate,
  getEngineDisplayLabel,
  getNextTtsProviderOption,
} from './services/creditSaver';
import { getAppStrings, UiLanguageContext } from './data/i18n';
import type { UiLanguageCode } from './data/languages';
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
  backfillCachedAudioDurations,
  deleteNonGeminiCartesiaAudio,
  deleteStoryAudio,
  deleteTrackAudio,
  formatBytesBn,
  getAudioStorageSummary,
  requestPersistentBrowserStorage,
  type StoryStorageBreakdown,
} from './services/audioStorage';
import {
  type BlockDurationMap,
  hydrateBlockDurationsAsync,
  loadBlockDurations,
  subscribeBlockDurations,
} from './services/durationCache';
import {
  isNativeMediaAvailable,
  nativeGetPosition,
} from './services/mediaSessionBridge';
import {
  deleteStoryFromDb,
  getAllStories,
  getDeletedBuiltinIds,
  initDatabaseAndLoadStories,
  restoreDeletedBuiltinStories,
  saveStoryToDb,
} from './services/localDatabase';
import {
  flushAutoBackupOnBackground,
  scheduleIncrementalAutoBackup,
} from './services/autoBackupService';
import {
  ensureStoryVoiceLocks,
  removeStoryVoiceLocks,
} from './services/voiceLockService';
import {
  deleteBookmarksForStory,
  loadAudioPolishPrefs,
} from './services/userLibraryService';

type AppTab = 'player' | 'library' | 'backup' | 'settings';

const UI_LANG_STORAGE_KEY = 'madam_ui_lang_v1';
const THEME_STORAGE_KEY = 'golper_boi_theme_v1';
const LAST_TAB_STORAGE_KEY = 'golper_boi_last_tab_v1';
const STORIES_SNAPSHOT_KEY = 'golper_boi_stories_snapshot_v1';
const SPLASH_SHOWN_SESSION_KEY = 'golper_boi_splash_shown_v1';
const BACKGROUNDED_AT_KEY = 'golper_boi_backgrounded_at_v1';
const RESUME_SPLASH_SUPPRESS_MS = 30 * 60 * 1000;

function isValidAppTab(value: string | null | undefined): value is AppTab {
  return (
    value === 'player' ||
    value === 'library' ||
    value === 'backup' ||
    value === 'settings'
  );
}

function loadLastActiveTab(): AppTab {
  try {
    const raw = localStorage.getItem(LAST_TAB_STORAGE_KEY);
    if (isValidAppTab(raw)) return raw;
  } catch {
    // Ignore storage issues
  }
  return 'player';
}

function saveLastActiveTab(tab: AppTab): void {
  try {
    localStorage.setItem(LAST_TAB_STORAGE_KEY, tab);
  } catch {
    // Ignore quota issues
  }
  void Preferences.set({ key: LAST_TAB_STORAGE_KEY, value: tab }).catch(
    () => undefined
  );
}

function loadCachedStoriesSnapshot(): AudioStory[] {
  try {
    const raw = localStorage.getItem(STORIES_SNAPSHOT_KEY);
    if (!raw) return BUILTIN_STORIES;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as AudioStory[];
    }
  } catch {
    // Ignore corrupt snapshot
  }
  return BUILTIN_STORIES;
}

function saveStoriesSnapshot(list: AudioStory[]): void {
  try {
    localStorage.setItem(STORIES_SNAPSHOT_KEY, JSON.stringify(list));
  } catch {
    // Ignore localStorage quota exceeded on huge libraries
  }
}

function shouldShowSplashOnBoot(): boolean {
  try {
    if (sessionStorage.getItem(SPLASH_SHOWN_SESSION_KEY) === '1') {
      return false;
    }
    const navEntries = performance.getEntriesByType(
      'navigation'
    ) as PerformanceNavigationTiming[];
    if (
      navEntries[0]?.type === 'reload' ||
      navEntries[0]?.type === 'back_forward'
    ) {
      return false;
    }
    const bgRaw = localStorage.getItem(BACKGROUNDED_AT_KEY);
    if (bgRaw) {
      const bgTs = Number(bgRaw);
      if (
        Number.isFinite(bgTs) &&
        bgTs > 0 &&
        Date.now() - bgTs < RESUME_SPLASH_SUPPRESS_MS
      ) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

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
  const [activeTab, setActiveTabState] = useState<AppTab>(() =>
    loadLastActiveTab()
  );
  const userChangedTabRef = useCallback(
    (nextTab: AppTab) => {
      setActiveTabState(nextTab);
      saveLastActiveTab(nextTab);
    },
    []
  );
  const setActiveTab = userChangedTabRef;
  const [uiLanguage, setUiLanguageState] = useState<UiLanguageCode>(() =>
    loadUiLanguage()
  );
  const [theme, setThemeState] = useState<ThemeMode>(() => loadTheme());
  const [stories, setStories] = useState<AudioStory[]>(() =>
    loadCachedStoriesSnapshot()
  );
  const [dbInitialized, setDbInitialized] = useState(false);
  const [showSplash, setShowSplash] = useState<boolean>(() =>
    shouldShowSplashOnBoot()
  );
  const [blockDurations, setBlockDurations] = useState<BlockDurationMap>(() =>
    loadBlockDurations()
  );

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
  const [pendingBuild, setPendingBuild] = useState<{
    estimate: GenerationEstimate;
    run: () => void;
  } | null>(null);

  const strings = useMemo(() => getAppStrings(uiLanguage), [uiLanguage]);
  const isEn = uiLanguage === 'en';
  const t = useCallback((bn: string, en: string) => (isEn ? en : bn), [isEn]);

  // Keep <html lang> in sync with selected UI language
  useEffect(() => {
    document.documentElement.lang = uiLanguage === 'en' ? 'en' : 'bn';
  }, [uiLanguage]);

  // Keep <html class="dark"> and theme-color meta tag in sync
  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#101722' : '#FAF9F6');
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
    saveStoriesSnapshot(loadedStories);
    setDeletedBuiltinsCount(getDeletedBuiltinIds().length);
    await refreshStorageSummary();
    return loadedStories;
  }, [refreshStorageSummary]);

  // Boot local SQLite/IndexedDB storage silently in the background so UI renders immediately
  useEffect(() => {
    let active = true;
    void SplashScreen.hide().catch(() => undefined);
    // Mark splash as consumed for this session right away so any remount skips it
    try {
      sessionStorage.setItem(SPLASH_SHOWN_SESSION_KEY, '1');
    } catch {
      // Ignore
    }
    const unsubDurations = subscribeBlockDurations((next) => {
      if (active) setBlockDurations(next);
    });
    // Skip web splash immediately if native foreground playback is already alive (resume/recreation)
    if (isNativeMediaAvailable()) {
      void nativeGetPosition().then((snap) => {
        if (active && snap?.hasNativeTrack) {
          setShowSplash(false);
        }
      });
    }
    // Restore persisted activeTab from Capacitor Preferences if localStorage was cleared
    void Preferences.get({ key: LAST_TAB_STORAGE_KEY })
      .then((res) => {
        if (!active || !isValidAppTab(res.value)) return;
        const storedLocal = (() => {
          try {
            return localStorage.getItem(LAST_TAB_STORAGE_KEY);
          } catch {
            return null;
          }
        })();
        if (!storedLocal) {
          setActiveTabState(res.value);
          try {
            localStorage.setItem(LAST_TAB_STORAGE_KEY, res.value);
          } catch {
            // Ignore
          }
        }
      })
      .catch(() => undefined);

    (async () => {
      try {
        const [initialStories, hydratedDurations] = await Promise.all([
          initDatabaseAndLoadStories(),
          hydrateBlockDurationsAsync(),
        ]);
        void requestPersistentBrowserStorage();
        if (active) {
          setStories(initialStories);
          saveStoriesSnapshot(initialStories);
          setBlockDurations(hydratedDurations);
          setDeletedBuiltinsCount(getDeletedBuiltinIds().length);
        }
        void backfillCachedAudioDurations();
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
            await fetch('/api/audio-cache/purge-other', {
              method: 'POST',
              headers: getAppTokenHeaders(),
            });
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
      unsubDurations();
    };
  }, [refreshStorageSummary]);

  const player = useAudioDramaPlayer(
    stories,
    () => {
      void refreshStorageSummary();
    },
    dbInitialized
  );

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

  // Trigger incremental SAF auto-backup and mark background timestamp so resume never shows splash
  useEffect(() => {
    const markBackgrounded = () => {
      try {
        localStorage.setItem(BACKGROUNDED_AT_KEY, String(Date.now()));
      } catch {
        // Ignore
      }
      flushAutoBackupOnBackground();
    };

    let removeAppState: (() => Promise<void>) | null = null;
    CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) {
        markBackgrounded();
      }
    })
      .then((handle) => {
        removeAppState = () => handle.remove();
      })
      .catch(() => undefined);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        markBackgrounded();
      }
    };
    const onPageHide = () => {
      markBackgrounded();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      void removeAppState?.();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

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

  const requestBuildWithEstimate = useCallback(
    (
      story: AudioStory,
      options?: {
        trackIds?: string[];
        forceRegenerate?: boolean;
        run?: () => void;
      }
    ) => {
      const activeEngine =
        player.voiceSourcePreference === 'device'
          ? 'auto'
          : player.voiceSourcePreference;
      const polishPrefs = loadAudioPolishPrefs();
      const estimate = estimateAudioGeneration({
        story,
        trackIds: options?.trackIds,
        cachedBlockCountByTrackId: byTrackId,
        engine: activeEngine,
        lang: player.audioLanguage,
        forceRegenerate: options?.forceRegenerate,
        geminiMergeEnabled: polishPrefs.geminiMergeEnabled,
        geminiChunkMaxChars: polishPrefs.geminiChunkMaxChars,
      });
      const runAction =
        options?.run ??
        (() => {
          if (options?.forceRegenerate) {
            void player.regenerateStoryAudio(story, options?.trackIds);
          } else {
            player.enqueueStoryAudioBuild(story, options?.trackIds);
          }
        });
      setPendingBuild({ estimate, run: runAction });
    },
    [byTrackId, player]
  );

  const requestMultiStoryBuildWithEstimate = useCallback(
    (selectedStories: AudioStory[]) => {
      if (selectedStories.length === 0) return;
      const activeEngine =
        player.voiceSourcePreference === 'device'
          ? 'auto'
          : player.voiceSourcePreference;
      const polishPrefs = loadAudioPolishPrefs();
      let totalLines = 0;
      let cachedLines = 0;
      let pendingLines = 0;
      let pendingChars = 0;
      let trackCount = 0;
      let geminiRequestCount = 0;
      let totalGeminiChunks = 0;
      let cachedGeminiChunks = 0;
      const trackTitles: string[] = [];
      for (const s of selectedStories) {
        const est = estimateAudioGeneration({
          story: s,
          cachedBlockCountByTrackId: byTrackId,
          engine: activeEngine,
          lang: player.audioLanguage,
          geminiMergeEnabled: polishPrefs.geminiMergeEnabled,
          geminiChunkMaxChars: polishPrefs.geminiChunkMaxChars,
        });
        totalLines += est.totalLines;
        cachedLines += est.cachedLines;
        pendingLines += est.pendingLines;
        pendingChars += est.pendingChars;
        trackCount += est.trackCount;
        geminiRequestCount += est.geminiRequestCount;
        totalGeminiChunks += est.totalGeminiChunks;
        cachedGeminiChunks += est.cachedGeminiChunks;
        trackTitles.push(...est.trackTitles);
      }
      setPendingBuild({
        estimate: {
          storyTitle:
            selectedStories.length === 1
              ? selectedStories[0].title
              : `${selectedStories.length}টি গল্প একসাথে`,
          trackCount,
          trackTitles,
          totalLines,
          cachedLines,
          pendingLines,
          pendingChars,
          estimatedGeminiMinutes:
            pendingChars > 0 ? Math.max(0.1, Number((pendingChars / 850).toFixed(1))) : 0,
          geminiRequestCount,
          totalGeminiChunks,
          cachedGeminiChunks,
          geminiMergeEnabled: polishPrefs.geminiMergeEnabled,
          geminiChunkMaxChars: polishPrefs.geminiChunkMaxChars,
          engineLabel: getEngineDisplayLabel(activeEngine),
          forceRegenerate: false,
        },
        run: () => player.enqueueMultipleStoriesAudioBuild(selectedStories),
      });
    },
    [byTrackId, player]
  );

  const handleSaveNewStory = useCallback(
    async (story: AudioStory) => {
      ensureStoryVoiceLocks(story);
      await saveStoryToDb(story);
      await refreshAllData();
      scheduleIncrementalAutoBackup('story_added');
      player.selectStory(story.id, false);
      setActiveTab('player');
      // Show pre-build estimate before calling any TTS API
      requestBuildWithEstimate(story);
    },
    [player, refreshAllData, requestBuildWithEstimate]
  );

  const handleUpdateStory = useCallback(
    async (updatedStory: AudioStory, changedTrackIds?: string[]) => {
      const prevStory = stories.find((s) => s.id === updatedStory.id);
      const dirtyTrackIds = new Set<string>(changedTrackIds ?? []);
      const removedTrackIds = new Set<string>();

      if (prevStory) {
        const prevMap = new Map(prevStory.tracks.map((t) => [t.id, t]));
        const nextMap = new Map(updatedStory.tracks.map((t) => [t.id, t]));

        // Detect any deleted track so its old audio/cache is wiped everywhere
        for (const prevTrack of prevStory.tracks) {
          if (!nextMap.has(prevTrack.id)) {
            dirtyTrackIds.add(prevTrack.id);
            removedTrackIds.add(prevTrack.id);
          }
        }

        // Detect any track whose script cues, title, or ambience changed
        for (const nextTrack of updatedStory.tracks) {
          const prevTrack = prevMap.get(nextTrack.id);
          if (!prevTrack) continue;
          const prevSig = JSON.stringify({
            title: prevTrack.title,
            ambience: prevTrack.ambience,
            cues: prevTrack.cues.map((c) => ({
              speaker: c.speaker,
              text: c.text,
              delivery: c.delivery,
              emotion: c.emotion ?? null,
              intensity: c.intensity ?? null,
              pace: c.pace ?? null,
              inlineTags: c.inlineTags ?? null,
              pauseAfterMs: c.pauseAfterMs ?? null,
              sfxId: c.sfxRef?.id ?? null,
            })),
          });
          const nextSig = JSON.stringify({
            title: nextTrack.title,
            ambience: nextTrack.ambience,
            cues: nextTrack.cues.map((c) => ({
              speaker: c.speaker,
              text: c.text,
              delivery: c.delivery,
              emotion: c.emotion ?? null,
              intensity: c.intensity ?? null,
              pace: c.pace ?? null,
              inlineTags: c.inlineTags ?? null,
              pauseAfterMs: c.pauseAfterMs ?? null,
              sfxId: c.sfxRef?.id ?? null,
            })),
          });
          if (prevSig !== nextSig) {
            dirtyTrackIds.add(nextTrack.id);
          }
        }
      }

      const affectedTrackIds = Array.from(dirtyTrackIds);
      const rebuildTrackIds = affectedTrackIds.filter(
        (id) => !removedTrackIds.has(id)
      );

      if (affectedTrackIds.length > 0) {
        player.cancelAutoBuild(updatedStory.id);
        player.resetActiveAudioIfMatching(updatedStory.id, affectedTrackIds);
        for (const tid of affectedTrackIds) {
          await deleteTrackAudio(tid);
        }
        if (prevStory) {
          await invalidateServerCacheForStoryTracks(
            prevStory,
            affectedTrackIds,
            player.audioLanguage
          );
        }
      }

      ensureStoryVoiceLocks(updatedStory);
      await saveStoryToDb(updatedStory);
      await refreshAllData();
      scheduleIncrementalAutoBackup('story_updated');

      if (rebuildTrackIds.length > 0) {
        requestBuildWithEstimate(updatedStory, {
          trackIds: rebuildTrackIds,
          forceRegenerate: true,
          run: () =>
            player.enqueueStoryAudioBuild(updatedStory, rebuildTrackIds, {
              forceRegenerate: true,
            }),
        });
      } else if (changedTrackIds === undefined) {
        requestBuildWithEstimate(updatedStory);
      }
    },
    [player, refreshAllData, requestBuildWithEstimate, stories]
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

      // Preserve locked voices for existing characters; assign deterministic locks only to new characters
      ensureStoryVoiceLocks(updatedStory);
      await saveStoryToDb(updatedStory);
      await refreshAllData();
      scheduleIncrementalAutoBackup('episode_appended');
      requestBuildWithEstimate(updatedStory, {
        trackIds: newTracks.map((t) => t.id),
      });
    },
    [refreshAllData, requestBuildWithEstimate, stories]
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
      removeStoryVoiceLocks(storyId);
      deleteBookmarksForStory(storyId);
      const remaining = await refreshAllData();
      scheduleIncrementalAutoBackup('story_deleted');
      if (player.activeStory?.id === storyId && remaining.length > 0) {
        player.selectStory(remaining[0].id, false);
      }
      player.forgetStoryHistory(storyId);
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

  const isPlayerTab = activeTab === 'player';

  return (
    <UiLanguageContext.Provider value={uiLanguage}>
    <div
      className={`flex w-full flex-col bg-[var(--gb-bg)] text-[var(--gb-text)] ${
        isPlayerTab ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      }`}
    >
      {showSplash && (
        <BookSplashScreen
          ready={dbInitialized}
          onFinish={() => {
            try {
              sessionStorage.setItem('golper_boi_splash_shown_v1', '1');
            } catch {
              // Ignore
            }
            setShowSplash(false);
          }}
        />
      )}
      {/* Unified Minimal Header */}
      <header className="sticky top-0 z-30 shrink-0 border-b border-[var(--gb-border)] bg-[var(--gb-bg)]/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('player')}
            className="flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]">
              <Headphones className="h-4 w-4" />
            </span>
            <span className="gb-text-body font-serif font-bold tracking-tight text-[var(--gb-text)]">
              {strings.appName}
            </span>
          </button>

          {/* Center: Desktop inline navigation links */}
          <nav
            aria-label={t('প্রধান নেভিগেশন', 'Main navigation')}
            className="hidden items-center gap-1 lg:flex"
          >
            {navItems.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`gb-text-body gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-4 font-semibold ${
                    active
                      ? 'bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                      : 'text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right: Theme toggle */}
          <button
            type="button"
            onClick={handleToggleTheme}
            title={
              theme === 'dark'
                ? t('লাইট থিম', 'Light theme')
                : t('ডার্ক থিম', 'Dark theme')
            }
            aria-label={
              theme === 'dark'
                ? t('লাইট থিম চালু করুন', 'Switch to light theme')
                : t('ডার্ক থিম চালু করুন', 'Switch to dark theme')
            }
            className="gb-btn-press inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Concise Background Audio Strip (Single or Multi-story Concurrent) */}
        {(player.autoBuildState.active ||
          player.autoBuildState.waitingForWifi ||
          player.autoBuildState.errorJobs.length > 0 ||
          player.autoBuildState.statusMessage ||
          player.autoBuildState.errorMessage) && (
          <div className="border-t border-[var(--gb-border)] bg-[var(--gb-surface)] px-4 py-2 sm:px-6">
            <div className="mx-auto max-w-6xl space-y-2">
              {player.autoBuildState.activeJobs.length > 0 ? (
                <>
                  {player.autoBuildState.activeJobs.length > 1 && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="gb-text-meta font-semibold text-[var(--gb-text-secondary)] tabular-nums">
                        {isEn
                          ? `Generating audio for ${player.autoBuildState.activeJobs.length} stories`
                          : `একসাথে ${player.autoBuildState.activeJobs.length}টি গল্পের অডিও তৈরি হচ্ছে`}
                        {player.autoBuildState.queuedStories > 0
                          ? isEn
                            ? ` · ${player.autoBuildState.queuedStories} queued`
                            : ` · লাইনে ${player.autoBuildState.queuedStories}টি`
                          : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => player.cancelAutoBuild()}
                        className="gb-text-meta cursor-pointer font-semibold text-[var(--gb-danger)]"
                      >
                        {t('সব বাতিল', 'Cancel all')}
                      </button>
                    </div>
                  )}

                  {player.autoBuildState.activeJobs.map((job) => {
                    const pct =
                      job.totalBlocks > 0
                        ? Math.min(
                            100,
                            Math.round(
                              (job.completedBlocks / job.totalBlocks) * 100
                            )
                          )
                        : 0;
                    const singleRow =
                      player.autoBuildState.activeJobs.length === 1;
                    return (
                      <div key={job.storyId}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--gb-accent)]" />
                            <span className="gb-text-meta truncate font-medium text-[var(--gb-text)] tabular-nums">
                              {job.statusMessage
                                ? `${job.storyTitle} — ${job.statusMessage}`
                                : `${job.storyTitle} (${job.completedBlocks}/${job.totalBlocks})`}
                              {singleRow &&
                              player.autoBuildState.queuedStories > 0
                                ? isEn
                                  ? ` · ${player.autoBuildState.queuedStories} queued`
                                  : ` · লাইনে ${player.autoBuildState.queuedStories}টি`
                                : ''}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              singleRow &&
                              player.autoBuildState.queuedStories === 0
                                ? player.cancelAutoBuild()
                                : player.cancelAutoBuild(job.storyId)
                            }
                            aria-label={`${job.storyTitle} ${t('বাতিল', 'cancel')}`}
                            className="gb-text-meta shrink-0 cursor-pointer font-semibold text-[var(--gb-danger)]"
                          >
                            {t('বাতিল', 'Cancel')}
                          </button>
                        </div>
                        {job.totalBlocks > 0 && (
                          <div className="relative mt-1 h-1 w-full overflow-hidden rounded-full bg-[var(--gb-border)]">
                            <div
                              className="gb-progress-shimmer relative h-full rounded-full bg-[var(--gb-accent)] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </>
              ) : player.autoBuildState.errorJobs.length > 0 ||
                player.autoBuildState.errorMessage ? (
                <div className="space-y-1.5">
                  {(player.autoBuildState.errorJobs.length > 0
                    ? player.autoBuildState.errorJobs
                    : [
                        {
                          storyId: player.autoBuildState.storyId ?? 'err',
                          storyTitle:
                            player.autoBuildState.storyTitle ?? 'অডিও',
                          completedBlocks:
                            player.autoBuildState.completedBlocks,
                          totalBlocks: player.autoBuildState.totalBlocks,
                          errorMessage: player.autoBuildState.errorMessage,
                        },
                      ]
                  ).map((job) => {
                    const isQuotaExhausted = Boolean(
                      job.errorMessage?.includes('কোটা শেষ')
                    );
                    const nextModel = isQuotaExhausted
                      ? getNextTtsProviderOption(player.voiceSourcePreference)
                      : null;
                    return (
                      <div
                        key={job.storyId}
                        className="flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <X className="h-4 w-4 shrink-0 text-[var(--gb-danger)]" />
                          <span className="gb-text-meta min-w-0 flex-1 font-medium text-[var(--gb-danger)]">
                            {job.errorMessage
                              ? `${job.storyTitle}: ${job.errorMessage}`
                              : `${job.storyTitle}: ${t('অডিও তৈরি হয়নি', 'Audio generation failed')}`}
                          </span>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {nextModel && (
                            <button
                              type="button"
                              onClick={() => {
                                player.setVoiceSourcePreference(nextModel.id);
                                player.retryAutoBuild(
                                  job.storyId === 'err'
                                    ? undefined
                                    : job.storyId
                                );
                              }}
                              className="gb-text-meta gb-btn-press inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--gb-warning,#b45309)] px-2.5 py-1 font-bold text-white"
                            >
                              <span>
                                {isEn
                                  ? `Switch model (${nextModel.labelBn})`
                                  : `পরের মডেলে যান (${nextModel.labelBn})`}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              player.retryAutoBuild(
                                job.storyId === 'err' ? undefined : job.storyId
                              )
                            }
                            className="gb-text-meta gb-btn-press inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--gb-accent)] px-2.5 py-1 font-bold text-[var(--gb-accent-fg)]"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>{t('আবার চেষ্টা', 'Retry')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => player.dismissAutoBuildNotice()}
                            className="gb-text-meta cursor-pointer font-semibold text-[var(--gb-text-muted)]"
                          >
                            {t('বন্ধ', 'Close')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : player.autoBuildState.waitingForWifi ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="gb-text-meta min-w-0 flex-1 font-medium text-[var(--gb-text)]">
                    {isEn
                      ? `${player.autoBuildState.queuedStories} story builds waiting for Wi-Fi`
                      : `শুধু Wi-Fi চালু থাকায় ${player.autoBuildState.queuedStories}টি গল্পের অডিও তৈরি অপেক্ষায় আছে`}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => player.continueBuildOnMobileData()}
                      className="gb-text-meta gb-btn-press cursor-pointer rounded-lg bg-[var(--gb-accent)] px-2.5 py-1 font-bold text-[var(--gb-accent-fg)]"
                    >
                      {t('মোবাইল ডাটাতেই চালান', 'Use mobile data')}
                    </button>
                    <button
                      type="button"
                      onClick={() => player.cancelAutoBuild()}
                      className="gb-text-meta cursor-pointer font-semibold text-[var(--gb-danger)]"
                    >
                      {t('বাতিল', 'Cancel')}
                    </button>
                  </div>
                </div>
              ) : player.autoBuildState.statusMessage ? (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--gb-success)]" />
                    <span className="gb-text-meta truncate font-medium text-[var(--gb-text)]">
                      {player.autoBuildState.statusMessage}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => player.dismissAutoBuildNotice()}
                    className="gb-text-meta shrink-0 cursor-pointer font-semibold text-[var(--gb-text-muted)]"
                  >
                    {t('বন্ধ', 'Close')}
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </header>

      {/* Main Responsive Content */}
      <main
        className={`mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 ${
          isPlayerTab
            ? `flex min-h-0 flex-col overflow-hidden pt-2 ${
                showMiniPlayer
                  ? 'pb-[calc(132px+env(safe-area-inset-bottom))] lg:pb-24'
                  : 'pb-[calc(68px+env(safe-area-inset-bottom))] lg:pb-4'
              }`
            : `pt-6 sm:pt-8 ${
                showMiniPlayer ? 'pb-44 lg:pb-28' : 'pb-28 lg:pb-12'
              }`
        }`}
      >
        {cleanupNotice && (
          <div className="mb-3 flex shrink-0 items-center justify-between gap-3 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-4 py-2.5">
            <span className="gb-text-meta truncate text-[var(--gb-text-secondary)]">
              {cleanupNotice}
            </span>
            <button
              type="button"
              onClick={() => setCleanupNotice(null)}
              className="gb-text-meta shrink-0 cursor-pointer font-bold text-[var(--gb-accent)]"
            >
              {t('বন্ধ', 'Close')}
            </button>
          </div>
        )}
        <div
          key={activeTab}
          className={`gb-tab-enter ${
            isPlayerTab ? 'flex min-h-0 flex-1 flex-col overflow-hidden' : ''
          }`}
        >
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
                serverCartesiaAvailable={player.serverCartesiaAvailable}
                strings={strings}
                playbackRate={player.playbackRate}
                expressive={player.expressive}
                ambienceEnabled={player.ambienceEnabled}
                ambienceVolume={player.ambienceVolume}
                atmosphereSnapshot={player.atmosphereSnapshot}
                autoAdvance={player.autoAdvance}
                cachedTrackCounts={byTrackId}
                blockDurations={blockDurations}
                onSelectStory={(id) => player.selectStory(id, false)}
                onSelectTrack={(idx) => player.selectTrack(idx, true)}
                onChangeAudioLanguage={player.setAudioLanguage}
                onTogglePlayPause={player.togglePlayPause}
                onRetry={player.retryActiveBlock}
                onStepTrack={player.stepTrack}
                onStepBlock={player.stepBlock}
                onSeekToBlock={player.seekToBlockAndTime}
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
                  requestBuildWithEstimate(player.activeStory, {
                    trackIds: [trackId],
                    forceRegenerate,
                  });
                }}
                onDeleteTrackAudio={(trackId) => void handleDeleteTrackAudio(trackId)}
                onDismissFallbackNotice={player.dismissFallbackNotice}
                onClearError={player.clearError}
                onRestartStory={player.restartStoryFromBeginning}
                onJumpToBookmark={(bmTrackIdx, bmBlockIdx, bmTimeSec) => {
                  if (!player.activeStory) return;
                  if (bmTrackIdx !== player.trackIndex) {
                    player.selectStoryAndTrack(
                      player.activeStory.id,
                      bmTrackIdx,
                      false
                    );
                    window.setTimeout(() => {
                      player.seekToBlockAndTime(bmBlockIdx, bmTimeSec);
                    }, 120);
                  } else {
                    player.seekToBlockAndTime(bmBlockIdx, bmTimeSec);
                  }
                }}
              />
            ) : activeTab === 'library' ? (
              <StoriesLibraryView
                stories={stories}
                activeStoryId={player.activeStory?.id}
                storageByStory={storageByStoryMap}
                byTrackId={byTrackId}
                blockDurations={blockDurations}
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
                  requestBuildWithEstimate(story)
                }
                onGenerateMultipleStories={(selectedStories) =>
                  requestMultiStoryBuildWithEstimate(selectedStories)
                }
                onRegenerateStoryAudio={(story) =>
                  requestBuildWithEstimate(story, { forceRegenerate: true })
                }
                onCancelAutoBuild={(storyId) => player.cancelAutoBuild(storyId)}
                onChangeAutoBuildConcurrency={(limit) =>
                  player.setAutoBuildConcurrency(limit)
                }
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
                playbackHistory={player.playbackHistory}
                blockDurations={blockDurations}
                expressive={player.expressive}
                audioLanguage={player.audioLanguage}
                strings={strings}
                onRefreshData={async () => {
                  await refreshAllData();
                  await player.reloadPlaybackHistoryFromStorage();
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
                stories={stories}
                onRestoreComplete={async () => {
                  await refreshAllData();
                  await player.reloadPlaybackHistoryFromStorage();
                }}
              />
            )}
          </div>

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
        aria-label={t('প্রধান নেভিগেশন', 'Main navigation')}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--gb-border)] bg-[var(--gb-bg)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`gb-text-meta gb-btn-press flex min-h-[60px] cursor-pointer flex-col items-center justify-center gap-1 font-semibold ${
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
          requestBuildWithEstimate(story, { trackIds, forceRegenerate });
        }}
        onRetryFailed={(story) => player.retryFailedSegmentsOnly(story)}
      />

      <PreBuildConfirmSheet
        estimate={pendingBuild?.estimate ?? null}
        onCancel={() => setPendingBuild(null)}
        onConfirm={() => {
          const action = pendingBuild;
          setPendingBuild(null);
          action?.run();
        }}
      />
    </div>
    </UiLanguageContext.Provider>
  );
}
