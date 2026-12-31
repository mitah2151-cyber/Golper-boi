import { Capacitor } from '@capacitor/core';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  Cloud,
  Copy,
  Download,
  ExternalLink,
  FolderPlus,
  Link2,
  Loader2,
  LogOut,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useUiText } from '../data/i18n';
import { formatBytesBn } from '../services/audioStorage';
import {
  clearGoogleAccessToken,
  getGoogleAccessToken,
  initGoogleAuth,
  isAndroidNativeWebView,
  isInsideIframe,
  isMobileBrowser,
  signInWithGoogleDrive,
  signInWithGoogleDriveRedirect,
  signOutGoogleDrive,
  WEB_APP_DRIVE_URL,
  WEB_APP_RENDER_URL,
} from '../services/googleAuthService';
import {
  DEFAULT_SHARED_DRIVE_FOLDER_ID,
  deleteDriveFiles,
  downloadRemoteAudioFromDrive,
  type DriveAutoUploadStatus,
  DriveApiError,
  type DriveFolderSnapshot,
  ensureAppDriveFolder,
  getDriveAutoUploadStatus,
  type GoogleDrivePrefs,
  inspectDriveFolder,
  loadGoogleDrivePrefs,
  parseGoogleDriveFolderId,
  type RemoteStorySummary,
  saveGoogleDrivePrefs,
  subscribeDriveAutoUploadStatus,
  uploadLocalAudioToDrive,
} from '../services/googleDriveAudioSync';
import { BottomSheet } from './BottomSheet';

interface GoogleDriveSyncCardProps {
  totalLocalClips: number;
  onRefreshData: () => Promise<void>;
}

function OfficialGoogleSignInButton({
  loading,
  label = 'Sign in with Google',
  onClick,
}: {
  loading: boolean;
  label?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={loading}
      onClick={onClick}
      className="gb-btn-press inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-[#dadce0] bg-white px-4 py-2.5 text-sm font-semibold text-[#1f1f1f] shadow-sm transition-colors hover:bg-[#f8f9fa] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <Loader2 className="h-5 w-5 animate-spin text-[#4285F4]" />
      ) : (
        <svg
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 48 48"
          className="h-5 w-5 shrink-0"
          aria-hidden="true"
        >
          <path
            fill="#EA4335"
            d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
          />
          <path
            fill="#FBBC05"
            d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
          />
          <path fill="none" d="M0 0h48v48H0z" />
        </svg>
      )}
      <span>{label}</span>
    </button>
  );
}

export function GoogleDriveSyncCard({
  totalLocalClips,
  onRefreshData,
}: GoogleDriveSyncCardProps) {
  if (Capacitor.isNativePlatform()) {
    return null;
  }
  return (
    <GoogleDriveSyncCardWeb
      totalLocalClips={totalLocalClips}
      onRefreshData={onRefreshData}
    />
  );
}

