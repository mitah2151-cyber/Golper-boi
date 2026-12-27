package com.madam.audiostudio;

import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "MediaControl")
public class MediaControlPlugin extends Plugin {
    private static final int REQ_POST_NOTIFICATIONS = 4104;

    private BroadcastReceiver actionReceiver;
    private BroadcastReceiver eventReceiver;

    @Override
    public void load() {
        actionReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null) return;
                String action = intent.getStringExtra(MediaPlaybackService.EXTRA_MEDIA_CMD);
                if (action == null) return;
                JSObject payload = new JSObject();
                payload.put("action", action);
                notifyListeners("mediaAction", payload);
            }
        };

        eventReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                if (intent == null) return;
                String eventType = intent.getStringExtra(MediaPlaybackService.EXTRA_EVENT_TYPE);
                if (eventType == null) return;
                JSObject payload = new JSObject();
                payload.put("eventType", eventType);
                payload.put("token", intent.getIntExtra(MediaPlaybackService.EXTRA_TOKEN, 0));
                payload.put("storyId", intent.getStringExtra(MediaPlaybackService.EXTRA_STORY_ID));
                payload.put("trackId", intent.getStringExtra(MediaPlaybackService.EXTRA_TRACK_ID));
                payload.put("trackIndex", intent.getIntExtra(MediaPlaybackService.EXTRA_TRACK_INDEX, 0));
                payload.put("blockIndex", intent.getIntExtra(MediaPlaybackService.EXTRA_BLOCK_INDEX, 0));
                payload.put("isPlaying", intent.getBooleanExtra(MediaPlaybackService.EXTRA_IS_PLAYING, false));
                payload.put("positionMs", intent.getLongExtra(MediaPlaybackService.EXTRA_POSITION_MS, 0L));
                payload.put("durationMs", intent.getLongExtra(MediaPlaybackService.EXTRA_DURATION_MS, 0L));
                String errorMsg = intent.getStringExtra(MediaPlaybackService.EXTRA_ERROR_MSG);
                if (errorMsg != null) {
                    payload.put("errorMsg", errorMsg);
                }
                notifyListeners("nativeAudioEvent", payload);
            }
        };

        IntentFilter actionFilter = new IntentFilter(MediaPlaybackService.ACTION_BROADCAST_MEDIA);
        IntentFilter eventFilter = new IntentFilter(MediaPlaybackService.ACTION_BROADCAST_EVENT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getContext().registerReceiver(actionReceiver, actionFilter, Context.RECEIVER_NOT_EXPORTED);
            getContext().registerReceiver(eventReceiver, eventFilter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(actionReceiver, actionFilter);
            getContext().registerReceiver(eventReceiver, eventFilter);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (actionReceiver != null) {
            try {
                getContext().unregisterReceiver(actionReceiver);
            } catch (IllegalArgumentException ignored) {
                // Already unregistered
            }
            actionReceiver = null;
        }
        if (eventReceiver != null) {
            try {
                getContext().unregisterReceiver(eventReceiver);
            } catch (IllegalArgumentException ignored) {
                // Already unregistered
            }
            eventReceiver = null;
        }
        super.handleOnDestroy();
    }

    private void startServiceCompat(Intent intent, boolean asForeground) {
        if (asForeground && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            getContext().startForegroundService(intent);
        } else {
            getContext().startService(intent);
        }
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        JSObject res = new JSObject();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            boolean granted = ContextCompat.checkSelfPermission(
                    getContext(),
                    Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED;
            if (!granted && getActivity() != null) {
                ActivityCompat.requestPermissions(
                        getActivity(),
                        new String[]{Manifest.permission.POST_NOTIFICATIONS},
                        REQ_POST_NOTIFICATIONS
                );
            }
            res.put("granted", granted);
        } else {
            res.put("granted", true);
        }
        call.resolve(res);
    }

    @PluginMethod
    public void playTrack(PluginCall call) {
        String uri = call.getString("uri", "");
        if (uri == null || uri.isEmpty()) {
            call.reject("Missing audio URI");
            return;
        }
        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        intent.setAction(MediaPlaybackService.ACTION_PLAY_NATIVE);
        intent.putExtra(MediaPlaybackService.EXTRA_URI, uri);
        intent.putExtra(MediaPlaybackService.EXTRA_TITLE, call.getString("title", "Golper Boi"));
        intent.putExtra(MediaPlaybackService.EXTRA_SUBTITLE, call.getString("subtitle", "অডিও ড্রামা"));
        intent.putExtra(MediaPlaybackService.EXTRA_STORY_ID, call.getString("storyId", ""));
        intent.putExtra(MediaPlaybackService.EXTRA_TRACK_ID, call.getString("trackId", ""));
        intent.putExtra(MediaPlaybackService.EXTRA_TRACK_INDEX, call.getInt("trackIndex", 0));
        intent.putExtra(MediaPlaybackService.EXTRA_BLOCK_INDEX, call.getInt("blockIndex", 0));
        intent.putExtra(MediaPlaybackService.EXTRA_TOKEN, call.getInt("token", 0));
        intent.putExtra(MediaPlaybackService.EXTRA_SEEK_MS, call.getInt("seekMs", 0));
        Double rate = call.getDouble("rate", 1.0);
        Double volume = call.getDouble("volume", 1.0);
        intent.putExtra(MediaPlaybackService.EXTRA_RATE, rate != null ? rate.floatValue() : 1.0f);
        intent.putExtra(MediaPlaybackService.EXTRA_VOLUME, volume != null ? volume.floatValue() : 1.0f);

        try {
            startServiceCompat(intent, true);
            JSObject res = new JSObject();
            res.put("ok", true);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Failed to start native playback: " + e.getMessage());
        }
    }

    @PluginMethod
    public void pauseTrack(PluginCall call) {
        boolean keepFg = Boolean.TRUE.equals(call.getBoolean("keepForeground", false));
        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        intent.setAction(MediaPlaybackService.ACTION_PAUSE_NATIVE);
        intent.putExtra(MediaPlaybackService.EXTRA_KEEP_FOREGROUND, keepFg);
        try {
            startServiceCompat(intent, false);
        } catch (Exception ignored) {
            // Service may not be running
        }
        call.resolve();
    }

    @PluginMethod
    public void resumeTrack(PluginCall call) {
        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        intent.setAction(MediaPlaybackService.ACTION_RESUME_NATIVE);
        try {
            startServiceCompat(intent, true);
        } catch (Exception e) {
            call.reject("Failed to resume native playback: " + e.getMessage());
            return;
        }
        call.resolve();
    }

    @PluginMethod
    public void seekTo(PluginCall call) {
        int seekMs = call.getInt("positionMs", 0);
        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        intent.setAction(MediaPlaybackService.ACTION_SEEK_NATIVE);
        intent.putExtra(MediaPlaybackService.EXTRA_SEEK_MS, seekMs);
        try {
            startServiceCompat(intent, false);
        } catch (Exception ignored) {
            // Ignore
        }
        call.resolve();
    }

    @PluginMethod
    public void setPlaybackRate(PluginCall call) {
        Double rate = call.getDouble("rate", 1.0);
        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        intent.setAction(MediaPlaybackService.ACTION_SET_RATE);
        intent.putExtra(MediaPlaybackService.EXTRA_RATE, rate != null ? rate.floatValue() : 1.0f);
        try {
            startServiceCompat(intent, false);
        } catch (Exception ignored) {
            // Ignore
        }
        call.resolve();
    }

    @PluginMethod
    public void setVolume(PluginCall call) {
        Double volume = call.getDouble("volume", 1.0);
        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        intent.setAction(MediaPlaybackService.ACTION_SET_VOLUME);
        intent.putExtra(MediaPlaybackService.EXTRA_VOLUME, volume != null ? volume.floatValue() : 1.0f);
        try {
            startServiceCompat(intent, false);
        } catch (Exception ignored) {
            // Ignore
        }
        call.resolve();
    }

    @PluginMethod
    public void setNextTrack(PluginCall call) {
        String uri = call.getString("uri", "");
        MediaPlaybackService.QueuedTrack item = (uri != null && !uri.isEmpty())
                ? new MediaPlaybackService.QueuedTrack(
                        uri,
                        call.getString("title", ""),
                        call.getString("subtitle", ""),
                        call.getString("storyId", ""),
                        call.getString("trackId", ""),
                        call.getInt("trackIndex", 0),
                        call.getInt("blockIndex", 0)
                )
                : null;
        if (MediaPlaybackService.setSingleNextDirect(item)) {
            call.resolve();
            return;
        }
        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        intent.setAction(MediaPlaybackService.ACTION_SET_NEXT_NATIVE);
        intent.putExtra(MediaPlaybackService.EXTRA_NEXT_URI, uri != null ? uri : "");
        intent.putExtra(MediaPlaybackService.EXTRA_NEXT_TITLE, call.getString("title", ""));
        intent.putExtra(MediaPlaybackService.EXTRA_NEXT_SUBTITLE, call.getString("subtitle", ""));
        intent.putExtra(MediaPlaybackService.EXTRA_NEXT_STORY_ID, call.getString("storyId", ""));
        intent.putExtra(MediaPlaybackService.EXTRA_NEXT_TRACK_ID, call.getString("trackId", ""));
        intent.putExtra(MediaPlaybackService.EXTRA_NEXT_TRACK_INDEX, call.getInt("trackIndex", 0));
        intent.putExtra(MediaPlaybackService.EXTRA_NEXT_BLOCK_INDEX, call.getInt("blockIndex", 0));
        try {
            startServiceCompat(intent, false);
        } catch (Exception ignored) {
            // Ignore
        }
        call.resolve();
    }

    @PluginMethod
    public void setNextQueue(PluginCall call) {
        JSArray rawTracks = call.getArray("tracks");
        List<MediaPlaybackService.QueuedTrack> items = new ArrayList<>();
        JSONArray fallbackJson = new JSONArray();
        if (rawTracks != null) {
            for (int i = 0; i < rawTracks.length(); i++) {
                try {
                    JSONObject obj = rawTracks.getJSONObject(i);
                    String uri = obj.optString("uri", "");
                    if (uri.isEmpty()) continue;
                    items.add(new MediaPlaybackService.QueuedTrack(
                            uri,
                            obj.optString("title", ""),
                            obj.optString("subtitle", ""),
                            obj.optString("storyId", ""),
                            obj.optString("trackId", ""),
                            obj.optInt("trackIndex", 0),
                            obj.optInt("blockIndex", 0)
                    ));
                    fallbackJson.put(obj);
                } catch (Exception ignored) {
                    // Skip invalid entry
                }
            }
        }
        if (MediaPlaybackService.updateNextQueueDirect(items)) {
            call.resolve();
            return;
        }
        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        intent.setAction(MediaPlaybackService.ACTION_SET_NEXT_QUEUE);
        intent.putExtra(MediaPlaybackService.EXTRA_NEXT_QUEUE_JSON, fallbackJson.toString());
        try {
            startServiceCompat(intent, false);
        } catch (Exception ignored) {
            // Ignore
        }
        call.resolve();
    }

    @PluginMethod
    public void getPosition(PluginCall call) {
        JSObject res = new JSObject();
        res.put("hasNativeTrack", MediaPlaybackService.sHasNativeTrack);
        res.put("isPlaying", MediaPlaybackService.sIsPlaying);
        res.put("positionMs", MediaPlaybackService.sPositionMs);
        res.put("durationMs", MediaPlaybackService.sDurationMs);
        res.put("token", MediaPlaybackService.sToken);
        res.put("storyId", MediaPlaybackService.sStoryId);
        res.put("trackId", MediaPlaybackService.sTrackId);
        res.put("trackIndex", MediaPlaybackService.sTrackIndex);
        res.put("blockIndex", MediaPlaybackService.sBlockIndex);
        call.resolve(res);
    }

    @PluginMethod
    public void updatePlaybackState(PluginCall call) {
        String title = call.getString("title", "Golper Boi");
        String subtitle = call.getString("subtitle", "অডিও ড্রামা");
        boolean isPlaying = Boolean.TRUE.equals(call.getBoolean("isPlaying", false));
        boolean keepForeground = Boolean.TRUE.equals(call.getBoolean("keepForeground", false));

        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        intent.setAction(MediaPlaybackService.ACTION_UPDATE);
        intent.putExtra(MediaPlaybackService.EXTRA_TITLE, title);
        intent.putExtra(MediaPlaybackService.EXTRA_SUBTITLE, subtitle);
        intent.putExtra(MediaPlaybackService.EXTRA_IS_PLAYING, isPlaying);
        intent.putExtra(MediaPlaybackService.EXTRA_KEEP_FOREGROUND, keepForeground);

        try {
            startServiceCompat(intent, isPlaying || keepForeground);
        } catch (Exception ignored) {
            // Foreground service start may be restricted if backgrounded without notification permission
        }
        call.resolve();
    }

    @PluginMethod
    public void stopNotification(PluginCall call) {
        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        intent.setAction(MediaPlaybackService.ACTION_STOP);
        try {
            getContext().stopService(intent);
        } catch (Exception ignored) {
            // Ignore if already stopped
        }
        call.resolve();
    }
}
