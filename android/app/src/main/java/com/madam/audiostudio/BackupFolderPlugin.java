package com.madam.audiostudio;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.content.UriPermission;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.util.Base64;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Pure Android SDK Storage Access Framework (SAF) plugin for persistent
 * user-selected auto-backup folders under "<selectedFolder>/GolperBoi/".
 * Uses DocumentsContract + ContentResolver directly (zero extra Gradle deps).
 */
@CapacitorPlugin(name = "BackupFolder")
public class BackupFolderPlugin extends Plugin {
    private static final String DEFAULT_SUBFOLDER = "GolperBoi";
    private final ExecutorService ioExecutor = Executors.newSingleThreadExecutor();

    private static class ChildDoc {
        final String docId;
        final String name;
        final String mimeType;
        final long sizeBytes;

        ChildDoc(String docId, String name, String mimeType, long sizeBytes) {
            this.docId = docId;
            this.name = name;
            this.mimeType = mimeType;
            this.sizeBytes = sizeBytes;
        }

        boolean isDirectory() {
            return DocumentsContract.Document.MIME_TYPE_DIR.equals(mimeType);
        }
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        ioExecutor.shutdownNow();
    }

    @PluginMethod
    public void pickFolder(PluginCall call) {
        try {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            intent.addFlags(
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                            | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                            | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION
                            | Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
            );
            startActivityForResult(call, intent, "handlePickFolderResult");
        } catch (Exception e) {
            call.reject("ফোল্ডার বাছাইকারী খোলা যায়নি: " + safeMsg(e));
        }
    }