function GoogleDriveSyncCardWeb({
  totalLocalClips,
  onRefreshData,
}: GoogleDriveSyncCardProps) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [prefs, setPrefs] = useState<GoogleDrivePrefs>(() => loadGoogleDrivePrefs());
  const [linkInput, setLinkInput] = useState<string>(
    () => loadGoogleDrivePrefs().sharedFolderInput
  );

  const [snapshot, setSnapshot] = useState<DriveFolderSnapshot | null>(null);
  const [loadingFolder, setLoadingFolder] = useState(false);
  const [busyAction, setBusyAction] = useState<'upload' | 'download' | 'delete' | null>(
    null
  );
  const [progressText, setProgressText] = useState<string | null>(null);
  const [progressPct, setProgressPct] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedDriveWebUrl, setCopiedDriveWebUrl] = useState(false);
  const [pendingDeleteStory, setPendingDeleteStory] =
    useState<RemoteStorySummary | null>(null);
  const [autoUploadStatus, setAutoUploadStatus] =
    useState<DriveAutoUploadStatus>(() => getDriveAutoUploadStatus());

  useEffect(() => {
    return subscribeDriveAutoUploadStatus(setAutoUploadStatus);
  }, []);

  const updatePrefs = useCallback((patch: Partial<GoogleDrivePrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveGoogleDrivePrefs(next);
      return next;
    });
  }, []);

  const handleApiError = useCallback((err: unknown, fallback: string) => {
    if (err instanceof DriveApiError && err.status === 401) {
      clearGoogleAccessToken();
      setAccessToken(null);
      setNeedsReauth(true);
    }
    setErrorText(err instanceof Error ? err.message : fallback);
  }, []);

  const refreshActiveFolder = useCallback(
    async (
      token: string,
      targetPrefs?: GoogleDrivePrefs,
      overrideSource?: 'own' | 'shared'
    ) => {
      const p = targetPrefs ?? prefs;
      const source = overrideSource ?? p.activeSource;
      setLoadingFolder(true);
      setErrorText(null);
      setNotice(null);
      try {
        let folderId = source === 'shared' ? p.sharedFolderId : p.ownFolderId;
        if (source === 'own' && !folderId) {
          const created = await ensureAppDriveFolder(token);
          folderId = created.id;
          updatePrefs({
            ownFolderId: created.id,
            ownFolderName: created.name,
            ownFolderLink: created.webViewLink,
            activeSource: 'own',
          });
        }
        if (!folderId) {
          setSnapshot(null);
          return;
        }
        const snap = await inspectDriveFolder(token, folderId);
        setSnapshot(snap);
        setNeedsReauth(false);
        if (source === 'own') {
          updatePrefs({
            ownFolderId: snap.folderId,
            ownFolderName: snap.folderName,
            ownFolderLink: snap.folderLink,
          });
        } else {
          updatePrefs({
            sharedFolderId: snap.folderId,
            sharedFolderName: snap.folderName,
          });
        }
      } catch (err) {
        setSnapshot(null);
        handleApiError(err, 'Google Drive ফোল্ডার পড়া যায়নি।');
      } finally {
        setLoadingFolder(false);
      }
    },
    [handleApiError, prefs, updatePrefs]
  );

  useEffect(() => {
    const unsub = initGoogleAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setNeedsReauth(false);
        setShowRedirectFallback(false);
        setErrorText(null);
        setIsCheckingAuth(false);
      },
      (errMessage) => {
        setUser(null);
        setAccessToken(null);
        if (errMessage) {
          setErrorText(errMessage);
          if (!isInsideIframe()) {
            setShowRedirectFallback(true);
          }
        }
        setIsCheckingAuth(false);
      }
    );
    return unsub;
  }, []);

  useEffect(() => {
    if (accessToken && !snapshot && !loadingFolder && !errorText) {
      void refreshActiveFolder(accessToken);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setErrorText(null);
    setNotice(null);
    try {
      const res = await signInWithGoogleDrive();
      if (res.user && res.accessToken) {
        setUser(res.user);
        setAccessToken(res.accessToken);
        setNeedsReauth(false);
        setShowRedirectFallback(false);
        await refreshActiveFolder(res.accessToken);
      }
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Google সাইন-ইন ব্যর্থ হয়েছে।'
      );
      if (!isInsideIframe() && !isAndroidNativeWebView()) {
        setShowRedirectFallback(true);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleRedirectSignIn = async () => {
    setIsSigningIn(true);
    setErrorText(null);
    setNotice(null);
    try {
      await signInWithGoogleDriveRedirect();
    } catch (err) {
      setErrorText(
        err instanceof Error ? err.message : 'Google Redirect সাইন-ইন ব্যর্থ হয়েছে।'
      );
      setIsSigningIn(false);
    }
  };

  const handleCopyWebLoginUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedDriveWebUrl(true);
      window.setTimeout(() => setCopiedDriveWebUrl(false), 2000);
    } catch {
      setErrorText(`Chrome-এ এই লিংকটি খুলুন: ${url}`);
    }
  };

  const handleSignOut = async () => {
    setErrorText(null);
    setNotice(null);
    setSnapshot(null);
    await signOutGoogleDrive();
    setUser(null);
    setAccessToken(null);
    setNeedsReauth(false);
  };

  const handleSwitchSource = async (nextSource: 'own' | 'shared') => {
    const token = getGoogleAccessToken() ?? accessToken;
    updatePrefs({ activeSource: nextSource });
    setSnapshot(null);
    if (!token) return;
    if (nextSource === 'shared' && !prefs.sharedFolderId) return;
    await refreshActiveFolder(token, { ...prefs, activeSource: nextSource }, nextSource);
  };

  const handleVerifySharedLink = async () => {
    const folderId = parseGoogleDriveFolderId(linkInput);
    if (!folderId) {
      setErrorText(
        'সঠিক Google Drive ফোল্ডার লিংক দিন (যেমন https://drive.google.com/drive/folders/...)।'
      );
      return;
    }
    const token = getGoogleAccessToken() ?? accessToken;
    if (!token) {
      setNeedsReauth(true);
      setErrorText('আগে Google Drive-এ সাইন-ইন করুন।');
      return;
    }
    const nextPrefs: GoogleDrivePrefs = {
      ...prefs,
      sharedFolderId: folderId,
      sharedFolderInput: linkInput.trim(),
      activeSource: 'shared',
    };
    updatePrefs(nextPrefs);
    await refreshActiveFolder(token, nextPrefs, 'shared');
  };

  const handleCopyShareLink = async (link: string | null) => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setNotice(`লিংক: ${link}`);
    }
  };

  const handleUploadAll = async (onlyStoryId?: string) => {
    const token = getGoogleAccessToken() ?? accessToken;
    if (!token) {
      setNeedsReauth(true);
      return;
    }
    const targetSource = prefs.activeSource;
    setBusyAction('upload');
    setErrorText(null);
    setNotice(null);
    setProgressPct(5);
    setProgressText('ড্রাইভ ফোল্ডার প্রস্তুত হচ্ছে...');
    try {
      let folderId =
        targetSource === 'shared' ? prefs.sharedFolderId : prefs.ownFolderId;
      if (!folderId) {
        const created = await ensureAppDriveFolder(token);
        folderId = created.id;
        updatePrefs({
          ownFolderId: created.id,
          ownFolderName: created.name,
          ownFolderLink: created.webViewLink,
          activeSource: 'own',
        });
      }
      const res = await uploadLocalAudioToDrive(token, folderId, {
        onlyStoryId,
        onProgress: (done, total, label) => {
          setProgressText(label);
          setProgressPct(
            total > 0 ? Math.min(99, Math.round((done / total) * 100)) : 50
          );
        },
      });
      if (targetSource === 'shared') {
        updatePrefs({
          lastUploadAt: new Date().toISOString(),
        });
        await refreshActiveFolder(token, prefs, 'shared');
      } else {
        updatePrefs({
          ownFolderId: res.folderId,
          ownFolderLink: res.folderLink,
          lastUploadAt: new Date().toISOString(),
          activeSource: 'own',
        });
        await refreshActiveFolder(
          token,
          {
            ...prefs,
            ownFolderId: res.folderId,
            ownFolderLink: res.folderLink,
            activeSource: 'own',
          },
          'own'
        );
      }
      setNotice(
        res.uploadedClips > 0
          ? `${res.uploadedClips}টি নতুন অডিও ড্রাইভে আপলোড হয়েছে (${res.skippedClips}টি আগেই ছিল)।`
          : `সব অডিও (${res.skippedClips}টি) আগেই ড্রাইভে আপলোড করা আছে।`
      );
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 403 && targetSource === 'shared') {
        setErrorText(
          'এই শেয়ার্ড ফোল্ডারে আপনার আপলোড করার অনুমতি নেই (শুধু ডাউনলোড করা যাবে)। আপলোড করতে "আমার ফোল্ডার" ব্যবহার করুন।'
        );
      } else {
        handleApiError(err, 'ড্রাইভে আপলোড করতে সমস্যা হয়েছে।');
      }
    } finally {
      setBusyAction(null);
      setProgressPct(null);
      setProgressText(null);
    }
  };

  const handleDownload = async (onlyStoryId?: string) => {
    const token = getGoogleAccessToken() ?? accessToken;
    if (!token) {
      setNeedsReauth(true);
      return;
    }
    const targetFolderId =
      prefs.activeSource === 'shared' ? prefs.sharedFolderId : prefs.ownFolderId;
    if (!targetFolderId) {
      setErrorText('আগে একটি ড্রাইভ ফোল্ডার সিলেক্ট বা লিংক যাচাই করুন।');
      return;
    }
    setBusyAction('download');
    setErrorText(null);
    setNotice(null);
    setProgressPct(5);
    setProgressText('ড্রাইভ থেকে অডিও তালিকা পড়া হচ্ছে...');
    try {
      const res = await downloadRemoteAudioFromDrive(token, targetFolderId, {
        onlyStoryId,
        onProgress: (done, total, label) => {
          setProgressText(label);
          setProgressPct(
            total > 0 ? Math.min(99, Math.round((done / total) * 100)) : 50
          );
        },
      });
      updatePrefs({ lastDownloadAt: new Date().toISOString() });
      await onRefreshData();
      setNotice(
        res.downloadedClips > 0
          ? `${res.downloadedClips}টি অডিও এই ফোনে ডাউনলোড হয়েছে (ক্রেডিট বাঁচলো!)`
          : res.skippedClips > 0
            ? `এই গল্পের সব অডিও (${res.skippedClips}টি) আগেই আপনার ফোনে আছে।`
            : 'ডাউনলোড করার মতো নতুন অডিও পাওয়া যায়নি।'
      );
      await refreshActiveFolder(token);
    } catch (err) {
      handleApiError(err, 'ড্রাইভ থেকে ডাউনলোড করতে সমস্যা হয়েছে।');
    } finally {
      setBusyAction(null);
      setProgressPct(null);
      setProgressText(null);
    }
  };

  const handleConfirmDeleteRemoteStory = async () => {
    if (!pendingDeleteStory) return;
    const token = getGoogleAccessToken() ?? accessToken;
    if (!token) {
      setPendingDeleteStory(null);
      setNeedsReauth(true);
      return;
    }
    const storyToDelete = pendingDeleteStory;
    setPendingDeleteStory(null);
    setBusyAction('delete');
    setErrorText(null);
    setNotice(null);
    setProgressPct(5);
    setProgressText(`Google Drive থেকে ${storyToDelete.fileIds.length}টি ফাইল মুছে ফেলা হচ্ছে...`);
    try {
      const count = await deleteDriveFiles(
        token,
        storyToDelete.fileIds,
        (done, total) => {
          setProgressPct(total > 0 ? Math.round((done / total) * 100) : 50);
        }
      );
      setNotice(`Google Drive থেকে "${storyToDelete.title}"-এর ${count}টি অডিও ফাইল মুছে ফেলা হয়েছে।`);
      await refreshActiveFolder(token);
    } catch (err) {
      handleApiError(err, 'Google Drive থেকে ফাইল মুছতে সমস্যা হয়েছে।');
    } finally {
      setBusyAction(null);
      setProgressPct(null);
      setProgressText(null);
    }
  };

  const { t } = useUiText();

  if (isCheckingAuth) {
    return (
      <div className="gb-card space-y-3 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center gap-2.5 text-[var(--gb-text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--gb-accent)]" />
          <span className="gb-text-meta">
            {t('Google Drive অবস্থা যাচাই হচ্ছে...', 'Checking Google Drive status...')}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="gb-card space-y-4 rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <Cloud className="h-5 w-5 shrink-0 text-[var(--gb-accent)]" />
          <div className="min-w-0">
            <h2 className="gb-text-section truncate text-[var(--gb-text)]">
              {t('Google Drive শেয়ার্ড অডিও', 'Google Drive Shared Audio')}
            </h2>
            <p className="gb-text-meta text-[var(--gb-text-muted)]">
              {t(
                'এক ফোনে তৈরি অডিও অন্য ফোনে ডাউনলোড করে ক্রেডিট বাঁচান',
                'Sync generated audio across devices to save credits'
              )}
            </p>
          </div>
        </div>
        {user && accessToken && (
          <button
            type="button"
            onClick={() => void handleSignOut()}
            title={t('ডিসকানেক্ট', 'Disconnect')}
            className="gb-text-meta gb-btn-press inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-2.5 font-semibold text-[var(--gb-text-secondary)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{t('বের হন', 'Sign out')}</span>
          </button>
        )}
      </div>

      {/* Signed-out / Re-auth Connect Card */}
      {!accessToken || needsReauth ? (
        <div className="space-y-3 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]/60 p-4">
          <p className="gb-text-meta text-[var(--gb-text-secondary)]">
            {needsReauth
              ? t(
                  'Google Drive সেশনের মেয়াদ শেষ হয়েছে। আবার যুক্ত করলে ফোল্ডার সিঙ্ক চালু থাকবে।',
                  'Your Google Drive session expired. Reconnect to continue folder sync.'
                )
              : t(
                  'আপনার Google Drive যুক্ত করলে এই ফোনে সেভ থাকা অডিও নিরাপদে ড্রাইভে আপলোড করতে পারবেন এবং শেয়ার্ড ফোল্ডার লিংক দিয়ে অন্য ফোনে সরাসরি ডাউনলোড করতে পারবেন।',
                  'Connect Google Drive to back up saved audio and download from your shared folder on another phone.'
                )}
          </p>
          {errorText && (
            <p className="gb-text-meta flex items-start gap-1.5 text-[var(--gb-danger)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorText}</span>
            </p>
          )}
          {isAndroidNativeWebView() ? (
            <div className="space-y-2.5">
              <p className="gb-text-meta rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface)] px-3 py-2 text-[var(--gb-text-secondary)]">
                {t(
                  'নিরাপত্তার কারণে Android APK বা ইন-অ্যাপ ব্রাউজারের ভেতরের WebView-তে Google লগইন ব্লক থাকে। নিচের বাটনে Chrome-এ খুলে (অথবা লিংক কপি করে Chrome-এ পেস্ট করে) লগইন করুন।',
                  'For security, Google sign-in is blocked inside Android APK / in-app WebView. Open or copy the link in Chrome to sign in and sync Drive.'
                )}
              </p>
              <a
                href={WEB_APP_DRIVE_URL}
                target="_blank"
                rel="noreferrer"
                className="gb-btn-press inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--gb-accent)] px-4 py-2.5 text-sm font-bold text-[var(--gb-accent-fg)]"
              >
                <ExternalLink className="h-4 w-4 shrink-0" />
                <span>{t('Chrome ব্রাউজারে খুলুন (Drive লগইন)', 'Open in Chrome (Drive Sign-In)')}</span>
              </a>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyWebLoginUrl(WEB_APP_DRIVE_URL)}
                  className="gb-text-meta gb-btn-press inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-3 font-semibold text-[var(--gb-text)]"
                >
                  {copiedDriveWebUrl ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--gb-success)]" />
                      <span>{t('কপি হয়েছে', 'Copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                      <span>{t('লিংক কপি করুন', 'Copy link')}</span>
                    </>
                  )}
                </button>
                <a
                  href={WEB_APP_RENDER_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="gb-text-meta gb-btn-press inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-3 font-semibold text-[var(--gb-text)]"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                  <span>{t('বিকল্প ওয়েব লিংক', 'Alt web link')}</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <OfficialGoogleSignInButton
                loading={isSigningIn}
                label={needsReauth ? t('আবার Sign in with Google', 'Reconnect Google Account') : 'Sign in with Google'}
                onClick={() => void handleSignIn()}
              />
              {!isInsideIframe() && (showRedirectFallback || isMobileBrowser()) && (
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void handleRedirectSignIn()}
                  className="gb-text-meta gb-btn-press inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)] px-3 font-semibold text-[var(--gb-text)] disabled:opacity-50"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
                  <span>
                    {t(
                      'পপ-আপ কাজ না করলে Redirect দিয়ে লগইন করুন',
                      'Popup blocked? Sign in with redirect'
                    )}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]/50 px-3 py-2">
            <span className="gb-text-meta truncate font-medium text-[var(--gb-text)]">
              {t('যুক্ত:', 'Connected:')} {user?.email ?? t('Google অ্যাকাউন্ট', 'Google Account')}
            </span>
            <button
              type="button"
              disabled={loadingFolder || busyAction !== null}
              onClick={() => void refreshActiveFolder(accessToken)}
              className="gb-text-meta inline-flex cursor-pointer items-center gap-1 font-semibold text-[var(--gb-accent)] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingFolder ? 'animate-spin' : ''}`}
              />
              <span>{t('রিফ্রেশ', 'Refresh')}</span>
            </button>
          </div>

          {/* Auto-Upload Generated Audio Toggle + Live Status */}
          <div className="space-y-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]/50 px-3 py-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="gb-text-meta font-bold text-[var(--gb-text)]">
                  নতুন অডিও তৈরি হলেই অটো আপলোড
                </p>
                <p className="gb-text-meta text-[var(--gb-text-muted)]">
                  অফলাইনের জন্য ফোনেও সেভ হবে এবং সরাসরি ড্রাইভে যাবে
                </p>
              </div>
              <button
                type="button"
                aria-pressed={prefs.autoUploadEnabled}
                onClick={() =>
                  updatePrefs({ autoUploadEnabled: !prefs.autoUploadEnabled })
                }
                className={`gb-text-meta gb-btn-press min-h-[36px] min-w-[66px] shrink-0 cursor-pointer rounded-xl border px-3 font-bold ${
                  prefs.autoUploadEnabled
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface)] text-[var(--gb-text-secondary)]'
                }`}
              >
                {prefs.autoUploadEnabled ? 'চালু' : 'বন্ধ'}
              </button>
            </div>
            {(autoUploadStatus.uploading ||
              autoUploadStatus.pendingCount > 0 ||
              autoUploadStatus.uploadedSessionCount > 0 ||
              autoUploadStatus.lastError) && (
              <p
                className={`gb-text-meta tabular-nums ${
                  autoUploadStatus.lastError
                    ? 'text-[var(--gb-danger)]'
                    : 'text-[var(--gb-accent)]'
                }`}
              >
                {autoUploadStatus.lastError
                  ? autoUploadStatus.lastError
                  : autoUploadStatus.uploading || autoUploadStatus.pendingCount > 0
                    ? `ড্রাইভে অটো আপলোড হচ্ছে... (${autoUploadStatus.pendingCount + (autoUploadStatus.uploading ? 1 : 0)} বাকি)`
                    : `এই সেশনে ${autoUploadStatus.uploadedSessionCount}টি ক্লিপ অটো আপলোড হয়েছে`}
              </p>
            )}
          </div>

          {/* Source Switcher: My Drive Folder vs Shared Folder Link */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-1">
            <button
              type="button"
              onClick={() => void handleSwitchSource('own')}
              className={`gb-text-meta gb-btn-press min-h-[38px] cursor-pointer rounded-lg px-2.5 font-bold ${
                prefs.activeSource === 'own'
                  ? 'bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                  : 'text-[var(--gb-text-secondary)]'
              }`}
            >
              আমার ফোল্ডার
            </button>
            <button
              type="button"
              onClick={() => void handleSwitchSource('shared')}
              className={`gb-text-meta gb-btn-press min-h-[38px] cursor-pointer rounded-lg px-2.5 font-bold ${
                prefs.activeSource === 'shared'
                  ? 'bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                  : 'text-[var(--gb-text-secondary)]'
              }`}
            >
              শেয়ার্ড লিংক
            </button>
          </div>

          {/* Own Folder Actions */}
          {prefs.activeSource === 'own' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--gb-text-muted)]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--gb-text-secondary)]">
                  <FolderPlus className="h-4 w-4 text-[var(--gb-accent)]" />
                  <span>{prefs.ownFolderName ?? 'GolperBoi-Audio'}</span>
                </span>
                {prefs.ownFolderLink && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyShareLink(prefs.ownFolderLink)}
                      className="gb-text-meta inline-flex cursor-pointer items-center gap-1 font-semibold text-[var(--gb-accent)]"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>কপি হয়েছে</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>লিংক কপি</span>
                        </>
                      )}
                    </button>
                    <a
                      href={prefs.ownFolderLink}
                      target="_blank"
                      rel="noreferrer"
                      className="gb-text-meta inline-flex items-center gap-1 font-semibold text-[var(--gb-text-secondary)] hover:text-[var(--gb-text)]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>খুলুন</span>
                    </a>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busyAction !== null || totalLocalClips === 0}
                  onClick={() => void handleUploadAll()}
                  className="gb-text-meta gb-btn-press inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--gb-accent)] px-3 font-bold text-[var(--gb-accent-fg)] disabled:opacity-45"
                >
                  <Upload className="h-4 w-4" />
                  <span>আপলোড ({totalLocalClips})</span>
                </button>
                <button
                  type="button"
                  disabled={
                    busyAction !== null ||
                    !snapshot ||
                    snapshot.totalMissingOnDevice === 0
                  }
                  onClick={() => void handleDownload()}
                  className="gb-text-meta gb-btn-press inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)] disabled:opacity-45"
                >
                  <Download className="h-4 w-4 text-[var(--gb-accent)]" />
                  <span>
                    ডাউনলোড
                    {snapshot && snapshot.totalMissingOnDevice > 0
                      ? ` (${snapshot.totalMissingOnDevice})`
                      : ''}
                  </span>
                </button>
              </div>
              <p className="gb-text-meta text-[var(--gb-text-muted)]">
                অন্য ফোনে এই অডিও নিতে ড্রাইভে ফোল্ডারটি শেয়ার করে উপরের লিংকটি কপি করে দিন।
              </p>
            </div>
          )}

          {/* Shared Link Input */}
          {prefs.activeSource === 'shared' && (
            <div className="space-y-2.5">
              {prefs.sharedFolderId === DEFAULT_SHARED_DRIVE_FOLDER_ID && (
                <p className="gb-text-meta inline-flex items-center gap-1.5 font-medium text-[var(--gb-success)]">
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>ডিফল্ট শেয়ার্ড ফোল্ডার আগে থেকেই যুক্ত আছে</span>
                </p>
              )}

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--gb-text-muted)]" />
                  <input
                    type="url"
                    value={linkInput}
                    onChange={(e) => setLinkInput(e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    aria-label="শেয়ার্ড Google Drive ফোল্ডার লিংক"
                    className="gb-text-meta min-h-[44px] w-full rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] pr-3 pl-9 text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)] focus:border-[var(--gb-accent)] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={loadingFolder || busyAction !== null}
                  onClick={() => void handleVerifySharedLink()}
                  className="gb-text-meta gb-btn-press inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-4 font-semibold text-[var(--gb-text)] disabled:opacity-50"
                >
                  লিংক যাচাই
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busyAction !== null || totalLocalClips === 0}
                  onClick={() => void handleUploadAll()}
                  className="gb-text-meta gb-btn-press inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-text)] disabled:opacity-45"
                >
                  <Upload className="h-4 w-4 text-[var(--gb-accent)]" />
                  <span>আপলোড ({totalLocalClips})</span>
                </button>

                <button
                  type="button"
                  disabled={
                    busyAction !== null ||
                    !snapshot ||
                    snapshot.totalMissingOnDevice === 0
                  }
                  onClick={() => void handleDownload()}
                  className="gb-text-meta gb-btn-press inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--gb-accent)] px-3 font-bold text-[var(--gb-accent-fg)] disabled:opacity-45"
                >
                  <Download className="h-4 w-4" />
                  <span>
                    ডাউনলোড
                    {snapshot && snapshot.totalMissingOnDevice > 0
                      ? ` (${snapshot.totalMissingOnDevice})`
                      : ''}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Progress Bar */}
          {progressPct !== null && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="gb-text-meta text-[var(--gb-text-secondary)]">
                  {progressText ?? 'কাজ চলছে...'}
                </span>
                <span className="gb-text-meta font-bold text-[var(--gb-accent)] tabular-nums">
                  {progressPct}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--gb-border)]">
                <div
                  className="h-full rounded-full bg-[var(--gb-accent)] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Status / Error */}
          {errorText && (
            <div className="flex items-start justify-between gap-2 rounded-xl border border-[var(--gb-danger)]/40 bg-[var(--gb-danger-soft)] px-3 py-2.5">
              <p className="gb-text-meta text-[var(--gb-danger)]">{errorText}</p>
              <button
                type="button"
                onClick={() => void refreshActiveFolder(accessToken)}
                className="gb-text-meta shrink-0 cursor-pointer font-bold text-[var(--gb-danger)]"
              >
                আবার চেষ্টা
              </button>
            </div>
          )}
          {notice && !errorText && (
            <p className="gb-text-meta rounded-xl border border-[var(--gb-success)]/40 bg-[var(--gb-success-soft)] px-3 py-2 text-[var(--gb-success)]">
              {notice}
            </p>
          )}

          {/* Live Drive Contents (Skeleton / Empty State / Real Story List) */}
          {loadingFolder ? (
            <div className="space-y-2 pt-1">
              <div className="h-12 animate-pulse rounded-xl bg-[var(--gb-surface-alt)]" />
              <div className="h-12 animate-pulse rounded-xl bg-[var(--gb-surface-alt)]" />
            </div>
          ) : snapshot ? (
            snapshot.stories.length === 0 ? (
              <p className="gb-text-meta rounded-xl border border-dashed border-[var(--gb-border)] py-4 text-center text-[var(--gb-text-muted)]">
                এই ফোল্ডারে এখনো কোনো গল্পের অডিও নেই।
              </p>
            ) : (
              <div className="space-y-2 border-t border-[var(--gb-border)] pt-3">
                <p className="gb-text-meta font-semibold text-[var(--gb-text-secondary)] tabular-nums">
                  {snapshot.folderName} · {snapshot.totalRemoteClips}টি ক্লিপ (
                  {formatBytesBn(snapshot.totalRemoteBytes)})
                </p>
                <div className="divide-y divide-[var(--gb-border)]">
                  {snapshot.stories.map((st) => (
                    <div
                      key={st.storyId}
                      className="flex items-center justify-between gap-2 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="gb-text-meta truncate font-semibold text-[var(--gb-text)]">
                          {st.title}
                        </p>
                        <p className="gb-text-meta text-[var(--gb-text-muted)] tabular-nums">
                          {st.remoteClipCount}টি ক্লিপ · {formatBytesBn(st.remoteBytes)}
                          {st.missingClipCount > 0
                            ? ` · নতুন ${st.missingClipCount}টি`
                            : ' · ফোনে আছে'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {st.missingClipCount > 0 && (
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() => void handleDownload(st.storyId)}
                            className="gb-text-meta gb-btn-press inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg bg-[var(--gb-accent)] px-2.5 font-bold text-[var(--gb-accent-fg)] disabled:opacity-45"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>নামান</span>
                          </button>
                        )}
                        {prefs.activeSource === 'own' && (
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={() => setPendingDeleteStory(st)}
                            aria-label={`${st.title} ড্রাইভ থেকে মুছুন`}
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--gb-danger)] hover:bg-[var(--gb-danger-soft)] disabled:opacity-45"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          ) : null}
        </div>
      )}

      {/* Explicit Confirmation Modal Before Deleting Drive Files */}
      <BottomSheet
        open={Boolean(pendingDeleteStory)}
        title="Google Drive থেকে ফাইল মুছবেন?"
        onClose={() => setPendingDeleteStory(null)}
      >
        {pendingDeleteStory && (
          <div className="space-y-4">
            <p className="gb-text-body text-[var(--gb-text-secondary)]">
              <strong className="text-[var(--gb-text)]">
                “{pendingDeleteStory.title}”
              </strong>{' '}
              গল্পের{' '}
              <strong className="text-[var(--gb-text)]">
                {pendingDeleteStory.fileIds.length}টি অডিও ফাইল
              </strong>{' '}
              (মোট {formatBytesBn(pendingDeleteStory.remoteBytes)}) Google Drive
              থেকে স্থায়ীভাবে মুছে ফেলা হবে। আপনার ফোনে সেভ থাকা অডিও অক্ষত থাকবে।
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPendingDeleteStory(null)}
                className="gb-text-body min-h-[46px] cursor-pointer rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] font-semibold text-[var(--gb-text)]"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDeleteRemoteStory()}
                className="gb-text-body min-h-[46px] cursor-pointer rounded-xl bg-[var(--gb-danger)] font-bold text-white"
              >
                মুছে ফেলুন
              </button>
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
