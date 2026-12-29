package com.madam.audiostudio;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.MediaPlayer;
import android.media.PlaybackParams;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

public class MediaPlaybackService extends Service {
    public static final String CHANNEL_ID = "madam_audio_playback";
    public static final int NOTIFICATION_ID = 4102;

    public static final String ACTION_UPDATE = "com.madam.audiostudio.UPDATE_NOTIFICATION";
    public static final String ACTION_STOP = "com.madam.audiostudio.STOP_NOTIFICATION";
    public static final String ACTION_BROADCAST_MEDIA = "com.madam.audiostudio.MEDIA_ACTION";
    public static final String ACTION_BROADCAST_EVENT = "com.madam.audiostudio.MEDIA_EVENT";

    public static final String ACTION_PLAY_NATIVE = "com.madam.audiostudio.PLAY_NATIVE";
    public static final String ACTION_PAUSE_NATIVE = "com.madam.audiostudio.PAUSE_NATIVE";
    public static final String ACTION_RESUME_NATIVE = "com.madam.audiostudio.RESUME_NATIVE";
    public static final String ACTION_SEEK_NATIVE = "com.madam.audiostudio.SEEK_NATIVE";
    public static final String ACTION_SET_RATE = "com.madam.audiostudio.SET_RATE";
    public static final String ACTION_SET_VOLUME = "com.madam.audiostudio.SET_VOLUME";
    public static final String ACTION_SET_NEXT_NATIVE = "com.madam.audiostudio.SET_NEXT_NATIVE";
    public static final String ACTION_SET_NEXT_QUEUE = "com.madam.audiostudio.SET_NEXT_QUEUE";
    public static final String EXTRA_NEXT_QUEUE_JSON = "nextQueueJson";

    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_SUBTITLE = "subtitle";
    public static final String EXTRA_IS_PLAYING = "isPlaying";
    public static final String EXTRA_KEEP_FOREGROUND = "keepForeground";
    public static final String EXTRA_MEDIA_CMD = "action";

    public static final String EXTRA_URI = "uri";
    public static final String EXTRA_SEEK_MS = "seekMs";
    public static final String EXTRA_RATE = "rate";
    public static final String EXTRA_VOLUME = "volume";
    public static final String EXTRA_TOKEN = "token";
    public static final String EXTRA_STORY_ID = "storyId";
    public static final String EXTRA_TRACK_ID = "trackId";
    public static final String EXTRA_TRACK_INDEX = "trackIndex";
    public static final String EXTRA_BLOCK_INDEX = "blockIndex";

    public static final String EXTRA_NEXT_URI = "nextUri";
    public static final String EXTRA_NEXT_TITLE = "nextTitle";
    public static final String EXTRA_NEXT_SUBTITLE = "nextSubtitle";
    public static final String EXTRA_NEXT_STORY_ID = "nextStoryId";
    public static final String EXTRA_NEXT_TRACK_ID = "nextTrackId";
    public static final String EXTRA_NEXT_TRACK_INDEX = "nextTrackIndex";
    public static final String EXTRA_NEXT_BLOCK_INDEX = "nextBlockIndex";

    public static final String EXTRA_EVENT_TYPE = "eventType";
    public static final String EXTRA_POSITION_MS = "positionMs";
    public static final String EXTRA_DURATION_MS = "durationMs";
    public static final String EXTRA_ERROR_MSG = "errorMsg";

    // Volatile snapshots readable instantaneously by MediaControlPlugin.getPosition()
    public static volatile boolean sHasNativeTrack = false;
    public static volatile boolean sIsPlaying = false;
    public static volatile long sPositionMs = 0L;
    public static volatile long sDurationMs = 0L;
    public static volatile int sToken = 0;
    public static volatile int sTrackIndex = 0;
    public static volatile int sBlockIndex = 0;
    public static volatile String sStoryId = "";
    public static volatile String sTrackId = "";

    private MediaSession mediaSession;
    private PowerManager.WakeLock wakeLock;
    private AudioManager audioManager;
    private AudioFocusRequest audioFocusRequest;
    private boolean hasAudioFocus = false;
    private boolean resumeOnFocusGain = false;

    private MediaPlayer mediaPlayer;
    private boolean isPrepared = false;
    private boolean hasNativeTrack = false;
    private int pendingSeekMs = 0;
    private float currentRate = 1.0f;
    private float currentVolume = 1.0f;
    private int currentToken = 0;
    private String currentStoryId = "";
    private String currentTrackId = "";
    private int currentTrackIndex = 0;
    private int currentBlockIndex = 0;
    private String currentUri = null;

    // In-process service instance so queue updates bypass Android 8+ background startService limits
    public static volatile MediaPlaybackService sInstance = null;

    public static final class QueuedTrack {
        public final String uri;
        public final String title;
        public final String subtitle;
        public final String storyId;
        public final String trackId;
        public final int trackIndex;
        public final int blockIndex;