    @ActivityCallback
    private void handlePickFolderResult(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        if (result == null
                || result.getResultCode() != Activity.RESULT_OK
                || result.getData() == null
                || result.getData().getData() == null) {
            call.reject("কোনো ফোল্ডার বাছাই করা হয়নি।");
            return;
        }

        Intent data = result.getData();
        Uri treeUri = data.getData();
        String subfolderName = sanitizeFolderName(call.getString("subfolderName", DEFAULT_SUBFOLDER));
        boolean createSubfolder = call.getBoolean("createSubfolder", true);

        int requestedFlags = Intent.FLAG_GRANT_READ_URI_PERMISSION
                | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
        int takeFlags = data.getFlags() & requestedFlags;
        if (takeFlags == 0) {
            takeFlags = requestedFlags;
        }

        try {
            ContentResolver cr = getContext().getContentResolver();
            cr.takePersistableUriPermission(treeUri, takeFlags);

            // Best-effort ensure both read and write flags are persisted when supported
            if (takeFlags != requestedFlags) {
                try {
                    cr.takePersistableUriPermission(treeUri, requestedFlags);
                } catch (SecurityException ignored) {
                    // Some providers only grant a subset; verified below.
                }
            }

            ioExecutor.execute(() -> {
                try {
                    String rootDocId = DocumentsContract.getTreeDocumentId(treeUri);
                    String displayName = resolveTreeDisplayName(cr, treeUri, rootDocId);
                    boolean createdSubfolder = false;

                    if (createSubfolder && !subfolderName.isEmpty()) {
                        ChildDoc existing = findChildDocument(cr, treeUri, rootDocId, subfolderName);
                        if (existing != null) {
                            if (!existing.isDirectory()) {
                                call.reject("এই ফোল্ডারে \"" + subfolderName + "\" নামে একটি ফাইল আছে। অন্য ফোল্ডার বাছুন।");
                                return;
                            }
                        } else {
                            Uri parentUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, rootDocId);
                            Uri created = DocumentsContract.createDocument(
                                    cr,
                                    parentUri,
                                    DocumentsContract.Document.MIME_TYPE_DIR,
                                    subfolderName
                            );
                            if (created == null) {
                                call.reject("\"" + subfolderName + "\" ফোল্ডার তৈরি করা যায়নি। এই ফোল্ডারে লেখার অনুমতি নেই।");
                                return;
                            }
                            createdSubfolder = true;
                        }
                    }

                    UriPermission perm = findPersistedPermission(cr, treeUri);
                    JSObject res = new JSObject();
                    res.put("uri", treeUri.toString());
                    res.put("displayName", displayName);
                    res.put("subfolderName", subfolderName);
                    res.put("createdSubfolder", createdSubfolder);
                    res.put("hasRead", perm != null ? perm.isReadPermission() : true);
                    res.put("hasWrite", perm != null ? perm.isWritePermission() : true);
                    call.resolve(res);
                } catch (Exception e) {
                    call.reject("বাছাই করা ফোল্ডার প্রস্তুত করা যায়নি: " + safeMsg(e));
                }
            });
        } catch (SecurityException se) {
            call.reject("ফোল্ডারের স্থায়ী অনুমতি নেওয়া যায়নি: " + safeMsg(se));
        } catch (Exception e) {
            call.reject("ফোল্ডার সেট করা যায়নি: " + safeMsg(e));
        }
    }

    @PluginMethod
    public void checkFolderPermission(PluginCall call) {
        String uriStr = call.getString("uri", "");
        if (uriStr == null || uriStr.trim().isEmpty()) {
            JSObject res = new JSObject();
            res.put("valid", false);
            res.put("hasRead", false);
            res.put("hasWrite", false);
            res.put("error", "কোনো ব্যাকআপ ফোল্ডার বাছাই করা হয়নি।");
            call.resolve(res);
            return;
        }

        ioExecutor.execute(() -> {
            try {
                Uri treeUri = Uri.parse(uriStr);
                ContentResolver cr = getContext().getContentResolver();
                UriPermission perm = findPersistedPermission(cr, treeUri);
                if (perm == null) {
                    JSObject res = new JSObject();
                    res.put("valid", false);
                    res.put("hasRead", false);
                    res.put("hasWrite", false);
                    res.put("error", "ফোল্ডারের অনুমতি হারিয়ে গেছে। আবার ফোল্ডার বাছুন।");
                    call.resolve(res);
                    return;
                }

                String rootDocId = DocumentsContract.getTreeDocumentId(treeUri);
                Uri rootDocUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, rootDocId);
                String displayName = resolveTreeDisplayName(cr, treeUri, rootDocId);
                boolean accessible = false;
                try (Cursor cursor = cr.query(
                        rootDocUri,
                        new String[]{DocumentsContract.Document.COLUMN_DOCUMENT_ID},
                        null,
                        null,
                        null
                )) {
                    accessible = cursor != null && cursor.moveToFirst();
                }

                boolean hasRead = perm.isReadPermission();
                boolean hasWrite = perm.isWritePermission();
                boolean valid = accessible && hasRead && hasWrite;

                JSObject res = new JSObject();
                res.put("valid", valid);
                res.put("hasRead", hasRead);
                res.put("hasWrite", hasWrite);
                res.put("displayName", displayName);
                if (!valid) {
                    res.put("error", !accessible
                            ? "ব্যাকআপ ফোল্ডারটি খুঁজে পাওয়া যাচ্ছে না বা মুছে ফেলা হয়েছে।"
                            : "ব্যাকআপ ফোল্ডারে লেখার অনুমতি নেই। আবার ফোল্ডার বাছুন।");
                }
                call.resolve(res);
            } catch (Exception e) {
                JSObject res = new JSObject();
                res.put("valid", false);
                res.put("hasRead", false);
                res.put("hasWrite", false);
                res.put("error", "ফোল্ডার যাচাই করা যায়নি: " + safeMsg(e));
                call.resolve(res);
            }
        });
    }

    @PluginMethod
    public void writeFile(PluginCall call) {
        String treeUriStr = call.getString("treeUri", "");
        String relativePathRaw = call.getString("relativePath", "");
        String subfolderName = sanitizeFolderName(call.getString("subfolderName", DEFAULT_SUBFOLDER));
        String mimeType = call.getString("mimeType", "application/octet-stream");
        String textContent = call.getString("textContent");
        String dataBase64 = call.getString("dataBase64");

        if (treeUriStr == null || treeUriStr.trim().isEmpty()) {
            call.reject("ব্যাকআপ ফোল্ডার বাছাই করা হয়নি।");
            return;
        }
        List<String> segments = parseSafePathSegments(relativePathRaw);
        if (segments.isEmpty()) {
            call.reject("অবৈধ ফাইল পাথ।");
            return;
        }

        final byte[] bytes;
        try {
            if (textContent != null) {
                bytes = textContent.getBytes(StandardCharsets.UTF_8);
            } else if (dataBase64 != null) {
                bytes = Base64.decode(dataBase64, Base64.DEFAULT);
            } else {
                call.reject("সংরক্ষণের জন্য কোনো ডেটা পাওয়া যায়নি।");
                return;
            }
        } catch (Exception e) {
            call.reject("ফাইল ডেটা প্রস্তুত করা যায়নি: " + safeMsg(e));
            return;
        }

        final String resolvedMime = (mimeType != null && !mimeType.trim().isEmpty())
                ? mimeType.trim()
                : inferMimeType(segments.get(segments.size() - 1));

        ioExecutor.execute(() -> {
            try {
                Uri treeUri = Uri.parse(treeUriStr);
                ContentResolver cr = getContext().getContentResolver();
                String currentDocId = DocumentsContract.getTreeDocumentId(treeUri);

                if (!subfolderName.isEmpty()) {
                    currentDocId = findOrCreateSubfolder(cr, treeUri, currentDocId, subfolderName);
                }

                for (int i = 0; i < segments.size() - 1; i++) {
                    currentDocId = findOrCreateSubfolder(cr, treeUri, currentDocId, segments.get(i));
                }

                String fileName = segments.get(segments.size() - 1);
                ChildDoc existing = findChildDocument(cr, treeUri, currentDocId, fileName);
                Uri targetUri;
                boolean existed = false;

                if (existing != null) {
                    if (existing.isDirectory()) {
                        throw new IOException("\"" + fileName + "\" নামে একটি ফোল্ডার আগে থেকেই আছে।");
                    }
                    targetUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, existing.docId);
                    existed = true;
                } else {
                    Uri parentUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, currentDocId);
                    targetUri = DocumentsContract.createDocument(cr, parentUri, resolvedMime, fileName);
                    if (targetUri == null) {
                        throw new IOException("\"" + fileName + "\" ফাইল তৈরি করা যায়নি।");
                    }
                }

                try {
                    writeBytesToDocument(cr, targetUri, bytes);
                } catch (Exception writeErr) {
                    if (!existed) {
                        throw writeErr;
                    }
                    // Fallback for OEM SAF providers that disallow truncating an existing document
                    try {
                        DocumentsContract.deleteDocument(cr, targetUri);
                    } catch (Exception ignored) {
                        // Try recreating anyway
                    }
                    Uri parentUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, currentDocId);
                    Uri recreated = DocumentsContract.createDocument(cr, parentUri, resolvedMime, fileName);
                    if (recreated == null) {
                        throw writeErr;
                    }
                    targetUri = recreated;
                    writeBytesToDocument(cr, targetUri, bytes);
                }

                JSObject res = new JSObject();
                res.put("uri", targetUri.toString());
                res.put("bytesWritten", bytes.length);
                res.put("path", subfolderName + "/" + joinSegments(segments));
                call.resolve(res);
            } catch (SecurityException se) {
                call.reject("ফোল্ডারে লেখার অনুমতি হারিয়ে গেছে: " + safeMsg(se));
            } catch (Exception e) {
                call.reject("ফাইল সেভ করা যায়নি (" + relativePathRaw + "): " + safeMsg(e));
            }
        });
    }

    @PluginMethod
    public void readFile(PluginCall call) {
        String treeUriStr = call.getString("treeUri", "");
        String relativePathRaw = call.getString("relativePath", "");
        String subfolderName = sanitizeFolderName(call.getString("subfolderName", DEFAULT_SUBFOLDER));
        boolean asBase64 = call.getBoolean("asBase64", false);
        boolean checkRootFallback = call.getBoolean("checkRootFallback", false);

        if (treeUriStr == null || treeUriStr.trim().isEmpty()) {
            call.reject("ব্যাকআপ ফোল্ডার বাছাই করা হয়নি।");
            return;
        }
        List<String> segments = parseSafePathSegments(relativePathRaw);
        if (segments.isEmpty()) {
            call.reject("অবৈধ ফাইল পাথ।");
            return;
        }

        ioExecutor.execute(() -> {
            try {
                Uri treeUri = Uri.parse(treeUriStr);
                ContentResolver cr = getContext().getContentResolver();
                String rootDocId = DocumentsContract.getTreeDocumentId(treeUri);

                ChildDoc targetDoc = null;
                boolean usedRootFallback = false;

                if (!subfolderName.isEmpty()) {
                    ChildDoc sub = findChildDocument(cr, treeUri, rootDocId, subfolderName);
                    if (sub != null && sub.isDirectory()) {
                        targetDoc = traverseToFile(cr, treeUri, sub.docId, segments);
                    }
                } else {
                    targetDoc = traverseToFile(cr, treeUri, rootDocId, segments);
                }

                if (targetDoc == null && checkRootFallback && !subfolderName.isEmpty()) {
                    targetDoc = traverseToFile(cr, treeUri, rootDocId, segments);
                    if (targetDoc != null) {
                        usedRootFallback = true;
                    }
                }

                if (targetDoc == null || targetDoc.isDirectory()) {
                    JSObject res = new JSObject();
                    res.put("exists", false);
                    call.resolve(res);
                    return;
                }

                Uri docUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, targetDoc.docId);
                byte[] data = readAllBytes(cr, docUri);

                JSObject res = new JSObject();
                res.put("exists", true);
                res.put("sizeBytes", data.length);
                res.put("usedRootFallback", usedRootFallback);
                if (asBase64) {
                    res.put("dataBase64", Base64.encodeToString(data, Base64.NO_WRAP));
                } else {
                    res.put("textContent", new String(data, StandardCharsets.UTF_8));
                }
                call.resolve(res);
            } catch (SecurityException se) {
                call.reject("ফোল্ডার পড়ার অনুমতি নেই: " + safeMsg(se));
            } catch (Exception e) {
                call.reject("ফাইল পড়া যায়নি (" + relativePathRaw + "): " + safeMsg(e));
            }
        });
    }

    @PluginMethod
    public void listFiles(PluginCall call) {
        String treeUriStr = call.getString("treeUri", "");
        String relativePathRaw = call.getString("relativePath", "");
        String subfolderName = sanitizeFolderName(call.getString("subfolderName", DEFAULT_SUBFOLDER));

        if (treeUriStr == null || treeUriStr.trim().isEmpty()) {
            call.reject("ব্যাকআপ ফোল্ডার বাছাই করা হয়নি।");
            return;
        }

        ioExecutor.execute(() -> {
            try {
                Uri treeUri = Uri.parse(treeUriStr);
                ContentResolver cr = getContext().getContentResolver();
                String currentDocId = DocumentsContract.getTreeDocumentId(treeUri);

                if (!subfolderName.isEmpty()) {
                    ChildDoc sub = findChildDocument(cr, treeUri, currentDocId, subfolderName);
                    if (sub == null || !sub.isDirectory()) {
                        JSObject res = new JSObject();
                        res.put("files", new JSArray());
                        call.resolve(res);
                        return;
                    }
                    currentDocId = sub.docId;
                }

                List<String> segments = parseSafePathSegments(relativePathRaw);
                for (String seg : segments) {
                    ChildDoc next = findChildDocument(cr, treeUri, currentDocId, seg);
                    if (next == null || !next.isDirectory()) {
                        JSObject res = new JSObject();
                        res.put("files", new JSArray());
                        call.resolve(res);
                        return;
                    }
                    currentDocId = next.docId;
                }

                Uri childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, currentDocId);
                JSArray arr = new JSArray();
                try (Cursor cursor = cr.query(
                        childrenUri,
                        new String[]{
                                DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                                DocumentsContract.Document.COLUMN_MIME_TYPE,
                                DocumentsContract.Document.COLUMN_SIZE
                        },
                        null,
                        null,
                        null
                )) {
                    if (cursor != null) {
                        while (cursor.moveToNext()) {
                            JSObject item = new JSObject();
                            String name = cursor.getString(0);
                            String mime = cursor.getString(1);
                            long size = cursor.isNull(2) ? 0L : cursor.getLong(2);
                            item.put("name", name != null ? name : "");
                            item.put("mimeType", mime != null ? mime : "");
                            item.put("isDirectory", DocumentsContract.Document.MIME_TYPE_DIR.equals(mime));
                            item.put("sizeBytes", size);
                            arr.put(item);
                        }
                    }
                }

                JSObject res = new JSObject();
                res.put("files", arr);
                call.resolve(res);
            } catch (Exception e) {
                call.reject("ফোল্ডারের তালিকা পড়া যায়নি: " + safeMsg(e));
            }
        });
    }

    @PluginMethod
    public void releaseFolderPermission(PluginCall call) {
        String uriStr = call.getString("uri", "");
        if (uriStr != null && !uriStr.trim().isEmpty()) {
            try {
                Uri treeUri = Uri.parse(uriStr);
                getContext().getContentResolver().releasePersistableUriPermission(
                        treeUri,
                        Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                );
            } catch (Exception ignored) {
                // Best-effort cleanup
            }
        }
        JSObject res = new JSObject();
        res.put("ok", true);
        call.resolve(res);
    }

    private UriPermission findPersistedPermission(ContentResolver cr, Uri treeUri) {
        String target = treeUri.toString();
        for (UriPermission perm : cr.getPersistedUriPermissions()) {
            if (perm.getUri().toString().equals(target)) {
                return perm;
            }
        }
        return null;
    }

    private String resolveTreeDisplayName(ContentResolver cr, Uri treeUri, String rootDocId) {
        try {
            if (rootDocId != null && rootDocId.startsWith("primary:")) {
                String pathPart = rootDocId.substring("primary:".length()).trim();
                if (!pathPart.isEmpty()) {
                    return pathPart;
                }
            }
            Uri docUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, rootDocId);
            try (Cursor cursor = cr.query(
                    docUri,
                    new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME},
                    null,
                    null,
                    null
            )) {
                if (cursor != null && cursor.moveToFirst()) {
                    String name = cursor.getString(0);
                    if (name != null && !name.trim().isEmpty()) {
                        return name.trim();
                    }
                }
            }
        } catch (Exception ignored) {
            // Fall through to docId parsing
        }
        if (rootDocId != null && !rootDocId.isEmpty()) {
            int colon = rootDocId.indexOf(':');
            if (colon >= 0 && colon + 1 < rootDocId.length()) {
                return rootDocId.substring(colon + 1);
            }
            return rootDocId;
        }
        return "নির্বাচিত ফোল্ডার";
    }

    private ChildDoc findChildDocument(ContentResolver cr, Uri treeUri, String parentDocId, String name) {
        Uri childrenUri = DocumentsContract.buildChildDocumentsUriUsingTree(treeUri, parentDocId);
        try (Cursor cursor = cr.query(
                childrenUri,
                new String[]{
                        DocumentsContract.Document.COLUMN_DOCUMENT_ID,
                        DocumentsContract.Document.COLUMN_DISPLAY_NAME,
                        DocumentsContract.Document.COLUMN_MIME_TYPE,
                        DocumentsContract.Document.COLUMN_SIZE
                },
                null,
                null,
                null
        )) {
            if (cursor != null) {
                while (cursor.moveToNext()) {
                    String docName = cursor.getString(1);
                    if (name.equals(docName)) {
                        String docId = cursor.getString(0);
                        String mime = cursor.getString(2);
                        long size = cursor.isNull(3) ? 0L : cursor.getLong(3);
                        return new ChildDoc(docId, docName, mime != null ? mime : "", size);
                    }
                }
            }
        }
        return null;
    }

    private String findOrCreateSubfolder(ContentResolver cr, Uri treeUri, String parentDocId, String name) throws IOException {
        ChildDoc existing = findChildDocument(cr, treeUri, parentDocId, name);
        if (existing != null) {
            if (!existing.isDirectory()) {
                throw new IOException("\"" + name + "\" নামে একটি ফাইল আছে, ফোল্ডার তৈরি করা যাচ্ছে না।");
            }
            return existing.docId;
        }
        Uri parentUri = DocumentsContract.buildDocumentUriUsingTree(treeUri, parentDocId);
        Uri created = DocumentsContract.createDocument(
                cr,
                parentUri,
                DocumentsContract.Document.MIME_TYPE_DIR,
                name
        );
        if (created == null) {
            throw new IOException("\"" + name + "\" ফোল্ডার তৈরি করা যায়নি।");
        }
        return DocumentsContract.getDocumentId(created);
    }

    private ChildDoc traverseToFile(ContentResolver cr, Uri treeUri, String startDocId, List<String> segments) {
        String currentDocId = startDocId;
        for (int i = 0; i < segments.size(); i++) {
            ChildDoc child = findChildDocument(cr, treeUri, currentDocId, segments.get(i));
            if (child == null) {
                return null;
            }
            if (i < segments.size() - 1) {
                if (!child.isDirectory()) {
                    return null;
                }
                currentDocId = child.docId;
            } else {
                return child;
            }
        }
        return null;
    }

    private void writeBytesToDocument(ContentResolver cr, Uri targetUri, byte[] bytes) throws IOException {
        OutputStream os = null;
        try {
            try {
                os = cr.openOutputStream(targetUri, "rwt");
            } catch (Exception ignored) {
                os = null;
            }
            if (os == null) {
                try {
                    os = cr.openOutputStream(targetUri, "wt");
                } catch (Exception ignored) {
                    os = null;
                }
            }
            if (os == null) {
                os = cr.openOutputStream(targetUri, "w");
            }
            if (os == null) {
                throw new IOException("ফাইলটি লেখার জন্য খোলা যায়নি।");
            }
            os.write(bytes);
            os.flush();
        } finally {
            if (os != null) {
                try {
                    os.close();
                } catch (IOException ignored) {
                    // Ignore close errors
                }
            }
        }
    }

    private byte[] readAllBytes(ContentResolver cr, Uri docUri) throws IOException {
        try (InputStream is = cr.openInputStream(docUri)) {
            if (is == null) {
                throw new IOException("ফাইলটি পড়ার জন্য খোলা যায়নি।");
            }
            ByteArrayOutputStream buffer = new ByteArrayOutputStream();
            byte[] chunk = new byte[16384];
            int nRead;
            while ((nRead = is.read(chunk)) != -1) {
                buffer.write(chunk, 0, nRead);
            }
            return buffer.toByteArray();
        }
    }

    private static String sanitizeFolderName(String raw) {
        if (raw == null) return DEFAULT_SUBFOLDER;
        String cleaned = raw.trim().replace("\\", "").replace("/", "");
        if (cleaned.equals(".") || cleaned.equals("..")) {
            return DEFAULT_SUBFOLDER;
        }
        return cleaned;
    }

    private static List<String> parseSafePathSegments(String rawPath) {
        List<String> segments = new ArrayList<>();
        if (rawPath == null) return segments;
        String normalized = rawPath.replace("\\", "/");
        String[] parts = normalized.split("/");
        for (String p : parts) {
            String trimmed = p.trim();
            if (trimmed.isEmpty() || trimmed.equals(".") || trimmed.equals("..")) {
                continue;
            }
            segments.add(trimmed);
        }
        return segments;
    }

    private static String joinSegments(List<String> segments) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < segments.size(); i++) {
            if (i > 0) sb.append('/');
            sb.append(segments.get(i));
        }
        return sb.toString();
    }

    private static String inferMimeType(String fileName) {
        String lower = fileName.toLowerCase();
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".wav")) return "audio/wav";
        if (lower.endsWith(".mp3")) return "audio/mpeg";
        if (lower.endsWith(".m4a")) return "audio/mp4";
        if (lower.endsWith(".ogg")) return "audio/ogg";
        if (lower.endsWith(".webm")) return "audio/webm";
        if (lower.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    private static String safeMsg(Exception e) {
        String msg = e.getMessage();
        if (msg == null || msg.trim().isEmpty()) {
            return e.getClass().getSimpleName();
        }
        return msg.trim().length() > 140 ? msg.trim().substring(0, 140) : msg.trim();
    }
}
