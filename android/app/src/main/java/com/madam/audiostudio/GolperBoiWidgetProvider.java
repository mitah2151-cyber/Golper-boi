package com.madam.audiostudio;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

public class GolperBoiWidgetProvider extends AppWidgetProvider {
    private static final String PREFS_NAME = "golper_boi_widget_prefs";
    private static final String KEY_TITLE = "title";
    private static final String KEY_SUBTITLE = "subtitle";
    private static final String KEY_PLAYING = "isPlaying";
    public static final String ACTION_WIDGET_TOGGLE = "com.madam.audiostudio.WIDGET_TOGGLE";

    public static void saveStateAndUpdate(
            Context context,
            String title,
            String subtitle,
            boolean isPlaying
    ) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor ed = prefs.edit();
        if (title != null && !title.isEmpty()) ed.putString(KEY_TITLE, title);
        if (subtitle != null && !subtitle.isEmpty()) ed.putString(KEY_SUBTITLE, subtitle);
        ed.putBoolean(KEY_PLAYING, isPlaying);
        ed.apply();

        updateAllWidgets(context);
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        ComponentName provider = new ComponentName(context, GolperBoiWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(provider);
        if (ids == null || ids.length == 0) return;

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String title = prefs.getString(KEY_TITLE, "গল্পের বই");
        String subtitle = prefs.getString(KEY_SUBTITLE, "শেষ গল্পটি চালু করুন");
        boolean isPlaying = prefs.getBoolean(KEY_PLAYING, false);

        for (int widgetId : ids) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_golper_boi);
            views.setTextViewText(R.id.widget_title, title);
            views.setTextViewText(R.id.widget_subtitle, subtitle);
            views.setImageViewResource(
                    R.id.widget_play_pause,
                    isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play
            );

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent openPending = PendingIntent.getActivity(
                    context,
                    201,
                    openIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.widget_root, openPending);

            Intent toggleIntent = new Intent(context, GolperBoiWidgetProvider.class);
            toggleIntent.setAction(ACTION_WIDGET_TOGGLE);
            PendingIntent togglePending = PendingIntent.getBroadcast(
                    context,
                    202,
                    toggleIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            views.setOnClickPendingIntent(R.id.widget_play_pause, togglePending);

            manager.updateAppWidget(widgetId, views);
        }
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        updateAllWidgets(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent != null && ACTION_WIDGET_TOGGLE.equals(intent.getAction())) {
            boolean playing = MediaPlaybackService.sIsPlaying;
            if (MediaPlaybackService.sHasNativeTrack) {
                Intent svc = new Intent(context, MediaPlaybackService.class);
                svc.setAction(playing ? MediaPlaybackService.ACTION_PAUSE_NATIVE : MediaPlaybackService.ACTION_RESUME_NATIVE);
                try {
                    if (!playing && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        context.startForegroundService(svc);
                    } else {
                        context.startService(svc);
                    }
                } catch (Exception ignored) {
                    launchMainActivity(context);
                }
            } else {
                // App not actively holding a native track: open app and send toggle broadcast
                Intent broadcast = new Intent(MediaPlaybackService.ACTION_BROADCAST_MEDIA);
                broadcast.setPackage(context.getPackageName());
                broadcast.putExtra(MediaPlaybackService.EXTRA_MEDIA_CMD, playing ? "pause" : "play");
                context.sendBroadcast(broadcast);
                launchMainActivity(context);
            }
        }
    }

    private void launchMainActivity(Context context) {
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        try {
            context.startActivity(openIntent);
        } catch (Exception ignored) {
            // Ignore
        }
    }
}
