import {
  AlertCircle,
  BarChart3,
  ChevronDown,
  Download,
  FolderOpen,
  HardDriveUpload,
  Loader2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { type ChangeEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useUiText, type AppStrings } from '../data/i18n';
import type { AudioLanguageCode } from '../data/languages';
import type { AudioStory } from '../data/madamTypes';
import { invalidateServerCacheForStoryTracks } from '../hooks/useAudioDramaPlayer';
import {
  clearAllAudioStorage,
  deleteNonGeminiCartesiaAudio,
  deleteStoryAudio,
  exportMergedTrackWavFile,
  formatBytesBn,
  requestPersistentBrowserStorage,
  type StoryStorageBreakdown,
} from '../services/audioStorage';
import {
  type AutoBackupMetadata,
  disableAutoBackup,
  enableAutoBackupWithPicker,
  formatBackupTimestampBn,
  loadAutoBackupMeta,
  loadAutoBackupMetaAsync,
  pickAndSetAutoBackupFolder,
  restoreFromBackupFiles,
  restoreFromSafFolder,
  runIncrementalAutoBackup,
  subscribeAutoBackupMeta,
} from '../services/autoBackupService';
import {
  applyBackupImport,
  downloadStoryAudioOfflineBatch,
  exportBackupZip,
  inspectBackupZipFile,
  type BackupInspection,
} from '../services/backupService';
import { getAppTokenHeaders } from '../services/appToken';
import { isAndroidSafAvailable } from '../services/safBackupBridge';
import {
  compressExistingWavClips,
  estimateWavCompressionSavings,
  type WavCompressionEstimate,
} from '../services/mp3CompressionService';
import { formatBengaliDigits } from '../services/creditSaver';
import {
  getListeningSummary,
  loadAudioPolishPrefs,
  loadListeningStats,
  subscribeUserLibrary,
} from '../services/userLibraryService';
import type { PlaybackHistoryMap } from '../utils/playbackHistory';
import type { BlockDurationMap } from '../services/durationCache';
import { BottomSheet } from './BottomSheet';
import { GoogleDriveSyncCard } from './GoogleDriveSyncCard';
import { PublicLibraryCard } from './PublicLibraryCard';

interface BackupStorageViewProps {
  stories: AudioStory[];
  totalBytes: number;
  totalClips: number;
  otherClipsCount?: number;
  otherBytes?: number;
  byStory: StoryStorageBreakdown[];
  byTrackId?: Map<string, number>;
  playbackHistory?: PlaybackHistoryMap;
  blockDurations?: BlockDurationMap;
  expressive?: boolean;
  audioLanguage?: AudioLanguageCode;
  strings?: AppStrings;
  onRefreshData: () => Promise<void>;
  onResetActiveAudio?: (storyId?: string) => void;
}

type StorageSection = 'download' | 'stored' | 'backup';

function AccordionSection({
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  title: string;
  summary?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-[var(--gb-surface-alt)]/60"
      >
        <span className="gb-text-body font-semibold text-[var(--gb-text)]">
          {title}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {summary && (
            <span className="gb-text-meta text-[var(--gb-text-muted)] tabular-nums">
              {summary}
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-[var(--gb-text-muted)] transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>
      {open && (
        <div className="border-t border-[var(--gb-border)] px-5 py-4">
          {children}
        </div>
      )}
    </div>
  );
}

export function BackupStorageView({
  stories,
  totalBytes,
  totalClips,
  otherClipsCount = 0,
  otherBytes = 0,
  byStory,
  byTrackId,
  playbackHistory = {},
  expressive = true,
  audioLanguage = 'auto',
  onRefreshData,
  onResetActiveAudio,
}: BackupStorageViewProps) {
  const { isEn, t } = useUiText();
  const [openSection, setOpenSection] = useState<StorageSection | null>(null);
  const [selectedDownloadStoryId, setSelectedDownloadStoryId] = useState<string>(
    stories[0]?.id ?? ''
  );
  const [exportScope, setExportScope] = useState<'all' | 'single'>('all');
  const [selectedBackupStoryId, setSelectedBackupStoryId] = useState<string>(
    stories[0]?.id ?? ''
  );
  const [includeAudioInBackup, setIncludeAudioInBackup] = useState(true);
  const [progressPct, setProgressPct] = useState<number | null>(null);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<{
    text: string;
    retry?: () => void;
  } | null>(null);
  const [pendingImport, setPendingImport] = useState<BackupInspection | null>(
    null
  );
  const [isBatchDownloading, setIsBatchDownloading] = useState(false);
  const [backupMeta, setBackupMeta] = useState<AutoBackupMetadata>(() =>
    loadAutoBackupMeta()
  );
  const [autoBackupBusy, setAutoBackupBusy] = useState(false);
  const [autoBackupNotice, setAutoBackupNotice] = useState<string | null>(null);
  const [autoBackupError, setAutoBackupError] = useState<string | null>(null);
  const [listenSummary, setListenSummary] = useState(() =>
    getListeningSummary(loadListeningStats())
  );
  const [confirmCleanCompleted, setConfirmCleanCompleted] = useState(false);
  const [compressEstimate, setCompressEstimate] =
    useState<WavCompressionEstimate | null>(null);
  const [checkingCompress, setCheckingCompress] = useState(false);
  const [isCompressing, setIsCompressing] = useState(false);
  const cancelBatchRef = useRef(false);
  const cancelCompressRef = useRef(false);
  const restoreFolderInputRef = useRef<HTMLInputElement | null>(null);
  const safAvailable = isAndroidSafAvailable();

  useEffect(() => {
    void requestPersistentBrowserStorage().catch(() => undefined);
    let active = true;
    void loadAutoBackupMetaAsync().then((meta) => {
      if (active) setBackupMeta(meta);
    });
    const unsub = subscribeAutoBackupMeta((meta) => {
      setBackupMeta(meta);
    });
    const unsubLib = subscribeUserLibrary(() => {
      setListenSummary(getListeningSummary(loadListeningStats()));
    });
    return () => {
      active = false;
      unsub();
      unsubLib();
    };
  }, []);

  const completedCachedRows = useMemo(
    () => byStory.filter((row) => Boolean(playbackHistory[row.storyId]?.completed)),
    [byStory, playbackHistory]
  );
  const completedCachedBytes = useMemo(
    () => completedCachedRows.reduce((s, r) => s + r.totalBytes, 0),
    [completedCachedRows]
  );

  const storyCompletionRows = useMemo(() => {
    return stories
      .map((story) => {
        const hist = playbackHistory[story.id];
        if (!hist || story.tracks.length === 0) return null;
        const pct = hist.completed
          ? 100
          : Math.min(
              99,
              Math.round(
                ((Math.max(0, Math.min(story.tracks.length - 1, hist.trackIndex)) +
                  (hist.duration > 0 ? Math.min(1, hist.currentTime / hist.duration) : 0)) /
                  story.tracks.length) *
                  100
              )
            );
        if (pct <= 0) return null;
        return { storyId: story.id, title: story.title, pct, completed: hist.completed };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .sort((a, b) => b.pct - a.pct);
  }, [playbackHistory, stories]);

  const toggle = (key: StorageSection) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const handleToggleAutoBackup = async () => {
    if (autoBackupBusy) return;
    setAutoBackupError(null);
    setAutoBackupNotice(null);

    if (backupMeta.enabled) {
      const next = disableAutoBackup();
      setBackupMeta(next);
      setAutoBackupNotice('অটো ব্যাকআপ বন্ধ করা হয়েছে।');
      return;
    }

    setAutoBackupBusy(true);
    try {
      const res = await enableAutoBackupWithPicker();
      setBackupMeta(res.meta);
      if (res.ok) {
        setAutoBackupNotice(
          `অটো ব্যাকআপ চালু হয়েছে (${res.meta.folderName ?? 'GolperBoi'})`
        );
      } else {
        setAutoBackupError(
          res.error || 'ফোল্ডার বাছাই না করায় অটো ব্যাকআপ চালু হয়নি।'
        );
      }
    } finally {
      setAutoBackupBusy(false);
    }
  };

  const handleChangeAutoBackupFolder = async () => {
    if (autoBackupBusy) return;
    setAutoBackupError(null);
    setAutoBackupNotice(null);
    setAutoBackupBusy(true);
    try {
      const res = await pickAndSetAutoBackupFolder(true);
      setBackupMeta(res.meta);
      if (res.ok) {
        setAutoBackupNotice(
          `ব্যাকআপ ফোল্ডার সেট হয়েছে: ${res.meta.folderName ?? 'GolperBoi'}`
        );
      } else if (res.error) {
        setAutoBackupError(res.error);
      }
    } finally {
      setAutoBackupBusy(false);
    }
  };

  const handleRunAutoBackupNow = async () => {
    if (autoBackupBusy) return;
    setAutoBackupError(null);
    setAutoBackupNotice(null);
    if (!backupMeta.folderUri) {
      await handleChangeAutoBackupFolder();
      return;
    }
    setAutoBackupBusy(true);
    setAutoBackupNotice('ব্যাকআপ নেওয়া হচ্ছে…');
    try {
      const res = await runIncrementalAutoBackup({
        reason: 'manual_storage',
        forceEvenIfDisabled: true,
      });
      if (res.ok) {
        setAutoBackupNotice(
          res.addedAudioCount > 0
            ? `সম্পন্ন: নতুন ${res.addedAudioCount}টি অডিও (মোট ${res.savedFileCount}টি ফাইল)`
            : `হালনাগাদ সম্পন্ন (মোট ${res.savedFileCount}টি ফাইল)`
        );
      } else {
        setAutoBackupNotice(null);
        setAutoBackupError(res.error || 'ব্যাকআপ সংরক্ষণ করা যায়নি।');
      }
    } finally {
      setAutoBackupBusy(false);
    }
  };

  const handleRestoreFromFolder = async () => {
    if (autoBackupBusy || progressPct !== null) return;
    setAutoBackupError(null);
    setAutoBackupNotice(null);
    setErrorState(null);
    setStatusMessage(null);

    if (!safAvailable) {
      restoreFolderInputRef.current?.click();
      return;
    }

    setAutoBackupBusy(true);
    setProgressPct(5);
    setProgressLabel('ব্যাকআপ ফোল্ডার পড়া হচ্ছে…');
    try {
      const res = await restoreFromSafFolder({
        onProgress: (pct, lbl) => {
          setProgressPct(pct);
          setProgressLabel(lbl);
        },
      });
      await onRefreshData();
      setAutoBackupNotice(
        `রিস্টোর সম্পন্ন: ${res.restoredStories}টি গল্প ও ${res.restoredAudioCount}টি অডিও`
      );
    } catch (err) {
      setAutoBackupError(
        err instanceof Error ? err.message : 'ফোল্ডার থেকে রিস্টোর করা যায়নি।'
      );
    } finally {
      setAutoBackupBusy(false);
      setProgressPct(null);
      setProgressLabel('');
    }
  };

  const handleWebFolderRestoreInput = async (
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    e.target.value = '';
    if (!files || files.length === 0) return;
    setAutoBackupError(null);
    setAutoBackupNotice(null);
    setAutoBackupBusy(true);
    setProgressPct(5);
    setProgressLabel('ফোল্ডার পড়া হচ্ছে…');
    try {
      const res = await restoreFromBackupFiles(files, (pct, lbl) => {
        setProgressPct(pct);
        setProgressLabel(lbl);
      });
      await onRefreshData();
      setAutoBackupNotice(
        `রিস্টোর সম্পন্ন: ${res.restoredStories}টি গল্প ও ${res.restoredAudioCount}টি অডিও`
      );
    } catch (err) {
      setAutoBackupError(
        err instanceof Error ? err.message : 'ফোল্ডার থেকে রিস্টোর করা যায়নি।'
      );
    } finally {
      setAutoBackupBusy(false);
      setProgressPct(null);
      setProgressLabel('');
    }
  };

  const storyTitleMap = new Map(stories.map((s) => [s.id, s.title]));
  const selectedDownloadStory =
    stories.find((s) => s.id === selectedDownloadStoryId) ?? stories[0];

  const handleBatchDownloadStoryAudio = async (forceRegenerate = false) => {
    if (!selectedDownloadStory) return;
    setErrorState(null);
    setStatusMessage(null);
    setIsBatchDownloading(true);
    cancelBatchRef.current = false;
    setProgressPct(1);
    setProgressLabel(selectedDownloadStory.title);

    try {
      const res = await downloadStoryAudioOfflineBatch({
        story: selectedDownloadStory,
        expressive,
        audioLanguage,
        forceRegenerate,
        shouldCancel: () => cancelBatchRef.current,
        onProgress: (pct, lbl) => {
          setProgressPct(pct);
          setProgressLabel(lbl);
        },
      });
      await onRefreshData();
      setStatusMessage(
        cancelBatchRef.current
          ? `থামানো হয়েছে (${res.downloaded}টি সংরক্ষিত)`
          : `সম্পন্ন (${res.totalScenes} অংশ)`
      );
    } catch {
      await onRefreshData();
      setErrorState({
        text: 'ডাউনলোড হয়নি',
        retry: () => void handleBatchDownloadStoryAudio(forceRegenerate),
      });
    } finally {
      setIsBatchDownloading(false);
      setProgressPct(null);
      setProgressLabel('');
    }
  };

  const handleExportTrackWav = async (trackId: string, trackTitle: string) => {
    if (!selectedDownloadStory) return;
    setErrorState(null);
    setStatusMessage(null);
    try {
      const safeName =
        trackTitle.replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 40) || 'episode';
      const msg = await exportMergedTrackWavFile({
        storyId: selectedDownloadStory.id,
        trackId,
        filename: `${safeName}.wav`,
        shareTitle: `${selectedDownloadStory.title} — ${trackTitle}`,
      });
      setStatusMessage(msg);
    } catch {
      setErrorState({
        text: 'পর্বটি সেভ করা যায়নি',
        retry: () => void handleExportTrackWav(trackId, trackTitle),
      });
    }
  };

  const handleExportAllCachedEpisodes = async () => {
    if (!selectedDownloadStory) return;
    const cachedTracks = selectedDownloadStory.tracks.filter(
      (tr) => (byTrackId?.get(tr.id) ?? 0) > 0
    );
    if (cachedTracks.length === 0) {
      setErrorState({ text: 'এই গল্পের কোনো অডিও অফলাইনে সংরক্ষিত নেই।' });
      return;
    }
    setErrorState(null);
    setStatusMessage(null);
    setProgressPct(1);
    let savedCount = 0;
    try {
      for (let i = 0; i < cachedTracks.length; i++) {
        const tr = cachedTracks[i];
        setProgressLabel(`সেভ হচ্ছে: ${tr.title}`);
        setProgressPct(Math.round(((i + 1) / cachedTracks.length) * 100));
        const safeName =
          `${selectedDownloadStory.title}_${tr.title}`
            .replace(/[^\p{L}\p{N}_-]+/gu, '_')
            .slice(0, 48) || `episode_${i + 1}`;
        await exportMergedTrackWavFile({
          storyId: selectedDownloadStory.id,
          trackId: tr.id,
          filename: `${safeName}.wav`,
          shareTitle: `${selectedDownloadStory.title} — ${tr.title}`,
        });
        savedCount++;
      }
      setStatusMessage(`${savedCount}টি পর্ব সেভ হয়েছে`);
    } catch {
      setErrorState({ text: 'সব পর্ব এক্সপোর্ট করা যায়নি' });
    } finally {
      setProgressPct(null);
      setProgressLabel('');
    }
  };

  const handleExportZip = async () => {
    setErrorState(null);
    setStatusMessage(null);
    setProgressPct(1);
    setProgressLabel('ব্যাকআপ তৈরি হচ্ছে…');
    try {
      const targetStoryId =
        exportScope === 'single'
          ? selectedBackupStoryId || stories[0]?.id
          : undefined;
      await exportBackupZip({
        includeAudio: includeAudioInBackup,
        storyId: targetStoryId,
        onProgress: (pct, lbl) => {
          setProgressPct(pct);
          setProgressLabel(lbl);
        },
      });
      setStatusMessage(
        targetStoryId ? 'একক গল্পের ব্যাকআপ তৈরি হয়েছে' : 'ব্যাকআপ তৈরি হয়েছে'
      );
    } catch {
      setErrorState({
        text: 'ব্যাকআপ তৈরি হয়নি',
        retry: () => void handleExportZip(),
      });
    } finally {
      setProgressPct(null);
      setProgressLabel('');
    }
  };

  const handlePickBackupFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorState(null);
    setStatusMessage(null);
    setProgressPct(10);
    setProgressLabel('ফাইল পরীক্ষা হচ্ছে…');
    try {
      const inspection = await inspectBackupZipFile(file, (pct, lbl) => {
        setProgressPct(pct);
        setProgressLabel(lbl);
      });
      setPendingImport(inspection);
    } catch {
      setErrorState({ text: 'ফাইল পড়া যায়নি' });
    } finally {
      setProgressPct(null);
      setProgressLabel('');
    }
  };

  const handleConfirmImport = async (strategy: 'skip' | 'keep_copy') => {
    if (!pendingImport) return;
    setErrorState(null);
    setStatusMessage(null);
    setProgressPct(45);
    setProgressLabel('ইমপোর্ট হচ্ছে…');
    try {
      const res = await applyBackupImport({
        inspection: pendingImport,
        duplicateStrategy: strategy,
        onProgress: (pct, lbl) => {
          setProgressPct(pct);
          setProgressLabel(lbl);
        },
      });
      setPendingImport(null);
      await onRefreshData();
      setStatusMessage(`ইমপোর্ট সম্পন্ন (${res.importedStories} গল্প)`);
    } catch {
      setErrorState({
        text: 'ইমপোর্ট হয়নি',
        retry: () => void handleConfirmImport(strategy),
      });
    } finally {
      setProgressPct(null);
      setProgressLabel('');
    }
  };

  const handleDeleteStoryCache = async (storyId: string) => {
    const story = stories.find((s) => s.id === storyId);
    onResetActiveAudio?.(storyId);
    await deleteStoryAudio(storyId);
    if (story) {
      await invalidateServerCacheForStoryTracks(story, undefined, audioLanguage);
    }
    await onRefreshData();
    setStatusMessage('অডিও মুছে ফেলা হয়েছে');
  };

  const handleClearAllCache = async () => {
    onResetActiveAudio?.();
    await clearAllAudioStorage();
    await onRefreshData();
    setStatusMessage('সব অডিও মুছে ফেলা হয়েছে');
  };

  const handleDeleteCompletedStoriesCache = async () => {
    setConfirmCleanCompleted(false);
    if (completedCachedRows.length === 0) return;
    let freed = 0;
    for (const row of completedCachedRows) {
      freed += row.totalBytes;
      onResetActiveAudio?.(row.storyId);
      await deleteStoryAudio(row.storyId);
    }
    await onRefreshData();
    setStatusMessage(
      `শেষ হওয়া ${completedCachedRows.length}টি গল্পের অডিও মুছে ${formatBytesBn(freed)} খালি হয়েছে`
    );
  };

  const handlePurgeOtherVoices = async () => {
    setErrorState(null);
    const localRes = await deleteNonGeminiCartesiaAudio();
    try {
      await fetch('/api/audio-cache/purge-other', {
        method: 'POST',
        headers: getAppTokenHeaders(),
      });
    } catch {
      // Ignore offline
    }
    await onRefreshData();
    setStatusMessage(
      localRes.deletedCount > 0
        ? `মুছে ফেলা হয়েছে (${localRes.deletedCount}টি)`
        : 'অন্যান্য ভয়েস নেই'
    );
  };

  const formatMbBn = (bytes: number): string => {
    const mb = (Math.max(0, bytes) / (1024 * 1024)).toFixed(1);
    return isEn ? mb : mb.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
  };

  const handleRequestCompressExisting = async () => {
    if (checkingCompress || isCompressing || progressPct !== null) return;
    setErrorState(null);
    setStatusMessage(null);
    setCheckingCompress(true);
    try {
      const prefs = loadAudioPolishPrefs();
      const est = await estimateWavCompressionSavings(prefs.audioCompressionBitrate);
      if (est.wavClipCount === 0) {
        setStatusMessage(
          t(
            'সব অডিও আগে থেকেই ছোট করা আছে (কোনো WAV ক্লিপ নেই)।',
            'All saved audio is already compressed (no WAV clips found).'
          )
        );
        return;
      }
      setCompressEstimate(est);
    } catch {
      setErrorState({
        text: t('WAV ক্লিপ হিসাব করা যায়নি।', 'Could not estimate WAV clips.'),
      });
    } finally {
      setCheckingCompress(false);
    }
  };

  const handleConfirmCompressExisting = async () => {
    const targetBitrate = compressEstimate?.bitrateKbps;
    setCompressEstimate(null);
    setErrorState(null);
    setStatusMessage(null);
    setIsCompressing(true);
    cancelCompressRef.current = false;
    setProgressPct(1);
    setProgressLabel(t('পুরোনো অডিও ছোট করা হচ্ছে…', 'Compressing existing audio…'));

    try {
      const res = await compressExistingWavClips({
        bitrateKbps: targetBitrate,
        shouldCancel: () => cancelCompressRef.current,
        onProgress: (pct, lbl) => {
          setProgressPct(pct);
          setProgressLabel(lbl);
        },
      });
      await onRefreshData();
      if (res.convertedCount > 0) {
        const savedSummary = `${formatMbBn(res.bytesBefore)} MB → ${formatMbBn(res.bytesAfter)} MB`;
        setStatusMessage(
          res.cancelled
            ? t(
                `থামানো হয়েছে (${formatBengaliDigits(res.convertedCount)}টি ছোট হয়েছে: ${savedSummary})`,
                `Stopped (${res.convertedCount} compressed: ${savedSummary})`
              )
            : t(
                `সম্পন্ন: ${formatBengaliDigits(res.convertedCount)}টি অডিও ছোট হয়েছে (${savedSummary})${res.failedCount > 0 ? ` · ${formatBengaliDigits(res.failedCount)}টি অক্ষত আছে` : ''}`,
                `Done: ${res.convertedCount} clips compressed (${savedSummary})${res.failedCount > 0 ? ` · ${res.failedCount} kept as WAV` : ''}`
              )
        );
      } else if (res.cancelled) {
        setStatusMessage(
          t('থামানো হয়েছে — বাকি ক্লিপগুলো অক্ষত আছে।', 'Stopped — remaining clips kept untouched.')
        );
      } else if (res.failedCount > 0) {
        setStatusMessage(
          t(
            'ক্লিপগুলো নিরাপদে আগের WAV ফরম্যাটেই রাখা হয়েছে।',
            'Clips were safely kept in their original WAV format.'
          )
        );
      } else {
        setStatusMessage(
          t('কোনো নতুন WAV ক্লিপ ছোট করার প্রয়োজন হয়নি।', 'No WAV clips needed compression.')
        );
      }
    } catch {
      await onRefreshData();
      setErrorState({
        text: t('সংকোচন সম্পন্ন করা যায়নি।', 'Compression could not finish.'),
      });
    } finally {
      setIsCompressing(false);
      setProgressPct(null);
      setProgressLabel('');
    }
  };

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <h1 className="gb-text-title font-serif font-bold text-[var(--gb-text)]">
        {t('স্টোরেজ', 'Storage')}
      </h1>

      {/* Minimal Numeric Summary */}
      <div className="gb-card grid grid-cols-3 divide-x divide-[var(--gb-border)] rounded-2xl py-4 text-center">
        <div>
          <p className="gb-text-title font-bold text-[var(--gb-text)] tabular-nums">
            {stories.length}
          </p>
          <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)]">{t('গল্প', 'Stories')}</p>
        </div>
        <div>
          <p className="gb-text-title font-bold text-[var(--gb-text)] tabular-nums">
            {totalClips}
          </p>
          <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)]">{t('ক্লিপ', 'Clips')}</p>
        </div>
        <div>
          <p className="gb-text-title font-bold text-[var(--gb-accent)] tabular-nums">
            {formatBytesBn(totalBytes)}
          </p>
          <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)]">
            {t('ব্যবহৃত', 'Used')}
          </p>
        </div>
      </div>

      {/* Compress Existing WAV Clips Card */}
      {totalClips > 0 && (
        <div className="gb-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="min-w-0 flex-1">
            <p className="gb-text-body font-bold text-[var(--gb-text)]">
              {t('আগের অডিও ছোট করুন', 'Shrink Existing Audio')}
            </p>
            <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)]">
              {t(
                'পুরোনো WAV ক্লিপগুলো যাচাই করে নিরাপদে MP3 তে রূপান্তর করে জায়গা বাঁচান।',
                'Safely converts old WAV clips to MP3 after verifying duration.'
              )}
            </p>
          </div>
          <button
            type="button"
            disabled={checkingCompress || isCompressing || progressPct !== null}
            onClick={() => void handleRequestCompressExisting()}
            className="gb-text-meta gb-btn-press inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-3.5 font-bold text-[var(--gb-accent-fg)] disabled:opacity-50"
          >
            {checkingCompress || isCompressing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Minimize2 className="h-4 w-4" />
            )}
            <span>{t('আগের অডিও ছোট করুন', 'Shrink Audio')}</span>
          </button>
        </div>
      )}

      {/* Listening Stats Summary */}
      <div className="gb-card space-y-3 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[var(--gb-accent)]" />
          <h2 className="gb-text-body font-bold text-[var(--gb-text)]">
            {t('শোনার পরিসংখ্যান', 'Listening Stats')}
          </h2>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[var(--gb-border)] rounded-xl bg-[var(--gb-surface-alt)]/60 py-3 text-center">
          <div>
            <p className="gb-text-title font-bold text-[var(--gb-text)] tabular-nums">
              {listenSummary.todayMinutes}
            </p>
            <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)]">
              {t('আজ (মিনিট)', 'Today (min)')}
            </p>
          </div>
          <div>
            <p className="gb-text-title font-bold text-[var(--gb-accent)] tabular-nums">
              {listenSummary.weekMinutes}
            </p>
            <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)]">
              {t('এই সপ্তাহে', 'This week')}
            </p>
          </div>
          <div>
            <p className="gb-text-title font-bold text-[var(--gb-text)] tabular-nums">
              {listenSummary.totalMinutes}
            </p>
            <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)]">
              {t('মোট মিনিট', 'Total min')}
            </p>
          </div>
        </div>
        {storyCompletionRows.length > 0 && (
          <div className="space-y-2 pt-1">
            {storyCompletionRows.slice(0, 5).map((row) => (
              <div key={row.storyId} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="gb-text-meta min-w-0 truncate text-[var(--gb-text)]">
                    {row.title}
                  </span>
                  <span className="gb-text-meta shrink-0 font-semibold text-[var(--gb-accent)] tabular-nums">
                    {row.completed ? t('শেষ ১০০%', 'Done 100%') : `${row.pct}%`}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--gb-surface-alt)]">
                  <div
                    className="h-full rounded-full bg-[var(--gb-accent)]"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Progress */}
      {progressPct !== null && (
        <div className="gb-card rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="gb-text-meta min-w-0 truncate font-semibold text-[var(--gb-text)]">
              {progressLabel}
            </span>
            <div className="flex shrink-0 items-center gap-3">
              <span className="gb-text-meta font-semibold text-[var(--gb-accent)] tabular-nums">
                {progressPct}%
              </span>
              {(isBatchDownloading || isCompressing) && (
                <button
                  type="button"
                  onClick={() => {
                    if (isCompressing) {
                      cancelCompressRef.current = true;
                    } else {
                      cancelBatchRef.current = true;
                    }
                  }}
                  className="gb-text-meta cursor-pointer font-bold text-[var(--gb-danger)]"
                >
                  থামান
                </button>
              )}
            </div>
          </div>
          <div className="relative mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--gb-surface-alt)]">
            <div
              style={{ width: `${progressPct}%` }}
              className="gb-progress-shimmer relative h-full rounded-full bg-[var(--gb-accent)] transition-all"
            />
          </div>
        </div>
      )}

      {/* One-line Error / Status */}
      {errorState && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-[var(--gb-danger)]/40 bg-[var(--gb-danger-soft)] px-3.5 py-2.5"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-[var(--gb-danger)]" />
          <span className="gb-text-meta min-w-0 flex-1 truncate font-medium text-[var(--gb-danger)]">
            {errorState.text}
          </span>
          {errorState.retry && (
            <button
              type="button"
              onClick={errorState.retry}
              className="gb-text-meta shrink-0 cursor-pointer rounded-lg bg-[var(--gb-accent)] px-2.5 py-1 font-bold text-[var(--gb-accent-fg)]"
            >
              আবার চেষ্টা
            </button>
          )}
          <button
            type="button"
            onClick={() => setErrorState(null)}
            aria-label="বন্ধ করুন"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--gb-danger)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {statusMessage && !errorState && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-4 py-2.5">
          <span className="gb-text-meta truncate text-[var(--gb-text-secondary)]">
            {statusMessage}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="gb-text-meta shrink-0 cursor-pointer font-bold text-[var(--gb-accent)]"
          >
            বন্ধ
          </button>
        </div>
      )}

      {/* Auto Backup (SAF Folder) Card */}
      <div className="gb-card space-y-3.5 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="gb-text-body font-bold text-[var(--gb-text)]">
              {t('অটো ব্যাকআপ (ফোল্ডার)', 'Auto Backup (Folder)')}
            </h2>
            <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)]">
              {t(
                'নতুন অডিও তৈরি ও অ্যাপ ব্যাকগ্রাউন্ডে গেলে স্বয়ংক্রিয়ভাবে সেভ হয় (API Key ছাড়া)',
                'Saves automatically when new audio is created or app goes to background (no API keys)'
              )}
            </p>
          </div>
          <button
            type="button"
            disabled={autoBackupBusy}
            onClick={() => void handleToggleAutoBackup()}
            className={`gb-text-meta gb-btn-press min-h-[40px] min-w-[78px] shrink-0 cursor-pointer rounded-xl border px-3 font-bold disabled:opacity-50 ${
              backupMeta.enabled
                ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
            }`}
          >
            {backupMeta.enabled ? t('চালু', 'On') : t('বন্ধ', 'Off')}
          </button>
        </div>

        <div className="space-y-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]/60 px-3.5 py-3">
          <p className="gb-text-meta text-[var(--gb-text)]">
            <span className="text-[var(--gb-text-muted)]">{t('শেষ ব্যাকআপ: ', 'Last backup: ')}</span>
            <span className="font-semibold tabular-nums">
              {isEn
                ? backupMeta.lastBackupAt
                  ? new Date(backupMeta.lastBackupAt).toLocaleString()
                  : 'Never'
                : formatBackupTimestampBn(backupMeta.lastBackupAt)}
            </span>
          </p>
          <p className="gb-text-meta break-words text-[var(--gb-text)]">
            <span className="text-[var(--gb-text-muted)]">{t('ফোল্ডার: ', 'Folder: ')}</span>
            <span className="font-semibold">
              {backupMeta.folderName ?? t('এখনো বাছাই করা হয়নি', 'Not selected yet')}
            </span>
          </p>
          <p className="gb-text-meta text-[var(--gb-text)]">
            <span className="text-[var(--gb-text-muted)]">{t('সেভ হওয়া ফাইল: ', 'Saved files: ')}</span>
            <span className="font-semibold tabular-nums">
              {backupMeta.lastSavedFileCount}{isEn ? '' : 'টি'}
            </span>
          </p>
        </div>

        {(autoBackupError || backupMeta.lastError) && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[var(--gb-danger)]/40 bg-[var(--gb-danger-soft)] px-3.5 py-2.5"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gb-danger)]" />
            <span className="gb-text-meta min-w-0 flex-1 break-words font-medium text-[var(--gb-danger)]">
              {autoBackupError || backupMeta.lastError}
            </span>
            {autoBackupError && (
              <button
                type="button"
                onClick={() => setAutoBackupError(null)}
                aria-label="বন্ধ করুন"
                className="shrink-0 cursor-pointer text-[var(--gb-danger)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {autoBackupNotice && !autoBackupError && (
          <p className="gb-text-meta font-medium text-[var(--gb-success)]">
            {autoBackupNotice}
          </p>
        )}

        <input
          ref={restoreFolderInputRef}
          type="file"
          multiple
          {...({
            webkitdirectory: '',
            directory: '',
          } as Record<string, string>)}
          onChange={(e) => void handleWebFolderRestoreInput(e)}
          className="hidden"
        />

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            disabled={autoBackupBusy || progressPct !== null}
            onClick={() => void handleRunAutoBackupNow()}
            className="gb-text-meta gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-3 font-bold text-[var(--gb-accent-fg)] disabled:opacity-50"
          >
            {autoBackupBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <HardDriveUpload className="h-4 w-4" />
            )}
            <span>{t('এখনই ব্যাকআপ', 'Back up now')}</span>
          </button>

          <button
            type="button"
            disabled={autoBackupBusy || progressPct !== null}
            onClick={() => void handleChangeAutoBackupFolder()}
            className="gb-text-meta gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)] disabled:opacity-50"
          >
            <FolderOpen className="h-4 w-4 text-[var(--gb-accent)]" />
            <span>
              {backupMeta.folderUri
                ? t('ফোল্ডার বদলান', 'Change folder')
                : t('ফোল্ডার বাছুন', 'Select folder')}
            </span>
          </button>

          <button
            type="button"
            disabled={autoBackupBusy || progressPct !== null}
            onClick={() => void handleRestoreFromFolder()}
            className="gb-text-meta gb-btn-press col-span-2 inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)] disabled:opacity-50 sm:col-span-1"
          >
            <RotateCcw className="h-4 w-4 text-[var(--gb-accent)]" />
            <span>{t('ফোল্ডার থেকে রিস্টোর', 'Restore folder')}</span>
          </button>
        </div>

        {!safAvailable && (
          <p className="gb-text-meta text-[var(--gb-text-muted)]">
            {t(
              'অটো ব্যাকআপ ফোল্ডার পিকার (SAF) শুধু Android অ্যাপে চলে। ওয়েবে নিচের ZIP ব্যাকআপ ব্যবহার করুন।',
              'Auto backup folder picker (SAF) runs on the Android app. On web, use ZIP backup below.'
            )}
          </p>
        )}
      </div>

      {/* Public Story Library (No Login Required — Android & Web) */}
      <PublicLibraryCard onRefreshData={onRefreshData} />

      {/* Google Drive Shared Audio Sync (Web only — hidden on Android APK) */}
      <GoogleDriveSyncCard
        totalLocalClips={totalClips}
        onRefreshData={onRefreshData}
      />

      {/* Grouped Collapsed-by-default Sections */}
      <div className="gb-card divide-y divide-[var(--gb-border)] overflow-hidden rounded-2xl">
        {/* 1. Offline Audio Download */}
        <AccordionSection
          title={t('অফলাইন ডাউনলোড', 'Offline Download')}
          summary={`${stories.length} ${t('গল্প', 'stories')}`}
          open={openSection === 'download'}
          onToggle={() => toggle('download')}
        >
          <div className="space-y-4">
            <select
              value={selectedDownloadStory?.id ?? ''}
              onChange={(e) => setSelectedDownloadStoryId(e.target.value)}
              aria-label={t('গল্প বাছুন', 'Select story')}
              className="gb-text-body min-h-[46px] w-full rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3.5 text-[var(--gb-text)]"
            >
              {stories.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.title} ({st.tracks.length})
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={progressPct !== null || !selectedDownloadStory}
                onClick={() => void handleBatchDownloadStoryAudio(false)}
                className="gb-text-meta gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--gb-accent)] px-3 font-bold text-[var(--gb-accent-fg)] disabled:opacity-45"
              >
                <Download className="h-4 w-4" />
                <span>{t('ডাউনলোড', 'Download')}</span>
              </button>
              <button
                type="button"
                disabled={progressPct !== null || !selectedDownloadStory}
                onClick={() => void handleBatchDownloadStoryAudio(true)}
                className="gb-text-meta gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)] disabled:opacity-45"
              >
                <RefreshCw className="h-4 w-4 text-[var(--gb-accent)]" />
                <span>{t('আবার তৈরি', 'Regenerate')}</span>
              </button>
            </div>

            {selectedDownloadStory && (
              <div className="space-y-2 border-t border-[var(--gb-border)] pt-3">
                {selectedDownloadStory.tracks.some(
                  (tr) => (byTrackId?.get(tr.id) ?? 0) > 0
                ) && (
                  <button
                    type="button"
                    disabled={progressPct !== null}
                    onClick={() => void handleExportAllCachedEpisodes()}
                    className="gb-text-meta gb-btn-press inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-accent)]/50 bg-[var(--gb-accent-soft)] px-3 font-bold text-[var(--gb-accent)] disabled:opacity-45"
                  >
                    <Save className="h-4 w-4" />
                    <span>এই গল্পের সব অফলাইন পর্ব সেভ করুন</span>
                  </button>
                )}
                <div className="max-h-56 divide-y divide-[var(--gb-border)] overflow-y-auto">
                  {selectedDownloadStory.tracks.map((tr) => {
                    const cachedCount = byTrackId?.get(tr.id) ?? 0;
                    return (
                      <div
                        key={tr.id}
                        className="flex min-h-[48px] items-center justify-between gap-2 py-2"
                      >
                        <span className="gb-text-meta min-w-0 flex-1 truncate text-[var(--gb-text)]">
                          {tr.title}
                        </span>
                        {cachedCount > 0 ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handleExportTrackWav(tr.id, tr.title)
                            }
                            className="gb-text-meta inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--gb-accent)]/40 bg-[var(--gb-accent-soft)] px-2.5 py-1.5 font-semibold text-[var(--gb-accent)]"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>পর্ব সেভ</span>
                          </button>
                        ) : (
                          <span className="gb-text-meta shrink-0 text-[var(--gb-text-muted)]">
                            —
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </AccordionSection>

        {/* 2. Stored Audio by Story */}
        <AccordionSection
          title={t('গল্প অনুযায়ী অডিও', 'Stored Audio by Story')}
          summary={formatBytesBn(totalBytes)}
          open={openSection === 'stored'}
          onToggle={() => toggle('stored')}
        >
          <div className="space-y-3">
            {(completedCachedRows.length > 0 || otherClipsCount > 0 || totalClips > 0) && (
              <div className="space-y-2 pb-1">
                <p className="gb-text-meta text-[var(--gb-text-muted)]">
                  {t(
                    'কোনো অডিও অটো ডিলিট হয় না — শুধু আপনি চাইলে নিচ থেকে মুছবেন।',
                    'Audio is never auto-deleted — remove items manually below whenever you like.'
                  )}
                </p>
                <div className="flex flex-wrap gap-2">
                  {completedCachedRows.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setConfirmCleanCompleted(true)}
                      className="gb-text-meta gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/50 bg-amber-500/10 px-3 font-semibold text-amber-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>
                        {t('শেষ হওয়া', 'Finished')} ({completedCachedRows.length} ·{' '}
                        {formatBytesBn(completedCachedBytes)})
                      </span>
                    </button>
                  )}
                  {otherClipsCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void handlePurgeOtherVoices()}
                      className="gb-text-meta gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-accent)]/50 bg-[var(--gb-accent-soft)] px-3 font-semibold text-[var(--gb-accent)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{t('অন্যান্য', 'Other')} ({formatBytesBn(otherBytes)})</span>
                    </button>
                  )}
                  {totalClips > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleClearAllCache()}
                      className="gb-text-meta gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-danger)]/40 bg-[var(--gb-danger-soft)] px-3 font-semibold text-[var(--gb-danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{t('সব মুছুন', 'Clear All')}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {byStory.length === 0 ? (
              <p className="gb-text-meta py-4 text-center text-[var(--gb-text-muted)]">
                {t('সংরক্ষিত অডিও নেই', 'No saved audio yet')}
              </p>
            ) : (
              <div className="divide-y divide-[var(--gb-border)]">
                {byStory.map((row) => (
                  <div
                    key={row.storyId}
                    className="flex min-h-[52px] items-center justify-between gap-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="gb-text-body truncate text-[var(--gb-text)]">
                        {storyTitleMap.get(row.storyId) ?? row.storyId}
                      </p>
                      <p className="gb-text-meta text-[var(--gb-text-muted)] tabular-nums">
                        {row.clipCount} · {formatBytesBn(row.totalBytes)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteStoryCache(row.storyId)}
                      aria-label={t('অডিও মুছুন', 'Delete audio')}
                      className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--gb-danger)] hover:bg-[var(--gb-danger-soft)]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </AccordionSection>

        {/* 3. Backup & Restore */}
        <AccordionSection
          title={t('ব্যাকআপ ও রিস্টোর', 'Backup & Restore')}
          summary="ZIP"
          open={openSection === 'backup'}
          onToggle={() => toggle('backup')}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-1">
              <button
                type="button"
                onClick={() => setExportScope('all')}
                className={`gb-text-meta gb-btn-press min-h-[38px] cursor-pointer rounded-lg px-2.5 font-bold ${
                  exportScope === 'all'
                    ? 'bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'text-[var(--gb-text-secondary)]'
                }`}
              >
                {t('সব গল্প', 'All stories')}
              </button>
              <button
                type="button"
                onClick={() => setExportScope('single')}
                className={`gb-text-meta gb-btn-press min-h-[38px] cursor-pointer rounded-lg px-2.5 font-bold ${
                  exportScope === 'single'
                    ? 'bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'text-[var(--gb-text-secondary)]'
                }`}
              >
                {t('শুধু এই গল্প', 'This story only')}
              </button>
            </div>

            {exportScope === 'single' && (
              <select
                value={selectedBackupStoryId || stories[0]?.id || ''}
                onChange={(e) => setSelectedBackupStoryId(e.target.value)}
                aria-label={t('ব্যাকআপের জন্য গল্প বাছুন', 'Select story to export')}
                className="gb-text-meta min-h-[44px] w-full rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 text-[var(--gb-text)]"
              >
                {stories.map((st) => {
                  const row = byStory.find((r) => r.storyId === st.id);
                  return (
                    <option key={st.id} value={st.id}>
                      {st.title}
                      {row ? ` (${formatBytesBn(row.totalBytes)})` : ''}
                    </option>
                  );
                })}
              </select>
            )}

            <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={includeAudioInBackup}
                onChange={(e) => setIncludeAudioInBackup(e.target.checked)}
                className="h-4 w-4 accent-[var(--gb-accent)]"
              />
              <span className="gb-text-meta text-[var(--gb-text-secondary)]">
                {t('অডিও ফাইলসহ', 'Include audio files')} (
                {exportScope === 'single'
                  ? formatBytesBn(
                      byStory.find(
                        (r) =>
                          r.storyId === (selectedBackupStoryId || stories[0]?.id)
                      )?.totalBytes ?? 0
                    )
                  : formatBytesBn(totalBytes)}
                )
              </span>
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={progressPct !== null}
                onClick={() => void handleExportZip()}
                className="gb-text-meta gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--gb-accent)] px-3 font-bold text-[var(--gb-accent-fg)] disabled:opacity-45"
              >
                <Download className="h-4 w-4" />
                <span>{t('এক্সপোর্ট', 'Export')}</span>
              </button>

              <label className="gb-text-meta gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)]">
                <Upload className="h-4 w-4 text-[var(--gb-accent)]" />
                <span>{t('ইমপোর্ট', 'Import')}</span>
                <input
                  type="file"
                  accept=".zip,application/zip"
                  onChange={(e) => void handlePickBackupFile(e)}
                  className="hidden"
                />
              </label>
            </div>

            {pendingImport && (
              <div className="space-y-3 rounded-xl border border-[var(--gb-accent)]/50 bg-[var(--gb-accent-soft)] p-3.5">
                <p className="gb-text-meta font-semibold text-[var(--gb-text)]">
                  {pendingImport.stories.length} গল্প ·{' '}
                  {pendingImport.audioRecords.length} অডিও
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleConfirmImport('skip')}
                    className="gb-text-meta cursor-pointer rounded-lg bg-[var(--gb-accent)] px-3 py-2 font-bold text-[var(--gb-accent-fg)]"
                  >
                    নতুনগুলো আনুন
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleConfirmImport('keep_copy')}
                    className="gb-text-meta cursor-pointer rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface)] px-3 py-2 font-semibold text-[var(--gb-text)]"
                  >
                    সব কপি রাখুন
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingImport(null)}
                    className="gb-text-meta cursor-pointer px-2 py-2 text-[var(--gb-text-muted)]"
                  >
                    বাতিল
                  </button>
                </div>
              </div>
            )}
          </div>
        </AccordionSection>
      </div>

      {/* Confirm Existing WAV Compression */}
      <BottomSheet
        open={Boolean(compressEstimate)}
        title={t('আগের অডিও ছোট করবেন?', 'Shrink existing audio?')}
        onClose={() => setCompressEstimate(null)}
      >
        {compressEstimate && (
          <div className="space-y-4">
            <p className="gb-text-body text-[var(--gb-text-secondary)]">
              {t(
                `${formatBengaliDigits(compressEstimate.wavClipCount)}টি WAV ক্লিপ মনো MP3 (${formatBengaliDigits(compressEstimate.bitrateKbps)} kbps)-তে রূপান্তর করলে জায়গা লাগবে:`,
                `Converting ${compressEstimate.wavClipCount} WAV clips to mono MP3 (${compressEstimate.bitrateKbps} kbps) will change size from:`
              )}
            </p>
            <div className="rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-4 py-3 text-center">
              <p className="gb-text-title font-bold text-[var(--gb-accent)] tabular-nums">
                {t(
                  `প্রায় ${formatMbBn(compressEstimate.totalWavBytes)} MB থেকে ${formatMbBn(compressEstimate.estimatedMp3Bytes)} MB`,
                  `~${formatMbBn(compressEstimate.totalWavBytes)} MB to ${formatMbBn(compressEstimate.estimatedMp3Bytes)} MB`
                )}
              </p>
            </div>
            <p className="gb-text-meta text-[var(--gb-text-muted)]">
              {t(
                'নতুন MP3 যাচাই ও সেভ হওয়ার পরেই পুরোনো WAV মুছবে। মাঝপথে থামালে বাকি ক্লিপগুলো অক্ষত থাকবে।',
                'Old WAV files are deleted only after MP3 encoding, decode check, and saving succeed. Stopping mid-way leaves remaining clips untouched.'
              )}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCompressEstimate(null)}
                className="gb-text-body min-h-[46px] cursor-pointer rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] font-semibold text-[var(--gb-text)]"
              >
                {t('বাতিল', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmCompressExisting()}
                className="gb-text-body min-h-[46px] cursor-pointer rounded-xl bg-[var(--gb-accent)] font-bold text-[var(--gb-accent-fg)]"
              >
                {t('ছোট করুন', 'Start')}
              </button>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Confirm Manual Delete of Completed Stories Cache */}
      <BottomSheet
        open={confirmCleanCompleted}
        title="শেষ হওয়া গল্পের অডিও মুছবেন?"
        onClose={() => setConfirmCleanCompleted(false)}
      >
        <div className="space-y-4">
          <p className="gb-text-body text-[var(--gb-text-secondary)]">
            শোনা শেষ হওয়া {completedCachedRows.length}টি গল্পের অফলাইন অডিও মুছে{' '}
            <strong className="text-[var(--gb-text)]">
              {formatBytesBn(completedCachedBytes)}
            </strong>{' '}
            জায়গা খালি হবে। গল্পের স্ক্রিপ্ট অক্ষত থাকবে।
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setConfirmCleanCompleted(false)}
              className="gb-text-body min-h-[46px] cursor-pointer rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] font-semibold text-[var(--gb-text)]"
            >
              বাতিল
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteCompletedStoriesCache()}
              className="gb-text-body min-h-[46px] cursor-pointer rounded-xl bg-[var(--gb-danger)] font-bold text-white"
            >
              মুছে ফেলুন
            </button>
          </div>
        </div>
      </BottomSheet>
    </section>
  );
}