        public QueuedTrack(
                String uri,
                String title,
                String subtitle,
                String storyId,
                String trackId,
                int trackIndex,
                int blockIndex
        ) {
            this.uri = uri != null ? uri : "";
            this.title = title != null ? title : "";
            this.subtitle = subtitle != null ? subtitle : "";
            this.storyId = storyId != null ? storyId : "";
            this.trackId = trackId != null ? trackId : "";
            this.trackIndex = trackIndex;
            this.blockIndex = blockIndex;
        }
    }

    // Pre-queued upcoming cached blocks (across current + following episodes) so screen-off
    // progression continues natively even when WebView JS is completely frozen by Doze.
    private final List<QueuedTrack> queuedTracks = new ArrayList<>();

    public static boolean updateNextQueueDirect(List<QueuedTrack> items) {
        MediaPlaybackService instance = sInstance;
        if (instance == null) return false;
        instance.replaceQueuedTracks(items);
        return true;
    }

    public static boolean setSingleNextDirect(QueuedTrack item) {
        MediaPlaybackService instance = sInstance;
        if (instance == null) return false;
        List<QueuedTrack> list = new ArrayList<>();
        if (item != null && !item.uri.isEmpty()) {
            list.add(item);
        }
        instance.replaceQueuedTracks(list);
        return true;
    }

    private void replaceQueuedTracks(List<QueuedTrack> items) {
        synchronized (queuedTracks) {
            queuedTracks.clear();
            if (items != null) {
                for (QueuedTrack item : items) {
                    if (item != null && !item.uri.isEmpty()) {
                        queuedTracks.add(item);
                    }
                }
            }
        }
    }

    private void clearQueuedTracks() {
        synchronized (queuedTracks) {
            queuedTracks.clear();
        }
    }

    private boolean hasQueuedTrack() {
        synchronized (queuedTracks) {
            return !queuedTracks.isEmpty();
        }
    }

    private QueuedTrack pollQueuedTrack() {
        synchronized (queuedTracks) {
            return queuedTracks.isEmpty() ? null : queuedTracks.remove(0);
        }
    }

    private String currentTitle = "Golper Boi";
    private String currentSubtitle = "অডিও ড্রামা";
    private boolean currentIsPlaying = false;
    private boolean isForegroundActive = false;

    private final Handler tickerHandler = new Handler(Looper.getMainLooper());
    private final Runnable tickerRunnable = new Runnable() {
        @Override
        public void run() {
            if (hasNativeTrack && mediaPlayer != null && isPrepared && currentIsPlaying) {
                try {
                    long pos = Math.max(0L, mediaPlayer.getCurrentPosition());
                    long dur = Math.max(0L, mediaPlayer.getDuration());
                    sPositionMs = pos;
                    sDurationMs = dur;
                    updateSessionState(pos, dur);
                    broadcastEvent("nativeTimeUpdate", pos, dur, null);
                } catch (Exception ignored) {
                    // Player might be transitioning
                }
                tickerHandler.postDelayed(this, 1000L);
            }
        }
    };

    private BroadcastReceiver noisyReceiver;

    private final AudioManager.OnAudioFocusChangeListener audioFocusListener = focusChange -> {
        switch (focusChange) {
            case AudioManager.AUDIOFOCUS_LOSS:
                resumeOnFocusGain = false;
                hasAudioFocus = false;
                if (hasNativeTrack && currentIsPlaying) {
                    pauseNativeInternal(false);
                } else if (currentIsPlaying) {
                    dispatchMediaAction("pause");
                }
                break;
            case AudioManager.AUDIOFOCUS_LOSS_TRANSIENT:
                if (hasNativeTrack && currentIsPlaying) {
                    resumeOnFocusGain = true;
                    pauseNativeInternal(false);
                } else if (currentIsPlaying) {
                    resumeOnFocusGain = true;
                    dispatchMediaAction("pause");
                }
                break;
            case AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK:
                if (mediaPlayer != null && isPrepared) {
                    try {
                        float duckVol = Math.min(currentVolume, 0.25f);
                        mediaPlayer.setVolume(duckVol, duckVol);
                    } catch (Exception ignored) {
                        // Ignore
                    }
                }
                break;
            case AudioManager.AUDIOFOCUS_GAIN:
                hasAudioFocus = true;
                if (mediaPlayer != null && isPrepared) {
                    try {
                        mediaPlayer.setVolume(currentVolume, currentVolume);
                    } catch (Exception ignored) {
                        // Ignore
                    }
                }
                if (resumeOnFocusGain) {
                    resumeOnFocusGain = false;
                    if (hasNativeTrack) {
                        resumeNativeInternal();
                    } else {
                        dispatchMediaAction("play");
                    }
                }
                break;
            default:
                break;
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        sInstance = this;
        createNotificationChannel();
        initMediaSession();
        audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "GolperBoi::PlaybackWakeLock");
            wakeLock.setReferenceCounted(false);
        }

        noisyReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent != null && AudioManager.ACTION_AUDIO_BECOMING_NOISY.equals(intent.getAction())) {
                    if (hasNativeTrack && currentIsPlaying) {
                        pauseNativeInternal(false);
                    } else if (currentIsPlaying) {
                        dispatchMediaAction("pause");
                    }
                }
            }
        };
        IntentFilter noisyFilter = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(noisyReceiver, noisyFilter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(noisyReceiver, noisyFilter);
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "অডিও প্লেব্যাক নিয়ন্ত্রণ",
                    NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("গল্প চলার সময় লক-স্ক্রিন ও নোটিফিকেশন কন্ট্রোল");
            channel.setShowBadge(false);
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private void initMediaSession() {
        mediaSession = new MediaSession(this, "GolperBoiAudioSession");
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() {
                if (hasNativeTrack) {
                    resumeNativeInternal();
                } else {
                    dispatchMediaAction("play");
                }
            }

            @Override
            public void onPause() {
                if (hasNativeTrack) {
                    pauseNativeInternal(false);
                } else {
                    dispatchMediaAction("pause");
                }
            }

            @Override
            public void onSeekTo(long pos) {
                if (hasNativeTrack) {
                    seekNativeInternal((int) Math.max(0L, pos));
                }
            }

            @Override
            public void onStop() {
                handleStopAndClear();
            }

            @Override
            public void onSkipToNext() {
                if (hasNativeTrack && hasQueuedTrack()) {
                    advanceToQueuedNativeTrack();
                } else {
                    dispatchMediaAction("next");
                }
            }

            @Override
            public void onSkipToPrevious() {
                dispatchMediaAction("previous");
            }
        });
        mediaSession.setActive(true);
    }

    private boolean requestAudioFocus() {
        if (audioManager == null) return true;
        if (hasAudioFocus) return true;
        int result;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            if (audioFocusRequest == null) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build();
                audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                        .setAudioAttributes(attrs)
                        .setWillPauseWhenDucked(false)
                        .setOnAudioFocusChangeListener(audioFocusListener, tickerHandler)
                        .build();
            }
            result = audioManager.requestAudioFocus(audioFocusRequest);
        } else {
            result = audioManager.requestAudioFocus(
                    audioFocusListener,
                    AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN
            );
        }
        hasAudioFocus = (result == AudioManager.AUDIOFOCUS_REQUEST_GRANTED);
        return hasAudioFocus;
    }

    private void abandonAudioFocus() {
        if (audioManager == null || !hasAudioFocus) return;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                if (audioFocusRequest != null) {
                    audioManager.abandonAudioFocusRequest(audioFocusRequest);
                }
            } else {
                audioManager.abandonAudioFocus(audioFocusListener);
            }
        } catch (Exception ignored) {
            // Ignore
        }
        hasAudioFocus = false;
    }

    private void dispatchMediaAction(String cmd) {
        Intent broadcast = new Intent(ACTION_BROADCAST_MEDIA);
        broadcast.setPackage(getPackageName());
        broadcast.putExtra(EXTRA_MEDIA_CMD, cmd);
        sendBroadcast(broadcast);
    }

    private void broadcastEvent(String eventType, long posMs, long durMs, String errorMsg) {
        Intent broadcast = new Intent(ACTION_BROADCAST_EVENT);
        broadcast.setPackage(getPackageName());
        broadcast.putExtra(EXTRA_EVENT_TYPE, eventType);
        broadcast.putExtra(EXTRA_TOKEN, currentToken);
        broadcast.putExtra(EXTRA_STORY_ID, currentStoryId);
        broadcast.putExtra(EXTRA_TRACK_ID, currentTrackId);
        broadcast.putExtra(EXTRA_TRACK_INDEX, currentTrackIndex);
        broadcast.putExtra(EXTRA_BLOCK_INDEX, currentBlockIndex);
        broadcast.putExtra(EXTRA_IS_PLAYING, currentIsPlaying);
        broadcast.putExtra(EXTRA_POSITION_MS, posMs);
        broadcast.putExtra(EXTRA_DURATION_MS, durMs);
        if (errorMsg != null) {
            broadcast.putExtra(EXTRA_ERROR_MSG, errorMsg);
        }
        sendBroadcast(broadcast);
    }

    private void syncStaticSnapshot() {
        sHasNativeTrack = hasNativeTrack;
        sIsPlaying = currentIsPlaying;
        sToken = currentToken;
        sStoryId = currentStoryId != null ? currentStoryId : "";
        sTrackId = currentTrackId != null ? currentTrackId : "";
        sTrackIndex = currentTrackIndex;
        sBlockIndex = currentBlockIndex;
    }

    private void promoteToForeground(Notification notification) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(
                        NOTIFICATION_ID,
                        notification,
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                );
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
            isForegroundActive = true;
        } catch (Exception ignored) {
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.notify(NOTIFICATION_ID, notification);
            }
        }
    }

    private void updateNotificationOnly(Notification notification) {
        if (isForegroundActive && currentIsPlaying) {
            promoteToForeground(notification);
        } else {
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.notify(NOTIFICATION_ID, notification);
            }
        }
    }

    private void releaseMediaPlayer() {
        tickerHandler.removeCallbacks(tickerRunnable);
        isPrepared = false;
        if (mediaPlayer != null) {
            try {
                mediaPlayer.setOnPreparedListener(null);
                mediaPlayer.setOnCompletionListener(null);
                mediaPlayer.setOnErrorListener(null);
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.stop();
                }
            } catch (Exception ignored) {
                // Ignore
            }
            try {
                mediaPlayer.release();
            } catch (Exception ignored) {
                // Ignore
            }
            mediaPlayer = null;
        }
    }

    private void setDataSourceSmart(MediaPlayer mp, String uriStr) throws IOException {
        if (uriStr.startsWith("file://")) {
            String path = Uri.parse(uriStr).getPath();
            if (path == null || path.isEmpty()) {
                throw new IOException("Invalid file URI path");
            }
            File file = new File(path);
            if (!file.exists()) {
                throw new IOException("Audio file not found: " + path);
            }
            try (FileInputStream fis = new FileInputStream(file)) {
                mp.setDataSource(fis.getFD());
            }
        } else if (uriStr.startsWith("/")) {
            File file = new File(uriStr);
            if (!file.exists()) {
                throw new IOException("Audio file not found: " + uriStr);
            }
            try (FileInputStream fis = new FileInputStream(file)) {
                mp.setDataSource(fis.getFD());
            }
        } else {
            mp.setDataSource(getApplicationContext(), Uri.parse(uriStr));
        }
    }

    private void applyPlaybackRateSafe(MediaPlayer mp, float rate) {
        if (mp == null || !isPrepared) return;
        float clamped = Math.max(0.5f, Math.min(2.5f, rate));
        try {
            PlaybackParams params = mp.getPlaybackParams();
            if (params == null) {
                params = new PlaybackParams();
            }
            params.setSpeed(clamped);
            mp.setPlaybackParams(params);
        } catch (Exception ignored) {
            // Device OEM may ignore unsupported playback speed
        }
    }

    private void startNativeSource(String uriStr, int seekMs) {
        releaseMediaPlayer();
        if (uriStr == null || uriStr.isEmpty()) {
            currentIsPlaying = false;
            hasNativeTrack = false;
            syncStaticSnapshot();
            broadcastEvent("nativeAudioError", 0L, 0L, "Missing audio URI");
            return;
        }

        currentUri = uriStr;
        pendingSeekMs = Math.max(0, seekMs);
        hasNativeTrack = true;
        currentIsPlaying = true;
        sPositionMs = pendingSeekMs;
        sDurationMs = 0L;
        syncStaticSnapshot();
        syncWakeLock(true);
        requestAudioFocus();
        promoteToForeground(buildNotification());
        updateSessionState(pendingSeekMs, 0L);
        GolperBoiWidgetProvider.saveStateAndUpdate(this, currentTitle, currentSubtitle, true);

        MediaPlayer mp = new MediaPlayer();
        mediaPlayer = mp;
        mp.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
        mp.setAudioAttributes(
                new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build()
        );
        mp.setVolume(currentVolume, currentVolume);

        mp.setOnPreparedListener(preparedPlayer -> {
            if (mediaPlayer != preparedPlayer) return;
            isPrepared = true;
            long dur = 0L;
            try {
                dur = Math.max(0L, preparedPlayer.getDuration());
            } catch (Exception ignored) {
                dur = 0L;
            }
            sDurationMs = dur;

            if (pendingSeekMs > 0) {
                int clampedSeek = dur > 0 ? (int) Math.min(pendingSeekMs, Math.max(0L, dur - 250L)) : pendingSeekMs;
                if (clampedSeek > 0) {
                    try {
                        preparedPlayer.seekTo(clampedSeek);
                        sPositionMs = clampedSeek;
                    } catch (Exception ignored) {
                        // Ignore seek error
                    }
                }
            } else {
                sPositionMs = 0L;
            }
            pendingSeekMs = 0;

            if (currentIsPlaying) {
                try {
                    preparedPlayer.start();
                } catch (Exception e) {
                    broadcastEvent("nativeAudioError", sPositionMs, dur, e.getMessage());
                    return;
                }
                if (Math.abs(currentRate - 1.0f) > 0.01f) {
                    applyPlaybackRateSafe(preparedPlayer, currentRate);
                }
                updateSessionState(sPositionMs, dur);
                updateNotificationOnly(buildNotification());
                broadcastEvent("nativeState", sPositionMs, dur, null);
                tickerHandler.removeCallbacks(tickerRunnable);
                tickerHandler.post(tickerRunnable);
            } else {
                updateSessionState(sPositionMs, dur);
                broadcastEvent("nativeState", sPositionMs, dur, null);
            }
        });

        mp.setOnCompletionListener(completedPlayer -> {
            if (mediaPlayer != completedPlayer) return;
            tickerHandler.removeCallbacks(tickerRunnable);
            long dur = sDurationMs;
            sPositionMs = dur;

            if (hasQueuedTrack()) {
                // Keep WakeLock and foreground alive continuously while transitioning tracks
                syncWakeLock(true);
                advanceToQueuedNativeTrack();
            } else {
                // Keep foreground + wakelock active so JS can fetch/play the next block seamlessly
                syncWakeLock(true);
                currentIsPlaying = false;
                syncStaticSnapshot();
                GolperBoiWidgetProvider.saveStateAndUpdate(this, currentTitle, currentSubtitle, false);
                broadcastEvent("nativeAudioEnded", dur, dur, null);
            }
        });

        mp.setOnErrorListener((errorPlayer, what, extra) -> {
            if (mediaPlayer != errorPlayer) return true;
            tickerHandler.removeCallbacks(tickerRunnable);
            isPrepared = false;
            if (hasQueuedTrack()) {
                syncWakeLock(true);
                advanceToQueuedNativeTrack();
                return true;
            }
            currentIsPlaying = false;
            syncStaticSnapshot();
            releaseWakeLock();
            broadcastEvent("nativeAudioError", sPositionMs, sDurationMs, "MediaPlayer error " + what + "/" + extra);
            return true;
        });

        try {
            setDataSourceSmart(mp, uriStr);
            mp.prepareAsync();
        } catch (Exception e) {
            releaseMediaPlayer();
            if (hasQueuedTrack()) {
                syncWakeLock(true);
                advanceToQueuedNativeTrack();
                return;
            }
            currentIsPlaying = false;
            hasNativeTrack = false;
            syncStaticSnapshot();
            releaseWakeLock();
            broadcastEvent("nativeAudioError", 0L, 0L, e.getMessage());
        }
    }

    private void advanceToQueuedNativeTrack() {
        QueuedTrack next = pollQueuedTrack();
        if (next == null || next.uri.isEmpty()) return;

        currentUri = next.uri;
        if (!next.title.isEmpty()) currentTitle = next.title;
        if (!next.subtitle.isEmpty()) currentSubtitle = next.subtitle;
        currentStoryId = !next.storyId.isEmpty() ? next.storyId : currentStoryId;
        currentTrackId = !next.trackId.isEmpty() ? next.trackId : currentTrackId;
        currentTrackIndex = next.trackIndex;
        currentBlockIndex = next.blockIndex;
        currentIsPlaying = true;
        hasNativeTrack = true;

        syncWakeLock(true);
        syncStaticSnapshot();
        broadcastEvent("nativeTrackAdvanced", 0L, 0L, null);
        startNativeSource(next.uri, 0);
    }

    private void pauseNativeInternal(boolean keepForeground) {
        tickerHandler.removeCallbacks(tickerRunnable);
        long pos = sPositionMs;
        long dur = sDurationMs;
        if (mediaPlayer != null && isPrepared) {
            try {
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.pause();
                }
                pos = Math.max(0L, mediaPlayer.getCurrentPosition());
                dur = Math.max(0L, mediaPlayer.getDuration());
            } catch (Exception ignored) {
                // Ignore
            }
        }
        currentIsPlaying = false;
        sPositionMs = pos;
        sDurationMs = dur;
        syncStaticSnapshot();
        releaseWakeLock();
        updateSessionState(pos, dur);

        Notification notification = buildNotification();
        if (keepForeground) {
            promoteToForeground(notification);
        } else {
            if (isForegroundActive) {
                stopForeground(STOP_FOREGROUND_DETACH);
                isForegroundActive = false;
            }
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.notify(NOTIFICATION_ID, notification);
            }
        }
        GolperBoiWidgetProvider.saveStateAndUpdate(this, currentTitle, currentSubtitle, false);
        broadcastEvent("nativeState", pos, dur, null);
    }

    private void resumeNativeInternal() {
        if (!hasNativeTrack) return;
        if (mediaPlayer == null || !isPrepared) {
            if (currentUri != null && !currentUri.isEmpty()) {
                startNativeSource(currentUri, (int) sPositionMs);
            }
            return;
        }
        requestAudioFocus();
        currentIsPlaying = true;
        syncStaticSnapshot();
        syncWakeLock(true);
        promoteToForeground(buildNotification());
        GolperBoiWidgetProvider.saveStateAndUpdate(this, currentTitle, currentSubtitle, true);
        try {
            mediaPlayer.setVolume(currentVolume, currentVolume);
            mediaPlayer.start();
            if (Math.abs(currentRate - 1.0f) > 0.01f) {
                applyPlaybackRateSafe(mediaPlayer, currentRate);
            }
            long pos = Math.max(0L, mediaPlayer.getCurrentPosition());
            long dur = Math.max(0L, mediaPlayer.getDuration());
            sPositionMs = pos;
            sDurationMs = dur;
            updateSessionState(pos, dur);
            broadcastEvent("nativeState", pos, dur, null);
            tickerHandler.removeCallbacks(tickerRunnable);
            tickerHandler.post(tickerRunnable);
        } catch (Exception e) {
            if (currentUri != null && !currentUri.isEmpty()) {
                startNativeSource(currentUri, (int) sPositionMs);
            } else {
                broadcastEvent("nativeAudioError", sPositionMs, sDurationMs, e.getMessage());
            }
        }
    }

    private void seekNativeInternal(int seekMs) {
        if (!hasNativeTrack || mediaPlayer == null || !isPrepared) {
            pendingSeekMs = Math.max(0, seekMs);
            sPositionMs = pendingSeekMs;
            return;
        }
        try {
            long dur = Math.max(0L, mediaPlayer.getDuration());
            int clamped = dur > 0 ? (int) Math.max(0L, Math.min(dur, seekMs)) : Math.max(0, seekMs);
            mediaPlayer.seekTo(clamped);
            sPositionMs = clamped;
            sDurationMs = dur;
            updateSessionState(clamped, dur);
            broadcastEvent("nativeTimeUpdate", clamped, dur, null);
        } catch (Exception ignored) {
            // Ignore
        }
    }

    private void handleStopAndClear() {
        currentIsPlaying = false;
        hasNativeTrack = false;
        resumeOnFocusGain = false;
        clearQueuedTracks();
        currentUri = null;
        releaseMediaPlayer();
        abandonAudioFocus();
        syncStaticSnapshot();
        GolperBoiWidgetProvider.saveStateAndUpdate(this, currentTitle, currentSubtitle, false);
        dispatchMediaAction("stop");
        releaseWakeLock();
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null) {
            manager.cancel(NOTIFICATION_ID);
        }
        stopForeground(STOP_FOREGROUND_REMOVE);
        isForegroundActive = false;
        stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        // Keep foreground audio playing if user swipes app from recents while actively listening
        if (!currentIsPlaying) {
            handleStopAndClear();
        }
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            return currentIsPlaying ? START_STICKY : START_NOT_STICKY;
        }
        String action = intent.getAction();
        if (ACTION_STOP.equals(action)) {
            handleStopAndClear();
            return START_NOT_STICKY;
        }

        if (ACTION_PLAY_NATIVE.equals(action)) {
            String uri = intent.getStringExtra(EXTRA_URI);
            String title = intent.getStringExtra(EXTRA_TITLE);
            String subtitle = intent.getStringExtra(EXTRA_SUBTITLE);
            if (title != null && !title.isEmpty()) currentTitle = title;
            if (subtitle != null && !subtitle.isEmpty()) currentSubtitle = subtitle;
            currentToken = intent.getIntExtra(EXTRA_TOKEN, currentToken);
            currentStoryId = intent.getStringExtra(EXTRA_STORY_ID);
            currentTrackId = intent.getStringExtra(EXTRA_TRACK_ID);
            currentTrackIndex = intent.getIntExtra(EXTRA_TRACK_INDEX, 0);
            currentBlockIndex = intent.getIntExtra(EXTRA_BLOCK_INDEX, 0);
            currentRate = intent.getFloatExtra(EXTRA_RATE, currentRate);
            currentVolume = Math.max(0f, Math.min(1f, intent.getFloatExtra(EXTRA_VOLUME, currentVolume)));
            int seekMs = intent.getIntExtra(EXTRA_SEEK_MS, 0);
            clearQueuedTracks();
            startNativeSource(uri, seekMs);
            return START_STICKY;
        }

        if (ACTION_PAUSE_NATIVE.equals(action)) {
            boolean keepFg = intent.getBooleanExtra(EXTRA_KEEP_FOREGROUND, false);
            pauseNativeInternal(keepFg);
            return START_NOT_STICKY;
        }

        if (ACTION_RESUME_NATIVE.equals(action)) {
            resumeNativeInternal();
            return START_STICKY;
        }

        if (ACTION_SEEK_NATIVE.equals(action)) {
            int seekMs = intent.getIntExtra(EXTRA_SEEK_MS, 0);
            seekNativeInternal(seekMs);
            return currentIsPlaying ? START_STICKY : START_NOT_STICKY;
        }

        if (ACTION_SET_RATE.equals(action)) {
            currentRate = intent.getFloatExtra(EXTRA_RATE, 1.0f);
            if (mediaPlayer != null && isPrepared && currentIsPlaying) {
                applyPlaybackRateSafe(mediaPlayer, currentRate);
                updateSessionState(sPositionMs, sDurationMs);
            }
            return currentIsPlaying ? START_STICKY : START_NOT_STICKY;
        }

        if (ACTION_SET_VOLUME.equals(action)) {
            currentVolume = Math.max(0f, Math.min(1f, intent.getFloatExtra(EXTRA_VOLUME, 1.0f)));
            if (mediaPlayer != null && isPrepared) {
                try {
                    mediaPlayer.setVolume(currentVolume, currentVolume);
                } catch (Exception ignored) {
                    // Ignore
                }
            }
            return currentIsPlaying ? START_STICKY : START_NOT_STICKY;
        }

        if (ACTION_SET_NEXT_NATIVE.equals(action)) {
            String uri = intent.getStringExtra(EXTRA_NEXT_URI);
            List<QueuedTrack> list = new ArrayList<>();
            if (uri != null && !uri.isEmpty()) {
                list.add(new QueuedTrack(
                        uri,
                        intent.getStringExtra(EXTRA_NEXT_TITLE),
                        intent.getStringExtra(EXTRA_NEXT_SUBTITLE),
                        intent.getStringExtra(EXTRA_NEXT_STORY_ID),
                        intent.getStringExtra(EXTRA_NEXT_TRACK_ID),
                        intent.getIntExtra(EXTRA_NEXT_TRACK_INDEX, 0),
                        intent.getIntExtra(EXTRA_NEXT_BLOCK_INDEX, 0)
                ));
            }
            replaceQueuedTracks(list);
            return currentIsPlaying ? START_STICKY : START_NOT_STICKY;
        }

        if (ACTION_SET_NEXT_QUEUE.equals(action)) {
            String rawJson = intent.getStringExtra(EXTRA_NEXT_QUEUE_JSON);
            List<QueuedTrack> list = new ArrayList<>();
            if (rawJson != null && !rawJson.isEmpty()) {
                try {
                    JSONArray arr = new JSONArray(rawJson);
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject obj = arr.optJSONObject(i);
                        if (obj == null) continue;
                        String uri = obj.optString("uri", "");
                        if (uri.isEmpty()) continue;
                        list.add(new QueuedTrack(
                                uri,
                                obj.optString("title", ""),
                                obj.optString("subtitle", ""),
                                obj.optString("storyId", ""),
                                obj.optString("trackId", ""),
                                obj.optInt("trackIndex", 0),
                                obj.optInt("blockIndex", 0)
                        ));
                    }
                } catch (Exception ignored) {
                    // Ignore malformed queue payload
                }
            }
            replaceQueuedTracks(list);
            return currentIsPlaying ? START_STICKY : START_NOT_STICKY;
        }

        if (ACTION_BROADCAST_MEDIA.equals(action)) {
            String cmd = intent.getStringExtra(EXTRA_MEDIA_CMD);
            if ("stop".equals(cmd)) {
                handleStopAndClear();
            } else if ("pause".equals(cmd) && hasNativeTrack) {
                pauseNativeInternal(false);
            } else if ("play".equals(cmd) && hasNativeTrack) {
                resumeNativeInternal();
            } else if ("next".equals(cmd) && hasNativeTrack && hasQueuedTrack()) {
                advanceToQueuedNativeTrack();
            } else if (cmd != null) {
                dispatchMediaAction(cmd);
            }
            return currentIsPlaying ? START_STICKY : START_NOT_STICKY;
        }

        // ACTION_UPDATE (WebView audio / Device TTS / metadata sync)
        String title = intent.getStringExtra(EXTRA_TITLE);
        String subtitle = intent.getStringExtra(EXTRA_SUBTITLE);
        boolean isPlaying = intent.getBooleanExtra(EXTRA_IS_PLAYING, false);
        boolean keepForeground = intent.getBooleanExtra(EXTRA_KEEP_FOREGROUND, false);

        if (title != null && !title.isEmpty()) currentTitle = title;
        if (subtitle != null && !subtitle.isEmpty()) currentSubtitle = subtitle;
        currentIsPlaying = isPlaying;
        syncStaticSnapshot();

        updateSessionState(sPositionMs, sDurationMs);
        syncWakeLock(currentIsPlaying || keepForeground);
        GolperBoiWidgetProvider.saveStateAndUpdate(this, currentTitle, currentSubtitle, currentIsPlaying);

        Notification notification = buildNotification();
        if (currentIsPlaying || keepForeground) {
            promoteToForeground(notification);
        } else {
            if (isForegroundActive) {
                stopForeground(STOP_FOREGROUND_DETACH);
                isForegroundActive = false;
            }
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.notify(NOTIFICATION_ID, notification);
            }
        }
        return (currentIsPlaying || keepForeground) ? START_STICKY : START_NOT_STICKY;
    }

    private void updateSessionState(long posMs, long durMs) {
        if (mediaSession == null) return;
        MediaMetadata.Builder metaBuilder = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, currentTitle)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, currentSubtitle)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, "Golper Boi");
        if (durMs > 0) {
            metaBuilder.putLong(MediaMetadata.METADATA_KEY_DURATION, durMs);
        }
        mediaSession.setMetadata(metaBuilder.build());

        long actions = PlaybackState.ACTION_PLAY
                | PlaybackState.ACTION_PAUSE
                | PlaybackState.ACTION_STOP
                | PlaybackState.ACTION_SKIP_TO_NEXT
                | PlaybackState.ACTION_SKIP_TO_PREVIOUS
                | PlaybackState.ACTION_SEEK_TO;
        PlaybackState state = new PlaybackState.Builder()
                .setActions(actions)
                .setState(
                        currentIsPlaying ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                        posMs >= 0 ? posMs : PlaybackState.PLAYBACK_POSITION_UNKNOWN,
                        currentIsPlaying ? currentRate : 0.0f
                )
                .build();
        mediaSession.setPlaybackState(state);
    }

    private PendingIntent makeActionPendingIntent(String cmd, int requestCode) {
        Intent intent = new Intent(this, MediaPlaybackService.class);
        intent.setAction(ACTION_BROADCAST_MEDIA);
        intent.putExtra(EXTRA_MEDIA_CMD, cmd);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getService(this, requestCode, intent, flags);
    }

    private PendingIntent makeStopPendingIntent(int requestCode) {
        Intent intent = new Intent(this, MediaPlaybackService.class);
        intent.setAction(ACTION_STOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getService(this, requestCode, intent, flags);
    }

    private Notification buildNotification() {
        Intent launchIntent = new Intent(this, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
                this,
                0,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        PendingIntent prevIntent = makeActionPendingIntent("previous", 10);
        PendingIntent toggleIntent = makeActionPendingIntent(currentIsPlaying ? "pause" : "play", 11);
        PendingIntent nextIntent = makeActionPendingIntent("next", 12);
        PendingIntent stopIntent = makeStopPendingIntent(13);
        PendingIntent deleteIntent = makeStopPendingIntent(14);

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);

        builder.setSmallIcon(R.drawable.ic_stat_audio)
                .setContentTitle(currentTitle)
                .setContentText(currentSubtitle)
                .setContentIntent(contentIntent)
                .setDeleteIntent(deleteIntent)
                .setOngoing(currentIsPlaying)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .addAction(
                        new Notification.Action.Builder(
                                android.R.drawable.ic_media_previous,
                                "আগের",
                                prevIntent
                        ).build()
                )
                .addAction(
                        new Notification.Action.Builder(
                                currentIsPlaying
                                        ? android.R.drawable.ic_media_pause
                                        : android.R.drawable.ic_media_play,
                                currentIsPlaying ? "বিরতি" : "চালু",
                                toggleIntent
                        ).build()
                )
                .addAction(
                        new Notification.Action.Builder(
                                android.R.drawable.ic_media_next,
                                "পরের",
                                nextIntent
                        ).build()
                )
                .addAction(
                        new Notification.Action.Builder(
                                android.R.drawable.ic_menu_close_clear_cancel,
                                "বন্ধ",
                                stopIntent
                        ).build()
                )
                .setStyle(
                        new Notification.MediaStyle()
                                .setMediaSession(mediaSession.getSessionToken())
                                .setShowActionsInCompactView(1, 2, 3)
                );

        return builder.build();
    }

    private void syncWakeLock(boolean playing) {
        if (wakeLock == null) return;
        if (playing) {
            if (wakeLock.isHeld()) {
                wakeLock.release();
            }
            wakeLock.acquire(4 * 60 * 60 * 1000L);
        } else if (wakeLock.isHeld()) {
            wakeLock.release();
        }
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
    }

    @Override
    public void onDestroy() {
        tickerHandler.removeCallbacks(tickerRunnable);
        releaseMediaPlayer();
        abandonAudioFocus();
        if (noisyReceiver != null) {
            try {
                unregisterReceiver(noisyReceiver);
            } catch (IllegalArgumentException ignored) {
                // Already unregistered
            }
            noisyReceiver = null;
        }
        releaseWakeLock();
        hasNativeTrack = false;
        currentIsPlaying = false;
        syncStaticSnapshot();
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null) {
            manager.cancel(NOTIFICATION_ID);
        }
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
            mediaSession = null;
        }
        if (sInstance == this) {
            sInstance = null;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
