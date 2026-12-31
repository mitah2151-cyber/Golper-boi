import {
  AlertCircle,
  Check,
  Download,
  FolderDown,
  Link2,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useUiText } from '../data/i18n';
import { formatBengaliDigits } from '../services/creditSaver';
import {
  downloadAndImportLibraryZip,
  type DownloadedLibraryRecord,
  formatBytesMb,
  formatModifiedDate,
  getLibraryFileStatus,
  listPublicLibraryFiles,
  loadDownloadedLibraryMap,
  loadLibraryFolderUrl,
  parseDriveFileId,
  PublicLibraryError,
  type PublicLibraryFile,
  subscribeLibraryFolderUrl,
} from '../services/publicLibraryService';
import { BottomSheet } from './BottomSheet';

interface PublicLibraryCardProps {
  onRefreshData: () => Promise<void>;
}

export function PublicLibraryCard({ onRefreshData }: PublicLibraryCardProps) {
  const { isEn, t } = useUiText();
  const [folderUrl, setFolderUrl] = useState<string | null>(null);
  const [files, setFiles] = useState<PublicLibraryFile[]>([]);
  const [downloadedMap, setDownloadedMap] = useState<
    Record<string, DownloadedLibraryRecord>
  >({});
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [showDirectInput, setShowDirectInput] = useState(false);

  const [directLink, setDirectLink] = useState('');
  const [busyFileId, setBusyFileId] = useState<string | null>(null);
  const [busyBatch, setBusyBatch] = useState(false);
  const [progressPct, setProgressPct] = useState<number | null>(null);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmBatchOpen, setConfirmBatchOpen] = useState(false);
  const cancelBatchRef = useRef(false);

  const refreshList = useCallback(async (targetUrl: string) => {
    setLoadingList(true);
    setListError(null);
    setNoticeText(null);
    try {
      const [dlMap, res] = await Promise.all([
        loadDownloadedLibraryMap(),
        listPublicLibraryFiles(targetUrl),
      ]);
      setDownloadedMap(dlMap);
      setFiles(res.files);
      if (res.files.length === 0) {
        setShowDirectInput(true);
      }
    } catch (err) {
      setFiles([]);
      setShowDirectInput(true);
      if (err instanceof PublicLibraryError) {
        setListError(err.message);
      } else {
        setListError(
          'তালিকা আনা যায়নি; ফোল্ডার পাবলিক আছে কিনা দেখুন, অথবা একটা ফাইলের লিংক দিন'
        );
      }
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void loadLibraryFolderUrl().then((url) => {
      if (!active) return;
      setFolderUrl(url);
      void refreshList(url);
    });
    const unsub = subscribeLibraryFolderUrl((nextUrl) => {
      if (!active) return;
      setFolderUrl(nextUrl);
      void refreshList(nextUrl);
    });
    return () => {
      active = false;
      unsub();
    };
  }, [refreshList]);

  const filesWithStatus = useMemo(() => {
    return files.map((file) => ({
      file,
      status: getLibraryFileStatus(file, downloadedMap),
    }));
  }, [downloadedMap, files]);

  const pendingBatchItems = useMemo(() => {
    return filesWithStatus.filter(
      (item) => item.status === 'new' || item.status === 'update'
    );
  }, [filesWithStatus]);

  const batchTotalBytes = useMemo(() => {
    let sum = 0;
    let unknownCount = 0;
    for (const item of pendingBatchItems) {
      if (item.file.size && item.file.size > 0) {
        sum += item.file.size;
      } else {
        unknownCount++;
      }
    }
    return { sum, unknownCount };
  }, [pendingBatchItems]);

  const batchSizeText = useMemo(() => {
    if (batchTotalBytes.sum > 0 && batchTotalBytes.unknownCount === 0) {
      return formatBytesMb(batchTotalBytes.sum, isEn);
    }
    if (batchTotalBytes.sum > 0) {
      return `${formatBytesMb(batchTotalBytes.sum, isEn)}+`;
    }
    return isEn ? 'unknown size' : 'অজানা সাইজ';
  }, [batchTotalBytes, isEn]);

  const fmtCount = (n: number) => (isEn ? String(n) : formatBengaliDigits(n));

  const isBusy = busyFileId !== null || busyBatch;

  const handleDownloadSingle = async (file: PublicLibraryFile) => {
    if (isBusy) return;
    setActionError(null);
    setNoticeText(null);
    setBusyFileId(file.id);
    setProgressPct(2);
    setProgressText(`ডাউনলোড শুরু হচ্ছে: ${file.name}`);
    try {
      const res = await downloadAndImportLibraryZip(file, (pct, label) => {
        setProgressPct(pct);
        setProgressText(label);
      });
      setDownloadedMap(res.downloadedMap);
      await onRefreshData();
      setNoticeText(
        res.importedStories > 0
          ? `"${file.name}" সম্পন্ন: ${fmtCount(res.importedStories)}টি নতুন গল্প ও ${fmtCount(res.importedAudio)}টি অডিও যুক্ত হয়েছে।`
          : res.importedAudio > 0
            ? `"${file.name}" সম্পন্ন: ${fmtCount(res.importedAudio)}টি নতুন অডিও যুক্ত হয়েছে।`
            : `"${file.name}" আগে থেকেই আপনার লাইব্রেরিতে আছে (কিছু ওভাররাইট করা হয়নি)।`
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'ফাইলটি ডাউনলোড বা ইমপোর্ট করা যায়নি।'
      );
    } finally {
      setBusyFileId(null);
      setProgressPct(null);
      setProgressText(null);
    }
  };

  const handleDownloadAllPending = async () => {
    setConfirmBatchOpen(false);
    if (isBusy || pendingBatchItems.length === 0) return;

    setActionError(null);
    setNoticeText(null);
    setBusyBatch(true);
    cancelBatchRef.current = false;

    let completedFiles = 0;
    let totalNewStories = 0;
    let totalNewAudio = 0;

    try {
      for (let i = 0; i < pendingBatchItems.length; i++) {
        if (cancelBatchRef.current) break;
        const { file } = pendingBatchItems[i];
        setBusyFileId(file.id);
        setProgressPct(2);
        setProgressText(
          `(${fmtCount(i + 1)}/${fmtCount(pendingBatchItems.length)}) ${file.name}`
        );

        const res = await downloadAndImportLibraryZip(file, (pct, label) => {
          setProgressPct(pct);
          setProgressText(
            `(${fmtCount(i + 1)}/${fmtCount(pendingBatchItems.length)}) ${label}`
          );
        });
        setDownloadedMap(res.downloadedMap);
        totalNewStories += res.importedStories;
        totalNewAudio += res.importedAudio;
        completedFiles++;
      }
      await onRefreshData();
      if (cancelBatchRef.current) {
        setNoticeText(
          `ডাউনলোড থামানো হয়েছে (${fmtCount(completedFiles)}/${fmtCount(pendingBatchItems.length)}টি ফাইল সম্পন্ন)।`
        );
      } else {
        setNoticeText(
          `সব নতুন ডাউনলোড সম্পন্ন: ${fmtCount(completedFiles)}টি ফাইল (${fmtCount(totalNewStories)}টি নতুন গল্প, ${fmtCount(totalNewAudio)}টি নতুন অডিও)।`
        );
      }
    } catch (err) {
      await onRefreshData();
      setActionError(
        err instanceof Error
          ? `${err.message} (${fmtCount(completedFiles)}/${fmtCount(pendingBatchItems.length)}টি সম্পন্ন)`
          : 'সব ফাইল ডাউনলোড করা যায়নি।'
      );
    } finally {
      setBusyFileId(null);
      setBusyBatch(false);
      setProgressPct(null);
      setProgressText(null);
    }
  };

  const handleDownloadDirectLink = async () => {
    if (isBusy) return;
    setActionError(null);
    setNoticeText(null);
    const id = parseDriveFileId(directLink);
    if (!id) {
      setActionError(
        'সঠিক Google Drive ZIP ফাইলের লিংক দিন (/file/d/ID/ বা ?id=ID)।'
      );
      return;
    }
    const syntheticFile: PublicLibraryFile = {
      id,
      name: `library-${id.slice(0, 8)}.zip`,
      size: null,
      modifiedTime: null,
      mimeType: 'application/zip',
    };
    await handleDownloadSingle(syntheticFile);
    setDirectLink('');
  };

  return (
    <div className="gb-card space-y-4 rounded-2xl p-4 sm:p-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <FolderDown className="h-5 w-5 shrink-0 text-[var(--gb-accent)]" />
          <div className="min-w-0">
            <h2 className="gb-text-section truncate text-[var(--gb-text)]">
              {t('গল্প লাইব্রেরি', 'Story Library')}
            </h2>
            <p className="gb-text-meta text-[var(--gb-text-muted)]">
              {t(
                'লগইন ছাড়াই পাবলিক ফোল্ডার থেকে গল্পের ZIP ডাউনলোড করুন',
                'Download story ZIP packs from the public folder without sign-in'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={loadingList || isBusy || !folderUrl}
          onClick={() => folderUrl && void refreshList(folderUrl)}
          className="gb-text-meta gb-btn-press inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)] disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-[var(--gb-accent)] ${loadingList ? 'animate-spin' : ''}`}
          />
          <span>{t('রিফ্রেশ', 'Refresh')}</span>
        </button>
      </div>

      {/* Batch Download Button */}
      {!loadingList && pendingBatchItems.length > 0 && (
        <button
          type="button"
          disabled={isBusy}
          onClick={() => setConfirmBatchOpen(true)}
          className="gb-text-meta gb-btn-press inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--gb-accent)] px-4 font-bold text-[var(--gb-accent-fg)] disabled:opacity-50"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>
            {t(
              `সব নতুন ডাউনলোড করুন (${fmtCount(pendingBatchItems.length)})`,
              `Download All New (${pendingBatchItems.length})`
            )}
          </span>
        </button>
      )}

      {/* Progress Bar */}
      {progressPct !== null && (
        <div className="space-y-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="gb-text-meta min-w-0 truncate text-[var(--gb-text)]">
              {progressText ?? t('ডাউনলোড হচ্ছে...', 'Downloading...')}
            </span>
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="gb-text-meta font-bold text-[var(--gb-accent)] tabular-nums">
                {fmtCount(progressPct)}%
              </span>
              {busyBatch && (
                <button
                  type="button"
                  onClick={() => {
                    cancelBatchRef.current = true;
                  }}
                  className="gb-text-meta cursor-pointer font-bold text-[var(--gb-danger)]"
                >
                  {t('থামান', 'Stop')}
                </button>
              )}
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--gb-border)]">
            <div
              className="h-full rounded-full bg-[var(--gb-accent)] transition-all duration-200"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Action Error / Notice */}
      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[var(--gb-danger)]/40 bg-[var(--gb-danger-soft)] px-3 py-2.5"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gb-danger)]" />
          <p className="gb-text-meta min-w-0 flex-1 break-words text-[var(--gb-danger)]">
            {actionError}
          </p>
        </div>
      )}

      {noticeText && !actionError && (
        <p className="gb-text-meta rounded-xl border border-[var(--gb-success)]/40 bg-[var(--gb-success-soft)] px-3 py-2 text-[var(--gb-success)]">
          {noticeText}
        </p>
      )}

      {/* File Listing */}
      {loadingList ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[var(--gb-text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--gb-accent)]" />
            <span className="gb-text-meta">
              {t('ফোল্ডারের তালিকা আনা হচ্ছে...', 'Loading folder list...')}
            </span>
          </div>
          <div className="h-12 animate-pulse rounded-xl bg-[var(--gb-surface-alt)]" />
          <div className="h-12 animate-pulse rounded-xl bg-[var(--gb-surface-alt)]" />
        </div>
      ) : listError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[var(--gb-danger)]/40 bg-[var(--gb-danger-soft)] px-3 py-2.5"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--gb-danger)]" />
          <p className="gb-text-meta min-w-0 flex-1 break-words text-[var(--gb-danger)]">
            {listError}
          </p>
        </div>
      ) : filesWithStatus.length === 0 ? (
        <p className="gb-text-meta rounded-xl border border-dashed border-[var(--gb-border)] py-4 text-center text-[var(--gb-text-muted)]">
          {t(
            'এই ফোল্ডারে এখনো কোনো .zip ফাইল নেই।',
            'No .zip files found in this folder yet.'
          )}
        </p>
      ) : (
        <div className="divide-y divide-[var(--gb-border)] rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]/40">
          {filesWithStatus.map(({ file, status }) => {
            const isThisBusy = busyFileId === file.id;
            const dateLabel = formatModifiedDate(file.modifiedTime, isEn);
            const sizeLabel = formatBytesMb(file.size, isEn);
            return (
              <div
                key={file.id}
                className="flex items-center justify-between gap-3 px-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="gb-text-meta truncate font-semibold text-[var(--gb-text)]">
                    {file.name}
                  </p>
                  <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)] tabular-nums">
                    {sizeLabel}
                    {dateLabel ? ` · ${dateLabel}` : ''}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {status === 'downloaded' ? (
                    <span className="gb-text-meta inline-flex items-center gap-1 rounded-lg bg-[var(--gb-success-soft)] px-2.5 py-1.5 font-semibold text-[var(--gb-success)]">
                      <Check className="h-3.5 w-3.5" />
                      <span>{t('ডাউনলোড করা আছে', 'Downloaded')}</span>
                    </span>
                  ) : (
                    <>
                      {status === 'update' && (
                        <span className="gb-text-meta rounded-lg bg-[var(--gb-accent-soft)] px-2 py-1 font-semibold text-[var(--gb-accent)]">
                          {t('আপডেট আছে', 'Update')}
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDownloadSingle(file)}
                        className="gb-text-meta gb-btn-press inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--gb-accent)] px-3 font-bold text-[var(--gb-accent-fg)] disabled:opacity-45"
                      >
                        {isThisBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        <span>{t('ডাউনলোড', 'Download')}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Direct Single ZIP Link Fallback */}
      <div className="space-y-2 border-t border-[var(--gb-border)] pt-3">
        <button
          type="button"
          onClick={() => setShowDirectInput((v) => !v)}
          className="gb-text-meta cursor-pointer font-semibold text-[var(--gb-accent)]"
        >
          {showDirectInput
            ? t('একটি ফাইলের লিংক ঘর লুকান', 'Hide direct file link input')
            : t('সরাসরি একটি ZIP ফাইলের লিংক দিয়ে ডাউনলোড করুন', 'Download directly from a ZIP file link')}
        </button>

        {showDirectInput && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--gb-text-muted)]" />
              <input
                type="url"
                value={directLink}
                onChange={(e) => setDirectLink(e.target.value)}
                placeholder="https://drive.google.com/file/d/..."
                aria-label={t('ZIP ফাইলের লিংক', 'ZIP file link')}
                className="gb-text-meta min-h-[42px] w-full rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] pr-3 pl-9 text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)] focus:border-[var(--gb-accent)] focus:outline-none"
              />
            </div>
            <button
              type="button"
              disabled={isBusy || !directLink.trim()}
              onClick={() => void handleDownloadDirectLink()}
              className="gb-text-meta gb-btn-press inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-4 font-bold text-[var(--gb-accent-fg)] disabled:opacity-45"
            >
              <Download className="h-4 w-4" />
              <span>{t('ডাউনলোড', 'Download')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Confirm Batch Download Modal */}
      <BottomSheet
        open={confirmBatchOpen}
        title={t('সব নতুন ফাইল ডাউনলোড করবেন?', 'Download all new files?')}
        onClose={() => setConfirmBatchOpen(false)}
      >
        <div className="space-y-4">
          <p className="gb-text-body text-[var(--gb-text-secondary)]">
            {t(
              `মোট ${fmtCount(pendingBatchItems.length)}টি ফাইল ডাউনলোড হবে।`,
              `${pendingBatchItems.length} file(s) will be downloaded.`
            )}{' '}
            <strong className="text-[var(--gb-text)]">
              {t(
                `মোট ${batchSizeText}, Wi-Fi ব্যবহার করুন।`,
                `Total ${batchSizeText}, please use Wi-Fi.`
              )}
            </strong>{' '}
            {t(
              'আগে থেকে থাকা কোনো গল্প বা অডিও ওভাররাইট করা হবে না।',
              'Existing stories and audio will not be overwritten.'
            )}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setConfirmBatchOpen(false)}
              className="gb-text-body min-h-[46px] cursor-pointer rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] font-semibold text-[var(--gb-text)]"
            >
              {t('বাতিল', 'Cancel')}
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadAllPending()}
              className="gb-text-body min-h-[46px] cursor-pointer rounded-xl bg-[var(--gb-accent)] font-bold text-[var(--gb-accent-fg)]"
            >
              {t('ডাউনলোড শুরু করুন', 'Start Download')}
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
