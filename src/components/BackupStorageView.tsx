import { Capacitor } from '@capacitor/core';
import {
  CheckCircle2,
  Download,
  HardDrive,
  Music,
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
  deleteStoryAudio,
  exportMergedTrackWavFile,
  formatBytesBn,
  requestPersistentBrowserStorage,
  type StoryStorageBreakdown,
} from '../services/audioStorage';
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
  byStory: StoryStorageBreakdown[];
  byTrackId?: Map<string, number>;
  expressive?: boolean;
  audioLanguage?: AudioLanguageCode;
  strings?: AppStrings;
  onRefreshData: () => Promise<void>;
}

export function BackupStorageView({
  stories,
  totalBytes,
  totalClips,
  byStory,
  byTrackId,
  expressive = true,
  audioLanguage = 'auto',
  strings,
  onRefreshData,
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

  const handleBatchDownloadStoryAudio = async () => {
    if (!selectedDownloadStory) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setIsBatchDownloading(true);
    cancelBatchRef.current = false;
    setProgressPct(1);
    setProgressLabel(`${selectedDownloadStory.title} এর অডিও ডাউনলোড শুরু হচ্ছে...`);

    try {
      const res = await downloadStoryAudioOfflineBatch({
        story: selectedDownloadStory,
        expressive,
        audioLanguage,
        shouldCancel: () => cancelBatchRef.current,
        onProgress: (pct, lbl) => {
          setProgressPct(pct);
          setProgressLabel(lbl);
        },
      });
      await onRefreshData();
      if (cancelBatchRef.current) {
        setStatusMessage(
          `ডাউনলোড থামানো হয়েছে: ${res.downloaded}টি নতুন ও ${res.skippedCached}টি পুরোনো অডিও ডিভাইসে সংরক্ষিত আছে।`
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
          : 'অডিও ডাউনলোড করা যায়নি (যতটুকু ডাউনলোড হয়েছে তা সংরক্ষিত আছে)।'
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
        err instanceof Error ? err.message : '.wav অডিও এক্সপোর্ট করা যায়নি।'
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
        err instanceof Error ? err.message : 'ব্যাকআপ ZIP তৈরি করা যায়নি।'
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
        err instanceof Error ? err.message : 'ব্যাকআপ ফাইলটি পড়া যায়নি।'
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
        `ইমপোর্ট সম্পন্ন: ${res.importedStories}টি নতুন গল্প ও ${res.importedAudio}টি .wav অডিও অংশ যুক্ত হয়েছে।`
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'ব্যাকআপ ইমপোর্ট ব্যর্থ হয়েছে।'
      );
    } finally {
      setProgressPct(null);
      setProgressLabel('');
    }
  };

  const handleDeleteStoryCache = async (storyId: string) => {
    await deleteStoryAudio(storyId);
    await onRefreshData();
    setStatusMessage('নির্বাচিত গল্পের সংরক্ষিত অডিও মুছে ফেলা হয়েছে।');
  };

  const handleClearAllCache = async () => {
    await clearAllAudioStorage();
    await onRefreshData();
    setStatusMessage('সব সংরক্ষিত অডিও ক্যাশ পরিষ্কার করা হয়েছে।');
  };

  return (
    <section className="space-y-8">
      <div className="border-b border-[#262320] pb-4">
        <h1 className="font-serif text-2xl font-bold text-[#F4F1EA]">
          {strings?.backupTitle ?? 'ফোন স্টোরেজ, ডাউনলোড ও ব্যাকআপ'}
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[#A8A29E]">
          {strings?.backupSubtitle ??
            'ফোনের স্টোরেজই আপনার অডিও সার্ভার — একবার শোনা বা ডাউনলোড করা প্রতিটি .wav/.mp3 অডিও স্থায়ীভাবে ফোনেই সংরক্ষিত থাকে (কোনো PC লাগে না)'}{' '}
          · ভাষা: {getAudioLanguageOption(audioLanguage).nativeLabel}
        </p>
      </div>

      {/* Phone Storage as Local Server Summary */}
      <div className="border border-[#262320] bg-[#161412] p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#D95D39]" />
            <div>
              <h2 className="font-serif text-base font-bold text-[#F4F1EA]">
                ফোন স্টোরেজ সার্ভার (অফলাইন)
              </h2>
              <p className="mt-0.5 text-[11px] text-[#A8A29E]">
                {isNativePhone
                  ? 'Android SQLite + প্রাইভেট ফাইল স্টোরেজ সক্রিয়'
                  : 'ফোন ব্রাউজার স্থায়ী IndexedDB স্টোরেজ সক্রিয়'}
              </p>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#74C69D]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{isPersistentStorage ? 'স্থায়ী' : 'লোকাল'}</span>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 border-t border-[#262320] pt-3 text-center">
          <div>
            <p className="text-base font-bold text-[#F4F1EA] tabular-nums">
              {stories.length}
            </p>
            <p className="text-[11px] text-[#A8A29E]">মোট গল্প</p>
          </div>
          <div>
            <p className="text-base font-bold text-[#F4F1EA] tabular-nums">
              {totalClips}
            </p>
            <p className="text-[11px] text-[#A8A29E]">সংরক্ষিত ক্লিপ</p>
          </div>
          <div>
            <p className="text-base font-bold text-[#D95D39] tabular-nums">
              {formatBytesBn(totalBytes)}
            </p>
            <p className="text-[11px] text-[#A8A29E]">ফোনে ব্যবহৃত</p>
          </div>
        </div>
      </div>

      {progressPct !== null && (
        <div className="border border-[#D95D39] bg-[#1D1614] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#F4F1EA]">
            <span>{progressLabel}</span>
            <div className="flex items-center gap-3">
              <span className="tabular-nums">{progressPct}%</span>
              {isBatchDownloading && (
                <button
                  type="button"
                  onClick={() => {
                    cancelBatchRef.current = true;
                  }}
                  className="cursor-pointer border border-[#D95D39] px-2.5 py-1 text-[11px] text-[#F4A28C]"
                >
                  থামান
                </button>
              )}
            </div>
          </div>
          <div className="mt-2 h-2 w-full bg-[#2E2A27]">
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full bg-[#D95D39] transition-all"
            />
          </div>
        </div>
      )}

      {statusMessage && (
        <div className="border border-[#2F2B28] bg-[#181614] px-4 py-3 text-xs text-[#F4F1EA]">
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div className="border border-[#D95D39] bg-[#211512] px-4 py-3 text-xs text-[#F4A28C]">
          {errorMessage}
        </div>
      )}

      {/* Offline Audio Batch Downloader & Per-Episode .wav Export */}
      <div className="border border-[#262320] bg-[#161412] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Music className="h-4 w-4 text-[#D95D39]" />
            <h2 className="font-serif text-lg font-bold text-[#F4F1EA]">
              অফলাইন অডিও (.wav) ডাউনলোড
            </h2>
          </div>

          <select
            value={selectedDownloadStory?.id ?? ''}
            onChange={(e) => setSelectedDownloadStoryId(e.target.value)}
            aria-label="অডিও ডাউনলোডের গল্প বাছুন"
            className="border border-[#2F2B28] bg-[#11100F] px-3 py-2 text-xs text-[#F4F1EA] focus:border-[#D95D39] focus:outline-none"
          >
            {stories.map((st) => (
              <option key={st.id} value={st.id}>
                {st.title} ({st.tracks.length} পর্ব)
              </option>
            ))}
          </select>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#A8A29E]">
          যেকোনো গল্পের সব পর্ব একবারে ডাউনলোড করে রাখলে ইন্টারনেট ছাড়াই শোনা যাবে এবং ZIP ব্যাকআপে সব অডিও যুক্ত হবে। ডাউনলোড হওয়া যেকোনো পর্ব সরাসরি .wav অডিও ফাইল হিসেবে ফোনে সেভও করতে পারবেন।
        </p>

        <button
          type="button"
          disabled={progressPct !== null || !selectedDownloadStory}
          onClick={handleBatchDownloadStoryAudio}
          className="mt-4 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 bg-[#D95D39] px-4 py-2.5 text-xs font-bold text-[#11100F] disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          <span>
            {selectedDownloadStory?.title ?? 'গল্প'} — সব পর্বের অডিও অফলাইনে ডাউনলোড করুন
          </span>
        </button>

        {selectedDownloadStory && (
          <div className="mt-4 max-h-60 divide-y divide-[#221F1D] overflow-y-auto border-t border-[#262320]">
            {selectedDownloadStory.tracks.map((tr) => {
              const cachedCount = byTrackId?.get(tr.id) ?? 0;
              return (
                <div
                  key={tr.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#F4F1EA]">
                      {tr.title}
                    </p>
                    <p className="text-[#78716C] tabular-nums">
                      {cachedCount > 0
                        ? `${cachedCount} অংশ .wav ডাউনলোড আছে`
                        : 'এখনো ডাউনলোড হয়নি'}
                    </p>
                  </div>

                  {cachedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleExportTrackWav(tr.id, tr.title)}
                      className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 border border-[#2F2B28] bg-[#1D1A17] px-3 py-1.5 font-semibold text-[#F4F1EA] hover:border-[#D95D39]"
                    >
                      <Download className="h-3.5 w-3.5 text-[#D95D39]" />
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
      <div className="grid gap-4">
        <div className="border border-[#262320] bg-[#161412] p-5">
          <h2 className="font-serif text-lg font-bold text-[#F4F1EA]">
            অডিও ব্যাকআপ এক্সপোর্ট (ZIP)
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#A8A29E]">
            সব গল্প ও ডাউনলোড করা .wav অডিও ফাইল একসাথে ZIP ফাইলে সংরক্ষণ করুন। (কোনো HTML ফাইল বা API Key ব্যাকআপে যুক্ত হবে না)।
          </p>

          <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#D6CFC4]">
            <input
              type="checkbox"
              checked={includeAudioInBackup}
              onChange={(e) => setIncludeAudioInBackup(e.target.checked)}
              className="h-4 w-4 accent-[#D95D39]"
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
            className="mt-5 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 bg-[#D95D39] px-4 py-2.5 text-xs font-bold text-[#11100F] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>অডিও ব্যাকআপ ZIP ডাউনলোড</span>
          </button>
        </div>

        <div className="border border-[#262320] bg-[#161412] p-5">
          <h2 className="font-serif text-lg font-bold text-[#F4F1EA]">
            অডিও ব্যাকআপ ইমপোর্ট / রিস্টোর
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#A8A29E]">
            আগে ডাউনলোড করা .zip ব্যাকআপ ফাইল নির্বাচন করে সব গল্প ও .wav অডিও পুনরুদ্ধার করুন।
          </p>

          <label className="mt-6 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 border border-[#2F2B28] bg-[#1E1B18] px-4 py-2.5 text-xs font-bold text-[#F4F1EA] hover:border-[#D95D39]">
            <Upload className="h-4 w-4 text-[#D95D39]" />
            <span>ব্যাকআপ .zip ফাইল বাছুন</span>
            <input
              type="file"
              accept=".zip,application/zip"
              onChange={handlePickBackupFile}
              className="hidden"
            />
          </label>

          {pendingImport && (
            <div className="mt-4 space-y-3 border border-[#D95D39] bg-[#1D1614] p-4 text-xs">
              <p className="font-semibold text-[#F4F1EA]">
                ব্যাকআপে পাওয়া গেছে: {pendingImport.stories.length}টি গল্প (নতুন:{' '}
                {pendingImport.newStories.length}, ডুপ্লিকেট:{' '}
                {pendingImport.duplicateStories.length}), অডিও:{' '}
                {pendingImport.audioRecords.length}টি (.wav)
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleConfirmImport('skip')}
                  className="cursor-pointer bg-[#D95D39] px-3 py-2 font-bold text-[#11100F]"
                >
                  ডুপ্লিকেট বাদে ইমপোর্ট
                </button>
                <button
                  type="button"
                  onClick={() => handleConfirmImport('keep_copy')}
                  className="cursor-pointer border border-[#2F2B28] bg-[#181614] px-3 py-2 font-semibold text-[#F4F1EA]"
                >
                  কপি হিসেবে সব রাখুন
                </button>
                <button
                  type="button"
                  onClick={() => setPendingImport(null)}
                  className="cursor-pointer px-2 py-2 text-[#A8A29E]"
                >
                  বাতিল
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Private Storage Management */}
      <div className="border border-[#262320] bg-[#161412] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#262320] pb-4">
          <div className="flex items-center gap-3">
            <HardDrive className="h-5 w-5 text-[#D95D39]" />
            <div>
              <h2 className="font-serif text-lg font-bold text-[#F4F1EA]">
                ডিভাইসে সংরক্ষিত অডিও স্টোরেজ
              </h2>
              <p className="text-xs text-[#A8A29E] tabular-nums">
                মোট {totalClips}টি .wav অংশ সংরক্ষিত · {formatBytesBn(totalBytes)}
              </p>
            </div>
          </div>

          {totalClips > 0 && (
            <button
              type="button"
              onClick={handleClearAllCache}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border border-[#45241D] bg-[#211512] px-3.5 py-2 text-xs font-semibold text-[#F4A28C] hover:border-[#D95D39]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>সব অডিও মুছুন</span>
            </button>
          )}
        </div>

        {byStory.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#78716C]">
            এখনো কোনো .wav অডিও ফাইল ডিভাইসে ডাউনলোড করা হয়নি।
          </p>
        ) : (
          <div className="divide-y divide-[#221F1D]">
            {byStory.map((row) => (
              <div
                key={row.storyId}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#F4F1EA]">
                    {storyTitleMap.get(row.storyId) ?? row.storyId}
                  </p>
                  <p className="text-[#A8A29E] tabular-nums">
                    {row.clipCount}টি অডিও অংশ · {formatBytesBn(row.totalBytes)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteStoryCache(row.storyId)}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 border border-[#2F2B28] px-3 py-1.5 font-semibold text-[#D6CFC4] hover:border-[#D95D39] hover:text-[#D95D39]"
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
