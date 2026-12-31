import { Capacitor } from '@capacitor/core';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const GOOGLE_DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
] as const;

export const WEB_APP_DRIVE_URL = 'https://mitah2151-cyber.github.io/Golper-boi/';
export const WEB_APP_RENDER_URL = 'https://golper-boi.onrender.com/';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of GOOGLE_DRIVE_SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({ prompt: 'select_account' });

// Strict in-memory token cache (never stored in localStorage / sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;
let redirectCheckPromise: Promise<{ user: User | null; accessToken: string | null; error: Error | null }> | null = null;

export interface GoogleAuthSnapshot {
  user: User | null;
  accessToken: string | null;
}

export function isAndroidNativeWebView(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  // Detect Android embedded WebViews (APK/Facebook/Telegram/Messenger in-app browsers)
  // where Google OAuth rejects sign-in with 403 disallowed_useragent.
  return /; wv\)/i.test(ua) || /\bFBAN|FBAV|Instagram|Line\/|Telegram/i.test(ua);
}

export function isInsideIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
}

export function formatGoogleAuthError(err: unknown): Error {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return new Error(
      'সাইন-ইন পপ-আপ বন্ধ হয়ে গেছে। মোবাইল ব্রাউজারে হলে নিচের "Redirect দিয়ে লগইন" বাটনটি চেষ্টা করুন।'
    );
  }
  if (code === 'auth/popup-blocked') {
    return new Error(
      'ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ চালু করুন অথবা নিচের "Redirect দিয়ে লগইন" বাটন ব্যবহার করুন।'
    );
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return new Error(
      'এই ব্রাউজার/অ্যাপে পপ-আপ লগইন সাপোর্ট নেই। Chrome ব্রাউজারে খুলে অথবা Redirect দিয়ে চেষ্টা করুন।'
    );
  }
  if (code === 'auth/unauthorized-domain') {
    return new Error(
      `এই ডোমেইনটি (${host || 'unknown'}) Firebase Authorized Domains-এ যুক্ত নেই। Firebase Console → Authentication → Settings → Authorized domains-এ "${host}" যোগ করুন। (auth/unauthorized-domain)`
    );
  }
  if (code === 'auth/network-request-failed') {
    return new Error(
      'নেটওয়ার্ক সমস্যার কারণে Google লগইন সম্পন্ন হয়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন। (auth/network-request-failed)'
    );
  }
  if (code === 'auth/operation-not-allowed') {
    return new Error(
      'Firebase প্রজেক্টে Google Sign-In চালু নেই। Firebase Console-এ Google প্রোভাইডার চালু করুন। (auth/operation-not-allowed)'
    );
  }
  if (code === 'auth/web-storage-unsupported') {
    return new Error(
      'এই ব্রাউজারে কুকিজ/স্টোরেজ বন্ধ আছে। কুকিজ চালু করে অথবা Chrome ব্রাউজারে খুলে চেষ্টা করুন। (auth/web-storage-unsupported)'
    );
  }
  if (code === 'auth/internal-error') {
    return new Error(
      'Google লগইনে অভ্যন্তরীণ ত্রুটি হয়েছে। আবার চেষ্টা করুন অথবা Redirect দিয়ে লগইন করুন। (auth/internal-error)'
    );
  }
  if (code === 'auth/admin-restricted-operation' || code === 'auth/account-exists-with-different-credential') {
    return new Error(
      `এই অ্যাকাউন্ট দিয়ে লগইন সীমাবদ্ধ বা ভিন্ন পদ্ধতিতে যুক্ত আছে। (${code})`
    );
  }

  const baseMessage =
    err instanceof Error && err.message.trim()
      ? err.message.trim()
      : 'Google সাইন-ইন সম্পন্ন করা যায়নি।';
  return new Error(code && !baseMessage.includes(code) ? `${baseMessage} (${code})` : baseMessage);
}

