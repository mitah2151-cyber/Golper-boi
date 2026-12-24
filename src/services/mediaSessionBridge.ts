import { Capacitor, type PluginListenerHandle, registerPlugin } from '@capacitor/core';

interface MediaControlPlugin {
  updatePlaybackState(options: {
    title: string;
    subtitle: string;
    isPlaying: boolean;
  }): Promise<void>;
  stopNotification(): Promise<void>;
  addListener(
    eventName: 'mediaAction',
    listenerFunc: (data: { action: 'play' | 'pause' | 'next' | 'previous' | 'stop' }) => void
  ): Promise<PluginListenerHandle>;
}

const MediaControl = registerPlugin<MediaControlPlugin>('MediaControl');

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

export async function updateLockScreenNotification(params: {
  title: string;
  subtitle: string;
  isPlaying: boolean;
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
