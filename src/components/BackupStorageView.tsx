import {
  AlertCircle,
  ChevronDown,
  Download,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import type { AppStrings } from '../data/i18n';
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
  expressive = true,
  audioLanguage = 'auto',
  onRefreshData,
  onResetActiveAudio,
}: BackupStorageViewProps) {
  const [openSection, setOpenSection] = useState<StorageSection | null>(null);
  const [selectedDownloadStoryId, setSelectedDownloadStoryId] = useState<string>(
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
  const cancelBatchRef = useRef(false);

  useEffect(() => {
    void requestPersistentBrowserStorage().catch(() => undefined);
  }, []);

  const toggle = (key: StorageSection) => {
    setOpenSection((prev) => (prev === key ? null : key));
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
      await exportMergedTrackWavFile({
        storyId: selectedDownloadStory.id,
        trackId,
        filename: `${safeName}.wav`,
        shareTitle: `${selectedDownloadStory.title} — ${trackTitle}`,
      });
      setStatusMessage('WAV সেভ হয়েছে');
    } catch {
      setErrorState({
        text: 'WAV সেভ হয়নি',
        retry: () => void handleExportTrackWav(trackId, trackTitle),
      });
    }
  };

  const handleExportZip = async () => {
    setErrorState(null);
    setStatusMessage(null);
    setProgressPct(1);
    setProgressLabel('ব্যাকআপ তৈরি হচ্ছে…');
    try {
      await exportBackupZip({
        includeAudio: includeAudioInBackup,
        onProgress: (pct, lbl) => {
          setProgressPct(pct);
          setProgressLabel(lbl);
        },
      });
      setStatusMessage('ব্যাকআপ তৈরি হয়েছে');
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

  const handlePurgeOtherVoices = async () => {
    setErrorState(null);
    const localRes = await deleteNonGeminiCartesiaAudio();
    try {
      await fetch('/api/audio-cache/purge-other', { method: 'POST' });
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

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <h1 className="gb-text-title font-serif font-bold text-[var(--gb-text)]">
        স্টোরেজ
      </h1>

      {/* Minimal Numeric Summary */}
      <div className="gb-card grid grid-cols-3 divide-x divide-[var(--gb-border)] rounded-2xl py-4 text-center">
        <div>
          <p className="gb-text-title font-bold text-[var(--gb-text)] tabular-nums">
            {stories.length}
          </p>
          <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)]">গল্প</p>
        </div>
        <div>
          <p className="gb-text-title font-bold text-[var(--gb-text)] tabular-nums">
            {totalClips}
          </p>
          <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)]">ক্লিপ</p>
        </div>
        <div>
          <p className="gb-text-title font-bold text-[var(--gb-accent)] tabular-nums">
            {formatBytesBn(totalBytes)}
          </p>
          <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)]">
            ব্যবহৃত
          </p>
        </div>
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
              {isBatchDownloading && (
                <button
                  type="button"
                  onClick={() => {
                    cancelBatchRef.current = true;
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

      {/* Grouped Collapsed-by-default Sections */}
      <div className="gb-card divide-y divide-[var(--gb-border)] overflow-hidden rounded-2xl">
        {/* 1. Offline Audio Download */}
        <AccordionSection
          title="অফলাইন ডাউনলোড"
          summary={`${stories.length} গল্প`}
          open={openSection === 'download'}
          onToggle={() => toggle('download')}
        >
          <div className="space-y-4">
            <select
              value={selectedDownloadStory?.id ?? ''}
              onChange={(e) => setSelectedDownloadStoryId(e.target.value)}
              aria-label="গল্প বাছুন"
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
                <span>ডাউনলোড</span>
              </button>
              <button
                type="button"
                disabled={progressPct !== null || !selectedDownloadStory}
                onClick={() => void handleBatchDownloadStoryAudio(true)}
                className="gb-text-meta gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)] disabled:opacity-45"
              >
                <RefreshCw className="h-4 w-4 text-[var(--gb-accent)]" />
                <span>আবার তৈরি</span>
              </button>
            </div>

            {selectedDownloadStory && (
              <div className="max-h-56 divide-y divide-[var(--gb-border)] overflow-y-auto border-t border-[var(--gb-border)]">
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
                          className="gb-text-meta shrink-0 cursor-pointer font-semibold text-[var(--gb-accent)]"
                        >
                          WAV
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
            )}
          </div>
        </AccordionSection>

        {/* 2. Stored Audio by Story */}
        <AccordionSection
          title="গল্প অনুযায়ী অডিও"
          summary={formatBytesBn(totalBytes)}
          open={openSection === 'stored'}
          onToggle={() => toggle('stored')}
        >
          <div className="space-y-3">
            {(otherClipsCount > 0 || totalClips > 0) && (
              <div className="flex flex-wrap gap-2 pb-1">
                {otherClipsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => void handlePurgeOtherVoices()}
                    className="gb-text-meta gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-accent)]/50 bg-[var(--gb-accent-soft)] px-3 font-semibold text-[var(--gb-accent)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>অন্যান্য ({formatBytesBn(otherBytes)})</span>
                  </button>
                )}
                {totalClips > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleClearAllCache()}
                    className="gb-text-meta gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-danger)]/40 bg-[var(--gb-danger-soft)] px-3 font-semibold text-[var(--gb-danger)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>সব মুছুন</span>
                  </button>
                )}
              </div>
            )}

            {byStory.length === 0 ? (
              <p className="gb-text-meta py-4 text-center text-[var(--gb-text-muted)]">
                সংরক্ষিত অডিও নেই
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
                      aria-label="অডিও মুছুন"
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
          title="ব্যাকআপ ও রিস্টোর"
          summary="ZIP"
          open={openSection === 'backup'}
          onToggle={() => toggle('backup')}
        >
          <div className="space-y-4">
            <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={includeAudioInBackup}
                onChange={(e) => setIncludeAudioInBackup(e.target.checked)}
                className="h-4 w-4 accent-[var(--gb-accent)]"
              />
              <span className="gb-text-meta text-[var(--gb-text-secondary)]">
                অডিও ফাইলসহ ({formatBytesBn(totalBytes)})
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
                <span>এক্সপোর্ট</span>
              </button>

              <label className="gb-text-meta gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)]">
                <Upload className="h-4 w-4 text-[var(--gb-accent)]" />
                <span>ইমপোর্ট</span>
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
    </section>
  );
}
