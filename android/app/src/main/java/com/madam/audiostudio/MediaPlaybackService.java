package com.madam.audiostudio;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

public class MediaPlaybackService extends Service {
    public static final String CHANNEL_ID = "madam_audio_playback";
    public static final int NOTIFICATION_ID = 4102;

    public static final String ACTION_UPDATE = "com.madam.audiostudio.UPDATE_NOTIFICATION";
    public static final String ACTION_STOP = "com.madam.audiostudio.STOP_NOTIFICATION";
    public static final String ACTION_BROADCAST_MEDIA = "com.madam.audiostudio.MEDIA_ACTION";

    public static final String EXTRA_TITLE = "title";
    public static final String EXTRA_SUBTITLE = "subtitle";
    public static final String EXTRA_IS_PLAYING = "isPlaying";
    public static final String EXTRA_MEDIA_CMD = "action";

    private MediaSession mediaSession;
    private PowerManager.WakeLock wakeLock;
    private String currentTitle = "Golper Boi";
    private String currentSubtitle = "অডিও ড্রামা";
    private boolean currentIsPlaying = false;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        initMediaSession();
        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "MadamAudioStudio::PlaybackWakeLock");
            wakeLock.setReferenceCounted(false);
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
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private void initMediaSession() {
        mediaSession = new MediaSession(this, "MadamAudioSession");
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() {
                dispatchMediaAction("play");
            }

            @Override
            public void onPause() {
                dispatchMediaAction("pause");
            }

            @Override
            public void onStop() {
                handleStopAndClear();
            }

            @Override
            public void onSkipToNext() {
                dispatchMediaAction("next");
            }

            @Override
            public void onSkipToPrevious() {
                dispatchMediaAction("previous");
            }
        });
        mediaSession.setActive(true);
    }

    private void dispatchMediaAction(String cmd) {
        Intent broadcast = new Intent(ACTION_BROADCAST_MEDIA);
        broadcast.setPackage(getPackageName());
        broadcast.putExtra(EXTRA_MEDIA_CMD, cmd);
        sendBroadcast(broadcast);
    }

    private void handleStopAndClear() {
        currentIsPlaying = false;
        dispatchMediaAction("stop");
        releaseWakeLock();
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null) {
            manager.cancel(NOTIFICATION_ID);
        }
        stopForeground(STOP_FOREGROUND_REMOVE);
        stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        handleStopAndClear();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            return START_NOT_STICKY;
        }
        String action = intent.getAction();
        if (ACTION_STOP.equals(action)) {
            handleStopAndClear();
            return START_NOT_STICKY;
        }

        if (ACTION_BROADCAST_MEDIA.equals(action)) {
            String cmd = intent.getStringExtra(EXTRA_MEDIA_CMD);
            if ("stop".equals(cmd)) {
                handleStopAndClear();
            } else if (cmd != null) {
                dispatchMediaAction(cmd);
            }
            return START_NOT_STICKY;
        }

        String title = intent.getStringExtra(EXTRA_TITLE);
        String subtitle = intent.getStringExtra(EXTRA_SUBTITLE);
        boolean isPlaying = intent.getBooleanExtra(EXTRA_IS_PLAYING, false);

        if (title != null && !title.isEmpty()) currentTitle = title;
        if (subtitle != null && !subtitle.isEmpty()) currentSubtitle = subtitle;
        currentIsPlaying = isPlaying;

        updateSessionState();
        syncWakeLock(currentIsPlaying);

        Notification notification = buildNotification();
        if (currentIsPlaying) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(
                        NOTIFICATION_ID,
                        notification,
                        ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                );
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
        } else {
            // Detach from foreground while paused so the user can swipe away the notification
            stopForeground(STOP_FOREGROUND_DETACH);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.notify(NOTIFICATION_ID, notification);
            }
        }
        return START_NOT_STICKY;
    }

    private void updateSessionState() {
        if (mediaSession == null) return;
        MediaMetadata metadata = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, currentTitle)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, currentSubtitle)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, "Golper Boi")
                .build();
        mediaSession.setMetadata(metadata);

        long actions = PlaybackState.ACTION_PLAY
                | PlaybackState.ACTION_PAUSE
                | PlaybackState.ACTION_STOP
                | PlaybackState.ACTION_SKIP_TO_NEXT
                | PlaybackState.ACTION_SKIP_TO_PREVIOUS;
        PlaybackState state = new PlaybackState.Builder()
                .setActions(actions)
                .setState(
                        currentIsPlaying ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                        PlaybackState.PLAYBACK_POSITION_UNKNOWN,
                        1.0f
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
        if (playing && !wakeLock.isHeld()) {
            wakeLock.acquire(4 * 60 * 60 * 1000L);
        } else if (!playing && wakeLock.isHeld()) {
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
        releaseWakeLock();
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null) {
            manager.cancel(NOTIFICATION_ID);
        }
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
            mediaSession = null;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
