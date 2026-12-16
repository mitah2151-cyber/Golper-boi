package com.madam.audiostudio;

import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@CapacitorPlugin(name = "DeviceTts")
public class DeviceTtsPlugin extends Plugin {
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean bengaliSupported = false;

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), status -> {
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true;
                configureBestBengaliLocale();
            } else {
                ttsReady = false;
            }
        });

        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String utteranceId) {
                emitTtsEvent("start", utteranceId);
            }

            @Override
            public void onDone(String utteranceId) {
                emitTtsEvent("done", utteranceId);
            }

            @Override
            public void onError(String utteranceId) {
                emitTtsEvent("error", utteranceId);
            }

            @Override
            public void onError(String utteranceId, int errorCode) {
                emitTtsEvent("error", utteranceId);
            }
        });
    }

    private void configureBestBengaliLocale() {
        if (tts == null) return;
        Locale[] candidates = new Locale[]{
                new Locale("bn", "BD"),
                new Locale("bn", "IN"),
                new Locale("bn")
        };
        for (Locale loc : candidates) {
            int res = tts.setLanguage(loc);
            if (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED) {
                bengaliSupported = true;
                return;
            }
        }
        bengaliSupported = false;
    }

    private void emitTtsEvent(String type, String utteranceId) {
        JSObject payload = new JSObject();
        payload.put("type", type);
        payload.put("utteranceId", utteranceId != null ? utteranceId : "");
        notifyListeners("ttsEvent", payload);
    }

    @PluginMethod
    public void getAvailability(PluginCall call) {
        JSObject res = new JSObject();
        res.put("available", ttsReady);
        res.put("bengaliSupported", bengaliSupported);
        call.resolve(res);
    }

    private void configureLanguageForTag(String langTag) {
        if (tts == null || langTag == null || langTag.trim().isEmpty()) {
            configureBestBengaliLocale();
            return;
        }
        String clean = langTag.trim();
        if (clean.toLowerCase(Locale.ROOT).startsWith("bn")) {
            configureBestBengaliLocale();
            return;
        }
        Locale requested = Locale.forLanguageTag(clean);
        int res = tts.setLanguage(requested);
        if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
            String base = clean.split("[-_]")[0];
            tts.setLanguage(new Locale(base));
        }
    }

    private void selectGenderedVoice(String langTag, String gender) {
        if (tts == null) return;
        try {
            Set<Voice> allVoices = tts.getVoices();
            if (allVoices == null || allVoices.isEmpty()) return;

            String cleanLang = (langTag != null && !langTag.trim().isEmpty())
                    ? langTag.trim().toLowerCase(Locale.ROOT)
                    : "bn";
            String baseLang = cleanLang.split("[-_]")[0];
            boolean wantFemale = "female".equalsIgnoreCase(gender);

            List<Voice> matching = new ArrayList<>();
            for (Voice v : allVoices) {
                if (v == null || v.getLocale() == null) continue;
                String vLang = v.getLocale().getLanguage().toLowerCase(Locale.ROOT);
                if (vLang.equals(baseLang)) {
                    matching.add(v);
                }
            }
            if (matching.size() < 2) return;

            for (Voice v : matching) {
                String name = v.getName().toLowerCase(Locale.ROOT);
                boolean looksFemale = name.contains("female")
                        || name.contains("nabanita")
                        || name.contains("tanishaa")
                        || name.contains("swara")
                        || name.contains("-tpf")
                        || name.contains("-iom")
                        || name.contains("-sfg");
                boolean looksMale = name.contains("male")
                        || name.contains("pradeep")
                        || name.contains("bashkar")
                        || name.contains("madhur")
                        || name.contains("-tpd")
                        || name.contains("-iol")
                        || name.contains("-iob");
                if ((wantFemale && looksFemale) || (!wantFemale && looksMale)) {
                    tts.setVoice(v);
                    return;
                }
            }

            // If voices don't carry gender names, deterministically alternate index 0 (female) vs 1 (male)
            tts.setVoice(wantFemale ? matching.get(0) : matching.get(1));
        } catch (Exception ignored) {
            // Keep default language voice if getVoices is unsupported
        }
    }

    @PluginMethod
    public void speak(PluginCall call) {
        if (tts == null || !ttsReady) {
            call.reject("Android Text-to-Speech engine is not ready.");
            return;
        }

        String text = call.getString("text", "");
        String utteranceId = call.getString("utteranceId", "utt_" + System.currentTimeMillis());
        String lang = call.getString("lang", "bn-BD");
        String gender = call.getString("gender", "male");
        Float rate = call.getFloat("rate", 1.0f);
        Float pitch = call.getFloat("pitch", 1.0f);

        if (text == null || text.trim().isEmpty()) {
            JSObject res = new JSObject();
            res.put("ok", true);
            call.resolve(res);
            emitTtsEvent("done", utteranceId);
            return;
        }

        configureLanguageForTag(lang);
        selectGenderedVoice(lang, gender);

        float clampedRate = Math.max(0.5f, Math.min(2.0f, rate != null ? rate : 1.0f));
        float clampedPitch = Math.max(0.65f, Math.min(1.45f, pitch != null ? pitch : 1.0f));

        tts.setSpeechRate(clampedRate);
        tts.setPitch(clampedPitch);

        Bundle params = new Bundle();
        params.putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, utteranceId);

        int result = tts.speak(text.trim(), TextToSpeech.QUEUE_FLUSH, params, utteranceId);
        if (result == TextToSpeech.ERROR) {
            call.reject("Failed to speak via Android TextToSpeech.");
            return;
        }

        JSObject res = new JSObject();
        res.put("ok", true);
        call.resolve(res);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (tts != null) {
            try {
                tts.stop();
            } catch (Exception ignored) {
                // Ignore if already stopped
            }
        }
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Exception ignored) {
                // Ignore shutdown cleanup issues
            }
            tts = null;
            ttsReady = false;
        }
        super.handleOnDestroy();
    }
}
