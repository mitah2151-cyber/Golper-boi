package com.madam.audiostudio;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

@CapacitorPlugin(name = "SecureKey")
public class SecureKeyPlugin extends Plugin {
    private static final String ANDROID_KEYSTORE = "AndroidKeyStore";
    private static final String KEY_ALIAS = "MadamAudioStudioGeminiKeyAlias";
    private static final String PREFS_NAME = "madam_secure_prefs";
    private static final String PREF_ENCRYPTED_KEY = "enc_gemini_api_key";
    private static final String AES_GCM_NOPADDING = "AES/GCM/NoPadding";
    private static final int GCM_TAG_BITS = 128;
    private static final int GCM_IV_BYTES = 12;

    private SecretKey getOrCreateSecretKey() throws Exception {
        KeyStore keyStore = KeyStore.getInstance(ANDROID_KEYSTORE);
        keyStore.load(null);

        if (keyStore.containsAlias(KEY_ALIAS)) {
            KeyStore.Entry entry = keyStore.getEntry(KEY_ALIAS, null);
            if (entry instanceof KeyStore.SecretKeyEntry) {
                return ((KeyStore.SecretKeyEntry) entry).getSecretKey();
            }
        }

        KeyGenerator keyGenerator = KeyGenerator.getInstance(
                KeyProperties.KEY_ALGORITHM_AES,
                ANDROID_KEYSTORE
        );
        KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(
                KEY_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
        )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build();
        keyGenerator.init(spec);
        return keyGenerator.generateKey();
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    private String getBuildDefaultKey() {
        try {
            String v = BuildConfig.DEFAULT_GEMINI_API_KEY;
            return v != null ? v.trim() : "";
        } catch (Exception ignored) {
            return "";
        }
    }

    private String readUserStoredKey() {
        String encoded = prefs().getString(PREF_ENCRYPTED_KEY, null);
        if (encoded == null || encoded.isEmpty()) {
            return null;
        }
        try {
            byte[] combined = Base64.decode(encoded, Base64.NO_WRAP);
            ByteBuffer buffer = ByteBuffer.wrap(combined);
            int ivLength = buffer.getInt();
            if (ivLength <= 0 || ivLength > GCM_IV_BYTES + 4) {
                throw new IllegalStateException("Invalid IV length");
            }
            byte[] iv = new byte[ivLength];
            buffer.get(iv);
            byte[] cipherText = new byte[buffer.remaining()];
            buffer.get(cipherText);

            SecretKey secretKey = getOrCreateSecretKey();
            Cipher cipher = Cipher.getInstance(AES_GCM_NOPADDING);
            cipher.init(Cipher.DECRYPT_MODE, secretKey, new GCMParameterSpec(GCM_TAG_BITS, iv));
            byte[] plainBytes = cipher.doFinal(cipherText);
            String plain = new String(plainBytes, StandardCharsets.UTF_8).trim();
            return plain.isEmpty() ? null : plain;
        } catch (Exception ex) {
            return null;
        }
    }

    @PluginMethod
    public void setKey(PluginCall call) {
        String rawKey = call.getString("key");
        if (rawKey == null || rawKey.trim().isEmpty()) {
            call.reject("API key cannot be empty.");
            return;
        }
        try {
            SecretKey secretKey = getOrCreateSecretKey();
            Cipher cipher = Cipher.getInstance(AES_GCM_NOPADDING);
            cipher.init(Cipher.ENCRYPT_MODE, secretKey);

            byte[] iv = cipher.getIV();
            byte[] encrypted = cipher.doFinal(rawKey.trim().getBytes(StandardCharsets.UTF_8));

            ByteBuffer buffer = ByteBuffer.allocate(4 + iv.length + encrypted.length);
            buffer.putInt(iv.length);
            buffer.put(iv);
            buffer.put(encrypted);

            String encoded = Base64.encodeToString(buffer.array(), Base64.NO_WRAP);
            prefs().edit().putString(PREF_ENCRYPTED_KEY, encoded).apply();

            JSObject res = new JSObject();
            res.put("ok", true);
            call.resolve(res);
        } catch (Exception ex) {
            call.reject("Failed to encrypt and store key in Android Keystore.");
        }
    }

    @PluginMethod
    public void getKey(PluginCall call) {
        String userKey = readUserStoredKey();
        if (userKey != null) {
            JSObject res = new JSObject();
            res.put("key", userKey);
            res.put("source", "user");
            call.resolve(res);
            return;
        }

        String defaultKey = getBuildDefaultKey();
        if (!defaultKey.isEmpty()) {
            JSObject res = new JSObject();
            res.put("key", defaultKey);
            res.put("source", "default");
            call.resolve(res);
            return;
        }

        JSObject res = new JSObject();
        res.put("key", (Object) null);
        res.put("source", "none");
        call.resolve(res);
    }

    @PluginMethod
    public void hasKey(PluginCall call) {
        boolean hasUser = readUserStoredKey() != null;
        boolean hasDefault = !getBuildDefaultKey().isEmpty();
        JSObject res = new JSObject();
        res.put("hasKey", hasUser || hasDefault);
        res.put("hasUserKey", hasUser);
        res.put("hasDefaultKey", hasDefault);
        res.put("source", hasUser ? "user" : (hasDefault ? "default" : "none"));
        call.resolve(res);
    }

    @PluginMethod
    public void deleteKey(PluginCall call) {
        prefs().edit().remove(PREF_ENCRYPTED_KEY).apply();
        JSObject res = new JSObject();
        res.put("ok", true);
        call.resolve(res);
    }
}