function checkRedirectResultOnce() {
  if (!redirectCheckPromise) {
    redirectCheckPromise = (async () => {
      if (isAndroidNativeWebView()) {
        return { user: null, accessToken: null, error: null };
      }
      try {
        const result = await getRedirectResult(auth);
        if (!result) {
          return { user: null, accessToken: null, error: null };
        }
        const credential = GoogleAuthProvider.credentialFromResult(result);
        if (!credential?.accessToken) {
          return {
            user: null,
            accessToken: null,
            error: new Error('Google Drive অ্যাক্সেস টোকেন পাওয়া যায়নি। আবার সাইন-ইন করুন।'),
          };
        }
        cachedAccessToken = credential.accessToken;
        return {
          user: result.user,
          accessToken: cachedAccessToken,
          error: null,
        };
      } catch (err: unknown) {
        return {
          user: null,
          accessToken: null,
          error: formatGoogleAuthError(err),
        };
      }
    })();
  }
  return redirectCheckPromise;
}

export function initGoogleAuth(
  onAuthSuccess?: (user: User, accessToken: string) => void,
  onAuthFailure?: (errorMessage?: string) => void
): () => void {
  let disposed = false;
  let redirectResolved = false;

  void checkRedirectResultOnce().then((res) => {
    redirectResolved = true;
    if (disposed) return;
    if (res.user && res.accessToken) {
      onAuthSuccess?.(res.user, res.accessToken);
      return;
    }
    if (res.error) {
      onAuthFailure?.(res.error.message);
      return;
    }
    if (!cachedAccessToken && !isSigningIn) {
      onAuthFailure?.();
    }
  });

  const unsub = onAuthStateChanged(auth, (user: User | null) => {
    if (disposed) return;
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
      return;
    }
    // Wait for redirect result before reporting signed-out on initial load
    if (!redirectResolved || isSigningIn) return;
    cachedAccessToken = null;
    onAuthFailure?.();
  });

  return () => {
    disposed = true;
    unsub();
  };
}

export async function signInWithGoogleDrive(): Promise<GoogleAuthSnapshot> {
  if (isAndroidNativeWebView()) {
    throw new Error(
      'নিরাপত্তার কারণে Android APK / ইন-অ্যাপ ব্রাউজারের ভেতরে Google লগইন বন্ধ থাকে। নিচের লিংক দিয়ে Chrome ব্রাউজারে খুলে লগইন করুন।'
    );
  }
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google Drive অ্যাক্সেস টোকেন পাওয়া যায়নি। আবার চেষ্টা করুন।');
    }
    cachedAccessToken = credential.accessToken;
    return {
      user: result.user,
      accessToken: cachedAccessToken,
    };
  } catch (err: unknown) {
    throw formatGoogleAuthError(err);
  } finally {
    isSigningIn = false;
  }
}

export async function signInWithGoogleDriveRedirect(): Promise<void> {
  if (isAndroidNativeWebView()) {
    throw new Error(
      'Android APK / ইন-অ্যাপ ব্রাউজারের ভেতরে Google লগইন বন্ধ থাকে। Chrome ব্রাউজারে খুলে চেষ্টা করুন।'
    );
  }
  if (isInsideIframe()) {
    throw new Error(
      'এই প্রিভিউ উইন্ডোর ভেতরে Redirect লগইন কাজ করে না। সরাসরি আলাদা ট্যাবে বা ব্রাউজারে খুলে চেষ্টা করুন।'
    );
  }
  isSigningIn = true;
  try {
    await signInWithRedirect(auth, provider);
  } catch (err: unknown) {
    isSigningIn = false;
    throw formatGoogleAuthError(err);
  }
}

export function getGoogleAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearGoogleAccessToken(): void {
  cachedAccessToken = null;
}

export async function signOutGoogleDrive(): Promise<void> {
  cachedAccessToken = null;
  await signOut(auth);
}

export function getCurrentGoogleUser(): User | null {
  return auth.currentUser;
}
