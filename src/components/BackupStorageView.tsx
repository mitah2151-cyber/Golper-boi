import { Capacitor } from '@capacitor/core';
import {
  CheckCircle2,
  Download,
  HardDrive,
  Music,
  RefreshCw,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AppStrings } from '../data/i18n';
import {
  type AudioLanguageCode,
  getAudioLanguageOption,
} from '../data/languages';
import type { AudioStory } from '../data/madamTypes';
import {
  clearAllAudioStorage,
  deleteNonGeminiCartesiaAudio,
  deleteStoryAudio,
  exportMergedTrackWavFile,
  formatBytesBn,
  requestPersistentBrowserStorage,
  type StoryStorageBreakdown,
} from '../services/audioStorage';
import { invalidateServerCacheForStoryTracks } from '../hooks/useAudioDramaPlayer';
import {
  applyBackupImport,
  downloadStoryAudioOfflineBatch,
  exportBackupZip,
  inspectBackupZipFile,
  type BackupInspection,
} from '../services/backupService';

interface BackupStorageViewProps {
  stories: AudioStory[];
  totalBytes: number;
  totalClips: number;
  otherClipsCount?: number;
  otherBytes?: number;
  byStory: StoryStorageBreakdown[];
  byTrackId?: Map<string, number>;
  expressive?: boolean;
  audioLanguage?: AudioLanguageCode;
  strings?: AppStrings;
  onRefreshData: () => Promise<void>;
  onResetActiveAudio?: (storyId?: string) => void;
}

