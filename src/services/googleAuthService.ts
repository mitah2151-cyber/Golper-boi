import { Capacitor } from '@capacitor/core';
import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const GOOGLE_DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
] as const;

export const WEB_APP_DRIVE_URL = 'https://mitah2151-cyber.github.io/Golper-boi/';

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

export interface GoogleAuthSnapshot {
  user: User | null;
  accessToken: string | null;
}

export function isAndroidNativeWebView(): boolean {
  return Capacitor.isNativePlatform();
}

export function initGoogleAuth(
  onAuthSuccess?: (user: User, accessToken: string) => void,
  onAuthFailure?: () => void
): () => void {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
}

export async function signInWithGoogleDrive(): Promise<GoogleAuthSnapshot> {
  if (isAndroidNativeWebView()) {
    throw new Error(
      'নিরাপত্তার কারণে Android APK-এর ভেতরে Google পপ-আপ লগইন বন্ধ থাকে। নিচের বাটনে চাপ দিয়ে Chrome ব্রাউজারে খুলে লগইন করুন।'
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
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new Error('সাইন-ইন বাতিল করা হয়েছে।');
    }
    if (code === 'auth/popup-blocked') {
      throw new Error('পপ-আপ ব্লক হয়েছে। ব্রাউজারে পপ-আপ চালু করে আবার চেষ্টা করুন।');
    }
    if (code === 'auth/operation-not-supported-in-this-environment') {
      throw new Error('এই ব্রাউজার/অ্যাপে পপ-আপ লগইন সাপোর্ট নেই। Chrome ব্রাউজারে খুলে চেষ্টা করুন।');
    }
    if (code === 'auth/unauthorized-domain') {
      throw new Error('এই ডোমেইনটি Google সাইন-ইনের জন্য অনুমোদিত নয়।');
    }
    throw err instanceof Error
      ? err
      : new Error('Google সাইন-ইন সম্পন্ন করা যায়নি।');
  } finally {
    isSigningIn = false;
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
