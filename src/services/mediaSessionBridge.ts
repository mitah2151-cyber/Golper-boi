import { Capacitor, type PluginListenerHandle, registerPlugin } from '@capacitor/core';

export interface NativeAudioEventPayload {
  eventType:
    | 'nativeTimeUpdate'
    | 'nativeState'
    | 'nativeTrackAdvanced'
    | 'nativeAudioEnded'
    | 'nativeAudioError';
  token: number;
  storyId: string;
  trackId: string;
  trackIndex: number;
  blockIndex: number;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  errorMsg?: string;
}

export interface NativePlayTrackOptions {
  uri: string;
  title: string;
  subtitle: string;
  storyId: string;
  trackId: string;
  trackIndex: number;
  blockIndex: number;
  token: number;
  seekMs?: number;
  rate?: number;
  volume?: number;
}

export interface NativeNextTrackOptions {
  uri: string;
  title: string;
  subtitle: string;
  storyId: string;
  trackId: string;
  trackIndex: number;
  blockIndex: number;
}

export interface NativePositionSnapshot {
  hasNativeTrack: boolean;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  token: number;
  storyId: string;
  trackId: string;
  trackIndex: number;
  blockIndex: number;
}

interface MediaControlPlugin {
  updatePlaybackState(options: {
    title: string;
    subtitle: string;
    isPlaying: boolean;
    keepForeground?: boolean;
  }): Promise<void>;
  stopNotification(): Promise<void>;
  requestNotificationPermission(): Promise<{ granted: boolean }>;
  playTrack(options: NativePlayTrackOptions): Promise<{ ok: boolean }>;
  pauseTrack(options?: { keepForeground?: boolean }): Promise<void>;
  resumeTrack(): Promise<void>;
  seekTo(options: { positionMs: number }): Promise<void>;
  setPlaybackRate(options: { rate: number }): Promise<void>;
  setVolume(options: { volume: number }): Promise<void>;
  setNextTrack(options: NativeNextTrackOptions): Promise<void>;
  setNextQueue(options: { tracks: NativeNextTrackOptions[] }): Promise<void>;
  getPosition(): Promise<NativePositionSnapshot>;
  addListener(
    eventName: 'mediaAction',
    listenerFunc: (data: { action: 'play' | 'pause' | 'next' | 'previous' | 'stop' }) => void
  ): Promise<PluginListenerHandle>;
  addListener(
    eventName: 'nativeAudioEvent',
    listenerFunc: (data: NativeAudioEventPayload) => void
  ): Promise<PluginListenerHandle>;
}

const MediaControl = registerPlugin<MediaControlPlugin>('MediaControl');

export function isNativeMediaAvailable(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export interface MediaControlHandlers {
  onPlay: () => void;
  onPause: () => void;
  onStop?: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeekBackward: () => void;
  onSeekForward: () => void;
}

export async function bindMediaSessionHandlers(
  handlers: MediaControlHandlers
): Promise<() => void> {
  if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler('play', handlers.onPlay);
      ms.setActionHandler('pause', handlers.onPause);
      ms.setActionHandler('stop', () => {
        if (handlers.onStop) handlers.onStop();
        else handlers.onPause();
      });
      ms.setActionHandler('nexttrack', handlers.onNext);
      ms.setActionHandler('previoustrack', handlers.onPrevious);
      ms.setActionHandler('seekbackward', handlers.onSeekBackward);
      ms.setActionHandler('seekforward', handlers.onSeekForward);
    } catch {
      // Ignore unsupported handlers in certain WebViews
    }
  }

  let nativeListener: PluginListenerHandle | null = null;
  if (Capacitor.isNativePlatform()) {
    try {
      nativeListener = await MediaControl.addListener(
        'mediaAction',
        ({ action }) => {
          if (action === 'play') handlers.onPlay();
          else if (action === 'pause') handlers.onPause();
          else if (action === 'stop') {
            if (handlers.onStop) handlers.onStop();
            else handlers.onPause();
          } else if (action === 'next') handlers.onNext();
          else if (action === 'previous') handlers.onPrevious();
        }
      );
    } catch {
      nativeListener = null;
    }
  }

  return () => {
    if (nativeListener) {
      void nativeListener.remove();
    }
  };
}

