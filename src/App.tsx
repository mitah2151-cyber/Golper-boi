import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import {
  Archive,
  BookOpen,
  Headphones,
  Settings,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AddStoryModal } from './components/AddStoryModal';
import { AudioPlayerShell } from './components/AudioPlayerShell';
import { BackupStorageView } from './components/BackupStorageView';
import { SettingsView } from './components/SettingsView';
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
import { useAudioDramaPlayer } from './hooks/useAudioDramaPlayer';
import {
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
  initDatabaseAndLoadStories,
  saveStoryToDb,
} from './services/localDatabase';

type AppTab = 'player' | 'library' | 'backup' | 'settings';

const UI_LANG_STORAGE_KEY = 'madam_ui_lang_v1';

function loadUiLanguage(): UiLanguageCode {
  try {
    const raw = localStorage.getItem(UI_LANG_STORAGE_KEY);
    if (raw === 'bn' || raw === 'en') return raw;
  } catch {
    // Ignore storage issues
  }
  return 'bn';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('player');
  const [uiLanguage, setUiLanguageState] = useState<UiLanguageCode>(() =>
    loadUiLanguage()
  );
  const [stories, setStories] = useState<AudioStory[]>(BUILTIN_STORIES);
  const [dbInitialized, setDbInitialized] = useState(false);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingStory, setEditingStory] = useState<AudioStory | null>(null);

  const [totalBytes, setTotalBytes] = useState<number>(0);
  const [totalClips, setTotalClips] = useState<number>(0);
  const [byStory, setByStory] = useState<StoryStorageBreakdown[]>([]);
  const [byTrackId, setByTrackId] = useState<Map<string, number>>(new Map());

  const strings = useMemo(() => getAppStrings(uiLanguage), [uiLanguage]);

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
      setByStory(summary.byStory);
      setByTrackId(summary.byTrackId);
    } catch {
      // Ignore transient summary errors
    }
  }, []);

  const refreshAllData = useCallback(async () => {
    const loadedStories = await getAllStories();
    if (loadedStories.length > 0) {
      setStories(loadedStories);
    }
    await refreshStorageSummary();
  }, [refreshStorageSummary]);

  // Boot local SQLite/IndexedDB storage and dismiss SplashScreen
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const initialStories = await initDatabaseAndLoadStories();
        void requestPersistentBrowserStorage();
        if (active && initialStories.length > 0) {
          setStories(initialStories);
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
    },
    [player, refreshAllData]
  );

  const handleUpdateStory = useCallback(
    async (updatedStory: AudioStory) => {
      await saveStoryToDb(updatedStory);
      await refreshAllData();
    },
    [refreshAllData]
  );

  const handleAppendEpisode = useCallback(
    async (storyId: string, rawText: string, episodeTitle: string) => {
      const target = stories.find((s) => s.id === storyId);
      if (!target) {
        throw new Error('গল্পটি খুঁজে পাওয়া যায়নি।');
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
        throw new Error('কোনো পর্ব তৈরি করা যায়নি।');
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
    },
    [refreshAllData, stories]
  );

  const handleDeleteCustomStory = useCallback(
    async (storyId: string) => {
      await deleteStoryAudio(storyId);
      await deleteStoryFromDb(storyId);
      await refreshAllData();
      if (player.activeStory?.id === storyId) {
        player.selectStory(BUILTIN_STORIES[0].id, false);
      }
    },
    [player, refreshAllData]
  );

  const handleDeleteTrackAudio = useCallback(
    async (trackId: string) => {
      await deleteTrackAudio(trackId);
      await refreshStorageSummary();
    },
    [refreshStorageSummary]
  );

  const hasServerFreeMultiLang = Boolean(
    player.freeApisStatus?.freeApis.tts.some((t) => t.id === 'google-free-tts')
  );

  const keyStatusLabel = player.serverGeminiAvailable
    ? strings.serverApiReady
    : player.serverCartesiaAvailable
      ? 'Cartesia API সক্রিয়'
      : hasServerFreeMultiLang
        ? 'ফ্রি মাল্টি-ল্যাঙ্গুয়েজ API'
        : strings.deviceVoiceActive;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-lg flex-col bg-[#11100F] text-[#F4F1EA] sm:border-x sm:border-[#221F1D]">
      {/* Compact Safe-Area Phone Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#262320] bg-[#11100F]/95 pt-[env(safe-area-inset-top)] backdrop-blur-xs">
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="min-w-0">
            <span className="block truncate font-serif text-lg font-bold tracking-tight text-[#F4F1EA]">
              {strings.appName}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 text-[11px]">
            {totalClips > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('backup')}
                className="hidden cursor-pointer text-[#A8A29E] tabular-nums hover:text-[#F4F1EA] min-[390px]:inline"
              >
                {formatBytesBn(totalBytes)}
              </button>
            )}

            <div
              role="group"
              aria-label={strings.uiLanguageTitle}
              className="flex items-center gap-1.5"
            >
              {UI_LANGUAGE_OPTIONS.map((opt, idx) => (
                <span key={opt.code} className="inline-flex items-center gap-1.5">
                  {idx > 0 && <span className="text-[#3A3531]">·</span>}
                  <button
                    type="button"
                    onClick={() => handleChangeUiLanguage(opt.code)}
                    className={`cursor-pointer font-semibold transition-colors ${
                      uiLanguage === opt.code
                        ? 'text-[#D95D39]'
                        : 'text-[#A8A29E] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {opt.label}
                  </button>
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="cursor-pointer font-semibold text-[#D6CFC4] underline decoration-[#3A3531] underline-offset-4 hover:text-[#D95D39]"
            >
              {keyStatusLabel}
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content (Bottom Padding for Mobile Tab Bar) */}
      <main className="w-full flex-1 px-4 pt-4 pb-28">
        {!dbInitialized ? (
          <div className="py-16 text-center text-xs text-[#A8A29E]">
            {strings.loadingLibrary}
          </div>
        ) : activeTab === 'player' ? (
          <AudioPlayerShell
            stories={stories}
            activeStory={player.activeStory}
            activeTrack={player.activeTrack}
            trackIndex={player.trackIndex}
            trackBlocks={player.trackBlocks}
            activeBlockIndex={player.activeBlockIndex}
            isPlaying={player.isPlaying}
            isLoading={player.isLoading}
            currentTime={player.currentTime}
            duration={player.duration}
            error={player.error}
            quotaError={player.quotaError}
            fallbackNotice={player.fallbackNotice}
            activePlaybackEngine={player.activePlaybackEngine}
            activeProviderUsed={player.activeProviderUsed}
            audioLanguage={player.audioLanguage}
            serverGeminiAvailable={player.serverGeminiAvailable}
            strings={strings}
            playbackRate={player.playbackRate}
            expressive={player.expressive}
            ambienceEnabled={player.ambienceEnabled}
            atmosphereSnapshot={player.atmosphereSnapshot}
            autoAdvance={player.autoAdvance}
            cachedTrackCounts={byTrackId}
            onSelectStory={(id) => player.selectStory(id, false)}
            onSelectTrack={(idx) => player.selectTrack(idx, true)}
            onChangeAudioLanguage={player.setAudioLanguage}
            onTogglePlayPause={player.togglePlayPause}
            onPlayWithDeviceTts={player.playActiveBlockWithDeviceTts}
            onStepTrack={player.stepTrack}
            onStepBlock={player.stepBlock}
            onSeekTo={player.seekTo}
            onSkipSeconds={player.skipSeconds}
            onUpdatePlaybackRate={player.updatePlaybackRate}
            onToggleExpressive={() => player.setExpressive((v) => !v)}
            onToggleAmbience={player.toggleAmbience}
            onToggleAutoAdvance={() => player.setAutoAdvance((v) => !v)}
            onOpenAddStory={() => {
              setEditingStory(null);
              setIsAddModalOpen(true);
            }}
            onOpenSettings={() => setActiveTab('settings')}
            onDeleteTrackAudio={(trackId) => void handleDeleteTrackAudio(trackId)}
            onDismissFallbackNotice={player.dismissFallbackNotice}
            onClearError={player.clearError}
          />
        ) : activeTab === 'library' ? (
          <StoriesLibraryView
            stories={stories}
            activeStoryId={player.activeStory?.id}
            storageByStory={storageByStoryMap}
            strings={strings}
            onPlayStory={(storyId) => {
              player.selectStory(storyId, false);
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
            onDeleteStory={(storyId) => void handleDeleteCustomStory(storyId)}
          />
        ) : activeTab === 'backup' ? (
          <BackupStorageView
            stories={stories}
            totalBytes={totalBytes}
            totalClips={totalClips}
            byStory={byStory}
            byTrackId={byTrackId}
            expressive={player.expressive}
            audioLanguage={player.audioLanguage}
            strings={strings}
            onRefreshData={refreshAllData}
          />
        ) : (
          <SettingsView
            expressive={player.expressive}
            ambienceEnabled={player.ambienceEnabled}
            autoAdvance={player.autoAdvance}
            voiceSourcePreference={player.voiceSourcePreference}
            audioLanguage={player.audioLanguage}
            uiLanguage={uiLanguage}
            serverGeminiAvailable={player.serverGeminiAvailable}
            serverCartesiaAvailable={player.serverCartesiaAvailable}
            freeApisStatus={player.freeApisStatus}
            strings={strings}
            onChangeVoiceSourcePreference={player.setVoiceSourcePreference}
            onChangeAudioLanguage={player.setAudioLanguage}
            onChangeUiLanguage={handleChangeUiLanguage}
            onToggleExpressive={() => player.setExpressive((v) => !v)}
            onToggleAmbience={player.toggleAmbience}
            onToggleAutoAdvance={() => player.setAutoAdvance((v) => !v)}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="প্রধান নেভিগেশন"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#262320] bg-[#161412]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xs"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 sm:border-x sm:border-[#221F1D]">
          <button
            type="button"
            onClick={() => setActiveTab('player')}
            className={`flex min-h-[58px] cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'player'
                ? 'text-[#D95D39]'
                : 'text-[#A8A29E] hover:text-[#F4F1EA]'
            }`}
          >
            <Headphones className="h-5 w-5" />
            <span>{strings.navPlayer}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`flex min-h-[58px] cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'library'
                ? 'text-[#D95D39]'
                : 'text-[#A8A29E] hover:text-[#F4F1EA]'
            }`}
          >
            <BookOpen className="h-5 w-5" />
            <span>{strings.navLibrary}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`flex min-h-[58px] cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'backup'
                ? 'text-[#D95D39]'
                : 'text-[#A8A29E] hover:text-[#F4F1EA]'
            }`}
          >
            <Archive className="h-5 w-5" />
            <span>{strings.navBackup}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex min-h-[58px] cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              activeTab === 'settings'
                ? 'text-[#D95D39]'
                : 'text-[#A8A29E] hover:text-[#F4F1EA]'
            }`}
          >
            <Settings className="h-5 w-5" />
            <span>{strings.navSettings}</span>
          </button>
        </div>
      </nav>

      <AddStoryModal
        isOpen={isAddModalOpen}
        editingStory={editingStory}
        existingCustomStories={customStories}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingStory(null);
        }}
        onSaveNewStory={handleSaveNewStory}
        onUpdateStory={handleUpdateStory}
        onAppendEpisodeToStory={handleAppendEpisode}
      />
    </div>
  );
}