export function BackupStorageView({
  stories,
  totalBytes,
  totalClips,
  otherClipsCount = 0,
  otherBytes = 0,
  byStory,
  byTrackId,
  expressive = true,
  audioLanguage = 'auto',
  strings,
  onRefreshData,
  onResetActiveAudio,
}: BackupStorageViewProps) {
  const [selectedDownloadStoryId, setSelectedDownloadStoryId] = useState<string>(
    stories[0]?.id ?? ''
  );
  const [includeAudioInBackup, setIncludeAudioInBackup] = useState(true);
  const [progressPct, setProgressPct] = useState<number | null>(null);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<BackupInspection | null>(null);
  const [isBatchDownloading, setIsBatchDownloading] = useState(false);
  const [isPersistentStorage, setIsPersistentStorage] = useState<boolean>(
    () => Capacitor.isNativePlatform()
  );
  const cancelBatchRef = useRef(false);

  const isNativePhone = Capacitor.isNativePlatform();

  useEffect(() => {
    if (isNativePhone) {
      setIsPersistentStorage(true);
      return;
    }
    let active = true;
    void requestPersistentBrowserStorage().then((granted) => {
      if (active) setIsPersistentStorage(granted);
    });
    return () => {
      active = false;
    };
  }, [isNativePhone]);

  const storyTitleMap = new Map(stories.map((s) => [s.id, s.title]));
  const selectedDownloadStory =
    stories.find((s) => s.id === selectedDownloadStoryId) ?? stories[0];

  const handleBatchDownloadStoryAudio = async (forceRegenerate = false) => {
    if (!selectedDownloadStory) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setIsBatchDownloading(true);
    cancelBatchRef.current = false;
    setProgressPct(1);
    setProgressLabel(
      forceRegenerate
        ? `${selectedDownloadStory.title} এর ভয়েস নতুন করে তৈরি হচ্ছে...`
        : `${selectedDownloadStory.title} এর অডিও ডাউনলোড শুরু হচ্ছে...`
    );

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
      if (cancelBatchRef.current) {
        setStatusMessage(
          `ডাউনলোড থামানো হয়েছে: ${res.downloaded}টি নতুন ও ${res.skippedCached}টি পুরোনো অডিও ডিভাইসে সংরক্ষিত আছে।`
        );
      } else {
        setStatusMessage(
          `${selectedDownloadStory.title}: মোট ${res.totalScenes}টি অডিও অংশই (.wav) এখন ডিভাইসে ডাউনলোড ও অফলাইনে সংরক্ষিত (নতুন: ${res.downloaded}টি)।`
        );
      }
    } catch (err) {
      await onRefreshData();
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'অডিও ডাউনলোড করা যায়নি (যতটুকু ডাউনলোড হয়েছে তা সংরক্ষিত আছে)।'
      );
    } finally {
      setIsBatchDownloading(false);
      setProgressPct(null);
      setProgressLabel('');
    }
  };

  const handleExportTrackWav = async (trackId: string, trackTitle: string) => {
    if (!selectedDownloadStory) return;
    setErrorMessage(null);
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
      setStatusMessage(`${trackTitle}: ${msg}`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : '.wav অডিও এক্সপোর্ট করা যায়নি।'
      );
    }
  };

  const handleExportZip = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setProgressPct(1);
    setProgressLabel('অডিও ব্যাকআপ শুরু হচ্ছে...');
    try {
      const res = await exportBackupZip({
        includeAudio: includeAudioInBackup,
        onProgress: (pct, lbl) => {
          setProgressPct(pct);
          setProgressLabel(lbl);
        },
      });
      setStatusMessage(
        `${res.filename} (${res.audioCount}টি .wav অডিও অংশ): ${res.sharedOrSaved}`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'ব্যাকআপ ZIP তৈরি করা যায়নি।'
      );
    } finally {
      setProgressPct(null);
      setProgressLabel('');
    }
  };

  const handlePickBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setStatusMessage(null);
    setProgressPct(10);
    setProgressLabel('ব্যাকআপ ফাইল পরীক্ষা করা হচ্ছে...');
    try {
      const inspection = await inspectBackupZipFile(file, (pct, lbl) => {
        setProgressPct(pct);
        setProgressLabel(lbl);
      });
      setPendingImport(inspection);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'ব্যাকআপ ফাইলটি পড়া যায়নি।'
      );
    } finally {
      setProgressPct(null);
      setProgressLabel('');
    }
  };

  const handleConfirmImport = async (strategy: 'skip' | 'keep_copy') => {
    if (!pendingImport) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setProgressPct(45);
    setProgressLabel('গল্প ও অডিও ইমপোর্ট হচ্ছে...');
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
      setStatusMessage(
        `ইমপোর্ট সম্পন্ন: ${res.importedStories}টি নতুন গল্প ও ${res.importedAudio}টি .wav অডিও অংশ যুক্ত হয়েছে।`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'ব্যাকআপ ইমপোর্ট ব্যর্থ হয়েছে।'
      );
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
    setStatusMessage('নির্বাচিত গল্পের সংরক্ষিত অডিও (সার্ভার ক্যাশসহ) মুছে ফেলা হয়েছে।');
  };

  const handleClearAllCache = async () => {
    onResetActiveAudio?.();
    await clearAllAudioStorage();
    await onRefreshData();
    setStatusMessage('সব সংরক্ষিত অডিও ক্যাশ (সার্ভারসহ) পরিষ্কার করা হয়েছে।');
  };

  const handlePurgeOtherVoices = async () => {
    setErrorMessage(null);
    const localRes = await deleteNonGeminiCartesiaAudio();
    let serverDeleted = 0;
    try {
      const resp = await fetch('/api/audio-cache/purge-other', {
        method: 'POST',
      });
      if (resp.ok) {
        const data = (await resp.json()) as { deletedCount?: number };
        serverDeleted = Number(data?.deletedCount ?? 0);
      }
    } catch {
      // Ignore if offline / standalone APK
    }
    await onRefreshData();
    if (localRes.deletedCount > 0 || serverDeleted > 0) {
      setStatusMessage(
        `Gemini + Cartesia ছাড়া তৈরি ভয়েস মুছে ফেলা হয়েছে (ফোন: ${localRes.deletedCount}টি, ${formatBytesBn(localRes.freedBytes)}${serverDeleted > 0 ? `, সার্ভার: ${serverDeleted}টি` : ''})।`
      );
    } else {
      setStatusMessage(
        'এখন স্টোরেজে শুধু Gemini ও Cartesia ভয়েসই আছে—মুছে ফেলার মতো অন্য কোনো ভয়েস নেই।'
      );
    }
  };

  return (
    <section className="space-y-6">
      <div className="border-b border-[var(--gb-border)] pb-5">
        <h1 className="font-serif text-2xl font-bold text-[var(--gb-text)] sm:text-3xl">
          {strings?.backupTitle ?? 'ফোন স্টোরেজ, ডাউনলোড ও ব্যাকআপ'}
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-[var(--gb-text-muted)]">
          শুধু Gemini ও Cartesia ভয়েস ফোনে অফলাইনে সংরক্ষিত হয় — অন্য সব ইঞ্জিনের অডিও শুধু অনলাইনেই চলে, কখনো স্টোর হয় না · ভাষা: {getAudioLanguageOption(audioLanguage).nativeLabel}
        </p>
      </div>

      {/* Phone Storage Summary */}
      <div className="gb-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[var(--gb-accent)]" />
            <div>
              <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
                ফোন স্টোরেজ সার্ভার (অফলাইন)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--gb-text-muted)]">
                {isNativePhone
                  ? 'Android SQLite + প্রাইভেট ফাইল স্টোরেজ সক্রিয়'
                  : 'ফোন ব্রাউজার স্থায়ী IndexedDB স্টোরেজ সক্রিয়'}
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--gb-success-soft)] px-2.5 py-1 text-xs font-bold text-[var(--gb-success)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{isPersistentStorage ? 'স্থায়ী' : 'লোকাল'}</span>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 border-t border-[var(--gb-border)] pt-4 text-center">
          <div>
            <p className="text-xl font-bold text-[var(--gb-text)] tabular-nums">
              {stories.length}
            </p>
            <p className="text-xs text-[var(--gb-text-muted)]">মোট গল্প</p>
          </div>
          <div>
            <p className="text-xl font-bold text-[var(--gb-text)] tabular-nums">
              {totalClips}
            </p>
            <p className="text-xs text-[var(--gb-text-muted)]">সংরক্ষিত ক্লিপ</p>
          </div>
          <div>
            <p className="text-xl font-bold text-[var(--gb-accent)] tabular-nums">
              {formatBytesBn(totalBytes)}
            </p>
            <p className="text-xs text-[var(--gb-text-muted)]">ফোনে ব্যবহৃত</p>
          </div>
        </div>
      </div>

      {progressPct !== null && (
        <div className="gb-card rounded-2xl border-[var(--gb-accent)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[var(--gb-text)]">
            <span>{progressLabel}</span>
            <div className="flex items-center gap-3">
              <span className="tabular-nums">{progressPct}%</span>
              {isBatchDownloading && (
                <button
                  type="button"
                  onClick={() => {
                    cancelBatchRef.current = true;
                  }}
                  className="gb-btn-press cursor-pointer rounded-lg border border-[var(--gb-danger)] bg-[var(--gb-danger-soft)] px-2.5 py-1 text-xs text-[var(--gb-danger)]"
                >
                  থামান
                </button>
              )}
            </div>
          </div>
          <div className="relative mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--gb-surface-alt)]">
            <div
              style={{ width: `${progressPct}%` }}
              className="gb-progress-shimmer relative h-full rounded-full bg-[var(--gb-accent)] transition-all"
            />
          </div>
        </div>
      )}

      {statusMessage && (
        <div className="rounded-2xl border border-[var(--gb-success)]/40 bg-[var(--gb-success-soft)] px-4 py-3 text-xs font-medium text-[var(--gb-text)]">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="rounded-2xl border border-[var(--gb-danger)] bg-[var(--gb-danger-soft)] px-4 py-3 text-xs font-medium text-[var(--gb-danger)]">
          {errorMessage}
        </div>
      )}

      {/* Offline Audio Batch Downloader */}
      <div className="gb-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Music className="h-5 w-5 text-[var(--gb-accent)]" />
            <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
              অফলাইন অডিও (.wav) ডাউনলোড
            </h2>
          </div>

          <select
            value={selectedDownloadStory?.id ?? ''}
            onChange={(e) => setSelectedDownloadStoryId(e.target.value)}
            aria-label="অডিও ডাউনলোডের গল্প বাছুন"
            className="min-h-[40px] rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-2 text-xs font-semibold text-[var(--gb-text)] focus:border-[var(--gb-accent)] focus:outline-none"
          >
            {stories.map((st) => (
              <option key={st.id} value={st.id}>
                {st.title} ({st.tracks.length} পর্ব)
              </option>
            ))}
          </select>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[var(--gb-text-muted)]">
          যেকোনো গল্পের সব পর্ব একবারে ডাউনলোড করে রাখলে ইন্টারনেট ছাড়াই শোনা যাবে এবং ZIP ব্যাকআপে সব অডিও যুক্ত হবে। ডাউনলোড শুধু Cartesia ও Gemini ইঞ্জিন দিয়েই হয়।
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={progressPct !== null || !selectedDownloadStory}
            onClick={() => void handleBatchDownloadStoryAudio(false)}
            className="gb-btn-press inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--gb-accent)] px-4 py-2.5 text-xs font-bold text-[var(--gb-accent-fg)] hover:bg-[var(--gb-accent-hover)] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>
              {selectedDownloadStory?.title ?? 'গল্প'} — সব পর্বের ভয়েস তৈরি / ডাউনলোড
            </span>
          </button>

          <button
            type="button"
            disabled={progressPct !== null || !selectedDownloadStory}
            onClick={() => void handleBatchDownloadStoryAudio(true)}
            className="gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-4 py-2.5 text-xs font-bold text-[var(--gb-text)] hover:border-[var(--gb-accent)] disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4 text-[var(--gb-accent)]" />
            <span>নতুন করে তৈরি</span>
          </button>
        </div>

        {selectedDownloadStory && (
          <div className="mt-4 max-h-60 divide-y divide-[var(--gb-border)] overflow-y-auto border-t border-[var(--gb-border)]">
            {selectedDownloadStory.tracks.map((tr) => {
              const cachedCount = byTrackId?.get(tr.id) ?? 0;
              return (
                <div
                  key={tr.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-[var(--gb-text)]">
                      {tr.title}
                    </p>
                    <p className="text-[var(--gb-text-muted)] tabular-nums">
                      {cachedCount > 0
                        ? `${cachedCount} অংশ .wav ডাউনলোড আছে`
                        : 'এখনো ডাউনলোড হয়নি'}
                    </p>
                  </div>

                  {cachedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleExportTrackWav(tr.id, tr.title)}
                      className="gb-btn-press inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-1.5 font-semibold text-[var(--gb-text)] hover:border-[var(--gb-accent)]"
                    >
                      <Download className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                      <span>.wav সেভ</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ZIP Audio Backup & Restore */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="gb-card rounded-2xl p-5 sm:p-6">
          <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
            অডিও ব্যাকআপ এক্সপোর্ট (ZIP)
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--gb-text-muted)]">
            সব গল্প ও ডাউনলোড করা .wav অডিও ফাইল একসাথে ZIP ফাইলে সংরক্ষণ করুন। (কোনো HTML ফাইল বা API Key ব্যাকআপে যুক্ত হবে না)।
          </p>

          <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[var(--gb-text-secondary)]">
            <input
              type="checkbox"
              checked={includeAudioInBackup}
              onChange={(e) => setIncludeAudioInBackup(e.target.checked)}
              className="h-4 w-4 accent-[var(--gb-accent)]"
            />
            <span>
              ডাউনলোড করা .wav অডিও ফাইলসহ ব্যাকআপ নিন ({totalClips} অংশ ·{' '}
              {formatBytesBn(totalBytes)})
            </span>
          </label>

          <button
            type="button"
            disabled={progressPct !== null}
            onClick={handleExportZip}
            className="gb-btn-press mt-5 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--gb-accent)] px-4 py-2.5 text-xs font-bold text-[var(--gb-accent-fg)] hover:bg-[var(--gb-accent-hover)] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>অডিও ব্যাকআপ ZIP ডাউনলোড</span>
          </button>
        </div>

        <div className="gb-card rounded-2xl p-5 sm:p-6">
          <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
            অডিও ব্যাকআপ ইমপোর্ট / রিস্টোর
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--gb-text-muted)]">
            আগে ডাউনলোড করা .zip ব্যাকআপ ফাইল নির্বাচন করে সব গল্প ও .wav অডিও পুনরুদ্ধার করুন।
          </p>

          <label className="gb-btn-press mt-6 inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-4 py-2.5 text-xs font-bold text-[var(--gb-text)] hover:border-[var(--gb-accent)]">
            <Upload className="h-4 w-4 text-[var(--gb-accent)]" />
            <span>ব্যাকআপ .zip ফাইল বাছুন</span>
            <input
              type="file"
              accept=".zip,application/zip"
              onChange={handlePickBackupFile}
              className="hidden"
            />
          </label>

          {pendingImport && (
            <div className="mt-4 space-y-3 rounded-2xl border border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] p-4 text-xs">
              <p className="font-semibold text-[var(--gb-text)]">
                ব্যাকআপে পাওয়া গেছে: {pendingImport.stories.length}টি গল্প (নতুন:{' '}
                {pendingImport.newStories.length}, ডুপ্লিকেট:{' '}
                {pendingImport.duplicateStories.length}), অডিও:{' '}
                {pendingImport.audioRecords.length}টি (.wav)
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleConfirmImport('skip')}
                  className="gb-btn-press cursor-pointer rounded-xl bg-[var(--gb-accent)] px-3 py-2 font-bold text-[var(--gb-accent-fg)]"
                >
                  ডুপ্লিকেট বাদে ইমপোর্ট
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmImport('keep_copy')}
                  className="gb-btn-press cursor-pointer rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-3 py-2 font-semibold text-[var(--gb-text)]"
                >
                  কপি হিসেবে সব রাখুন
                </button>
                <button
                  type="button"
                  onClick={() => setPendingImport(null)}
                  className="cursor-pointer px-2 py-2 font-semibold text-[var(--gb-text-muted)]"
                >
                  বাতিল
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Private Storage Management */}
      <div className="gb-card rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--gb-border)] pb-4">
          <div className="flex items-center gap-3">
            <HardDrive className="h-5 w-5 text-[var(--gb-accent)]" />
            <div>
              <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
                ডিভাইসে সংরক্ষিত অডিও স্টোরেজ
              </h2>
              <p className="text-xs text-[var(--gb-text-muted)] tabular-nums">
                মোট {totalClips}টি .wav অংশ সংরক্ষিত · {formatBytesBn(totalBytes)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {otherClipsCount > 0 && (
              <button
                type="button"
                onClick={() => void handlePurgeOtherVoices()}
                className="gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] px-3.5 py-2 text-xs font-bold text-[var(--gb-accent)] hover:opacity-90"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>
                  অন্যান্য ভয়েস মুছুন ({otherClipsCount}টি ·{' '}
                  {formatBytesBn(otherBytes)})
                </span>
              </button>
            )}

            {totalClips > 0 && (
              <button
                type="button"
                onClick={handleClearAllCache}
                className="gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-danger)]/40 bg-[var(--gb-danger-soft)] px-3.5 py-2 text-xs font-bold text-[var(--gb-danger)] hover:border-[var(--gb-danger)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>সব অডিও মুছুন</span>
              </button>
            )}
          </div>
        </div>

        {byStory.length === 0 ? (
          <p className="py-6 text-center text-xs text-[var(--gb-text-muted)]">
            এখনো কোনো .wav অডিও ফাইল ডিভাইসে ডাউনলোড করা হয়নি।
          </p>
        ) : (
          <div className="divide-y divide-[var(--gb-border)]">
            {byStory.map((row) => (
              <div
                key={row.storyId}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
              >
                <div>
                  <p className="font-bold text-[var(--gb-text)]">
                    {storyTitleMap.get(row.storyId) ?? row.storyId}
                  </p>
                  <p className="text-[var(--gb-text-muted)] tabular-nums">
                    {row.clipCount}টি অডিও অংশ · {formatBytesBn(row.totalBytes)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteStoryCache(row.storyId)}
                  className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 py-1.5 font-semibold text-[var(--gb-text-secondary)] hover:border-[var(--gb-danger)] hover:text-[var(--gb-danger)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>অডিও মুছুন</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