export async function bindNativeAudioEvents(
  handler: (event: NativeAudioEventPayload) => void
): Promise<() => void> {
  if (!isNativeMediaAvailable()) {
    return () => undefined;
  }
  let listener: PluginListenerHandle | null = null;
  try {
    listener = await MediaControl.addListener('nativeAudioEvent', handler);
  } catch {
    listener = null;
  }
  return () => {
    if (listener) {
      void listener.remove();
    }
  };
}

export async function requestNativeNotificationPermission(): Promise<boolean> {
  if (!isNativeMediaAvailable()) return true;
  try {
    const res = await MediaControl.requestNotificationPermission();
    return Boolean(res?.granted);
  } catch {
    return false;
  }
}

export async function nativePlayTrack(
  options: NativePlayTrackOptions
): Promise<boolean> {
  if (!isNativeMediaAvailable()) return false;
  try {
    const res = await MediaControl.playTrack(options);
    return Boolean(res?.ok);
  } catch {
    return false;
  }
}

export async function nativePauseTrack(keepForeground = false): Promise<void> {
  if (!isNativeMediaAvailable()) return;
  try {
    await MediaControl.pauseTrack({ keepForeground });
  } catch {
    // Ignore
  }
}

export async function nativeResumeTrack(): Promise<boolean> {
  if (!isNativeMediaAvailable()) return false;
  try {
    await MediaControl.resumeTrack();
    return true;
  } catch {
    return false;
  }
}

export async function nativeSeekTo(positionMs: number): Promise<void> {
  if (!isNativeMediaAvailable()) return;
  try {
    await MediaControl.seekTo({ positionMs: Math.max(0, Math.round(positionMs)) });
  } catch {
    // Ignore
  }
}

export async function nativeSetPlaybackRate(rate: number): Promise<void> {
  if (!isNativeMediaAvailable()) return;
  try {
    await MediaControl.setPlaybackRate({ rate });
  } catch {
    // Ignore
  }
}

export async function nativeSetVolume(volume: number): Promise<void> {
  if (!isNativeMediaAvailable()) return;
  try {
    await MediaControl.setVolume({ volume: Math.max(0, Math.min(1, volume)) });
  } catch {
    // Ignore
  }
}

export async function nativeSetNextTrack(
  options: NativeNextTrackOptions | null
): Promise<void> {
  if (!isNativeMediaAvailable()) return;
  try {
    await MediaControl.setNextTrack(
      options ?? {
        uri: '',
        title: '',
        subtitle: '',
        storyId: '',
        trackId: '',
        trackIndex: 0,
        blockIndex: 0,
      }
    );
  } catch {
    // Ignore
  }
}

export async function nativeSetNextQueue(
  tracks: NativeNextTrackOptions[]
): Promise<void> {
  if (!isNativeMediaAvailable()) return;
  try {
    await MediaControl.setNextQueue({ tracks });
  } catch {
    // Fallback to single-track API if older native binary is running
    await nativeSetNextTrack(tracks[0] ?? null);
  }
}

export async function nativeGetPosition(): Promise<NativePositionSnapshot | null> {
  if (!isNativeMediaAvailable()) return null;
  try {
    return await MediaControl.getPosition();
  } catch {
    return null;
  }
}

export async function updateLockScreenNotification(params: {
  title: string;
  subtitle: string;
  isPlaying: boolean;
  keepForeground?: boolean;
}): Promise<void> {
  if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: params.title,
        artist: params.subtitle,
        album: 'Golper Boi',
      });
      navigator.mediaSession.playbackState = params.isPlaying
        ? 'playing'
        : 'paused';
    } catch {
      // Ignore MediaMetadata errors
    }
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await MediaControl.updatePlaybackState(params);
    } catch {
      // Ignore if service not ready
    }
  }
}

export async function clearLockScreenNotification(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await MediaControl.stopNotification();
    } catch {
      // Ignore
    }
  }
}
