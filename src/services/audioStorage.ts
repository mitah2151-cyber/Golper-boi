import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import {
  type AudioCacheRecord,
  clearAudioCacheRecords,
  clearWebAudioBlobs,
  deleteAudioCacheRecordsByStory,
  deleteAudioCacheRecordsByTrack,
  deleteWebAudioBlob,
  getAudioCacheRecord,
  inferAudioRecordMime,
  listAudioCacheRecords,
  loadWebAudioBlob,
  saveWebAudioBlob,
  upsertAudioCacheRecord,
} from './localDatabase';
import { encodeWavToMp3InWorker } from './mp3CompressionService';
import { clearServerAudioCache } from './geminiTtsClient';
import {
  buildBlockIdFromTrackAndIndex,
  clearAllBlockDurations,
  deleteBlockDurationsByTrack,
  extractWavDurationSeconds,
  loadBlockDurations,
  setBlockDuration,
  setBlockDurationsBatch,
} from './durationCache';
import { polishWavBytes } from '../utils/wavPolish';
import { loadAudioPolishPrefs } from './userLibraryService';

const FORCE_REGEN_BLOCKS_KEY = 'golper_boi_force_regen_blocks_v1';

function readForceRegenBlocks(): Set<string> {
  try {
    const raw = localStorage.getItem(FORCE_REGEN_BLOCKS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((x): x is string => typeof x === 'string'));
  } catch {
    return new Set();
  }
}

function writeForceRegenBlocks(set: Set<string>): void {
  try {
    if (set.size === 0) {
      localStorage.removeItem(FORCE_REGEN_BLOCKS_KEY);
    } else {
      localStorage.setItem(FORCE_REGEN_BLOCKS_KEY, JSON.stringify(Array.from(set)));
    }
  } catch {
    // Ignore storage issues
  }
}

export function markBlocksForFreshRegenerate(blockIds: string[]): void {
  if (blockIds.length === 0) return;
  const set = readForceRegenBlocks();
  for (const id of blockIds) {
    if (id) set.add(id);
  }
  writeForceRegenBlocks(set);
}

export function clearBlockFreshRegenerate(blockId: string): void {
  if (!blockId) return;
  const set = readForceRegenBlocks();
  if (set.delete(blockId)) {
    writeForceRegenBlocks(set);
  }
}

export function shouldForceRegenerateBlock(blockId: string): boolean {
  if (!blockId) return false;
  return readForceRegenBlocks().has(blockId);
}

export function clearAllFreshRegenerateMarks(): void {
  writeForceRegenBlocks(new Set());
}

function sanitizeSegment(input: string): string {
  const clean = input.replace(/[^a-zA-Z0-9_-]/g, '_');
  return clean.slice(0, 48) || 'item';
}

export function buildSceneAudioFilePath(
  storyId: string,
  trackId: string,
  blockIndex: number,
  mode: 'exp' | 'lite',
  sceneKey?: string,
  mimeType: string = 'audio/wav'
): string {
  const s = sanitizeSegment(storyId);
  const t = sanitizeSegment(trackId);
  const sceneNum = (blockIndex + 1).toString().padStart(2, '0');
  const ext = mimeType.includes('mpeg') || mimeType.includes('mp3') ? 'mp3' : 'wav';
  const parts = sceneKey ? sceneKey.split('::') : [];
  const langSegment = parts.length >= 3 ? `_${sanitizeSegment(parts[2])}` : '';
  return `audio/${s}/${t}/scene_${sceneNum}_${mode}${langSegment}.${ext}`;
}

function estimateBase64ByteLength(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64AudioToObjectUrl(
  base64: string,
  filePath: string,
  storedMime?: string
): string {
  const bytes = base64ToUint8Array(base64);
  const mime = inferAudioRecordMime(filePath, storedMime);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mime });
  return URL.createObjectURL(blob);
}

/**
 * Creates a temporary in-memory Blob URL for online-only engines (e.g. Google Free TTS)
 * without writing anything to phone Filesystem, SQLite, or IndexedDB.
 */
export function createEphemeralAudioObjectUrl(
  base64: string,
  mimeType: string = 'audio/mpeg'
): string {
  const bytes = base64ToUint8Array(base64);
  const normalizedMime = mimeType.includes('mpeg') || mimeType.includes('mp3')
    ? 'audio/mpeg'
    : 'audio/wav';
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: normalizedMime });
  return URL.createObjectURL(blob);
}

interface ParsedWavChunks {
  audioFormat: number;
  numChannels: number;
  sampleRate: number;
  bitsPerSample: number;
  pcmData: Uint8Array;
}

function parseWavChunks(bytes: Uint8Array): ParsedWavChunks {
  // Default canonical Gemini TTS format: 24kHz, 16-bit, mono PCM
  let audioFormat = 1;
  let numChannels = 1;
  let sampleRate = 24000;
  let bitsPerSample = 16;

  if (
    bytes.length < 44 ||
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) !== 'RIFF' ||
    String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) !== 'WAVE'
  ) {
    return {
      audioFormat,
      numChannels,
      sampleRate,
      bitsPerSample,
      pcmData: bytes,
    };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 12;
  let pcmData: Uint8Array = bytes.subarray(44);

  while (offset + 8 <= bytes.length) {
    const id = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
    const chunkSize = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    const dataEnd = Math.min(bytes.length, dataStart + chunkSize);

    if (id === 'fmt ' && chunkSize >= 16 && dataStart + 16 <= bytes.length) {
      audioFormat = view.getUint16(dataStart, true);
      numChannels = view.getUint16(dataStart + 2, true);
      sampleRate = view.getUint32(dataStart + 4, true);
      bitsPerSample = view.getUint16(dataStart + 14, true);
    } else if (id === 'data') {
      pcmData = bytes.subarray(dataStart, dataEnd);
    }

    offset = dataStart + chunkSize + (chunkSize % 2);
  }

  return { audioFormat, numChannels, sampleRate, bitsPerSample, pcmData };
}

export function mergeWavBase64Chunks(base64List: string[]): Uint8Array {
  if (base64List.length === 0) {
    throw new Error('একত্রিত করার জন্য কোনো অডিও পাওয়া যায়নি।');
  }
  if (base64List.length === 1) {
    return base64ToUint8Array(base64List[0]);
  }

  const parsedList = base64List.map((b64) => parseWavChunks(base64ToUint8Array(b64)));
  const fmt = parsedList[0];
  const totalPcmLen = parsedList.reduce((sum, p) => sum + p.pcmData.length, 0);

  const out = new Uint8Array(44 + totalPcmLen);
  const view = new DataView(out.buffer);
  const writeAscii = (pos: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      out[pos + i] = text.charCodeAt(i);
    }
  };

  const blockAlign = (fmt.numChannels * fmt.bitsPerSample) / 8;
  const byteRate = fmt.sampleRate * blockAlign;

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + totalPcmLen, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, fmt.audioFormat, true);
  view.setUint16(22, fmt.numChannels, true);
  view.setUint32(24, fmt.sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, fmt.bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, totalPcmLen, true);

  let writeOffset = 44;
  for (const part of parsedList) {
    out.set(part.pcmData, writeOffset);
    writeOffset += part.pcmData.length;
  }

  return out;
}

export async function exportMergedTrackWavFile(params: {
  storyId: string;
  trackId: string;
  filename: string;
  shareTitle: string;
}): Promise<string> {
  const records = (await listAudioCacheRecords(params.storyId))
    .filter((r) => r.trackId === params.trackId)
    .sort((a, b) => a.blockIndex - b.blockIndex);

  if (records.length === 0) {
    throw new Error('এই পর্বের কোনো অডিও এখনো ডিভাইসে ডাউনলোড করা হয়নি।');
  }

  // Deduplicate by blockIndex (prefer 'exp' if both exist)
  const byBlock = new Map<number, AudioCacheRecord>();
  for (const rec of records) {
    const existing = byBlock.get(rec.blockIndex);
    if (!existing || rec.sceneKey.endsWith('::exp')) {
      byBlock.set(rec.blockIndex, rec);
    }
  }

  const orderedAll = Array.from(byBlock.values()).sort(
    (a, b) => a.blockIndex - b.blockIndex
  );
  const mp3Records = orderedAll.filter((r) =>
    r.filePath.toLowerCase().endsWith('.mp3')
  );
  const wavRecords = orderedAll.filter(
    (r) => !r.filePath.toLowerCase().endsWith('.mp3')
  );
  const isAllMp3 = mp3Records.length === orderedAll.length;
  const isMixed = mp3Records.length > 0 && wavRecords.length > 0;

  const base64Chunks: string[] = [];
  for (const rec of orderedAll) {
    const b64 = await readSceneAudioBase64ForBackup(rec.filePath);
    if (b64) base64Chunks.push(b64);
  }

  if (base64Chunks.length === 0) {
    throw new Error('অডিও ফাইলগুলো খুঁজে পাওয়া যায়নি।');
  }

  const hasMp3 = isAllMp3;
  let mergedBytes: Uint8Array;
  let outFilename = params.filename;
  let outMime = 'audio/wav';

  if (isAllMp3) {
    const mp3Arrays = base64Chunks.map((b) => base64ToUint8Array(b));
    const totalLen = mp3Arrays.reduce((sum, arr) => sum + arr.length, 0);
    mergedBytes = new Uint8Array(totalLen);
    let offset = 0;
    for (const arr of mp3Arrays) {
      mergedBytes.set(arr, offset);
      offset += arr.length;
    }
    outFilename = outFilename.replace(/\.wav$/i, '.mp3');
    outMime = 'audio/mpeg';
  } else if (!isMixed) {
    mergedBytes = mergeWavBase64Chunks(base64Chunks);
  } else {
    // Mixed WAV (Gemini) + MP3 (Google Free) blocks: decode each via AudioContext and merge into a single 24kHz WAV
    const targetRate = 24000;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx({ sampleRate: targetRate });
    try {
      const pcmBuffers: Float32Array[] = [];
      let totalSamples = 0;
      for (const b64 of base64Chunks) {
        const rawBytes = base64ToUint8Array(b64);
        const ab = rawBytes.buffer.slice(
          rawBytes.byteOffset,
          rawBytes.byteOffset + rawBytes.byteLength
        ) as ArrayBuffer;
        const decoded = await ctx.decodeAudioData(ab);
        let channelData = decoded.getChannelData(0);
        if (decoded.sampleRate !== targetRate) {
          const offline = new OfflineAudioContext(
            1,
            Math.max(1, Math.ceil(decoded.duration * targetRate)),
            targetRate
          );
          const src = offline.createBufferSource();
          src.buffer = decoded;
          src.connect(offline.destination);
          src.start(0);
          const resampled = await offline.startRendering();
          channelData = resampled.getChannelData(0);
        }
        pcmBuffers.push(channelData);
        totalSamples += channelData.length;
      }

      const dataSize = totalSamples * 2;
      const out = new Uint8Array(44 + dataSize);
      const view = new DataView(out.buffer);
      const writeAscii = (pos: number, text: string) => {
        for (let i = 0; i < text.length; i++) out[pos + i] = text.charCodeAt(i);
      };
      writeAscii(0, 'RIFF');
      view.setUint32(4, 36 + dataSize, true);
      writeAscii(8, 'WAVE');
      writeAscii(12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, 1, true);
      view.setUint32(24, targetRate, true);
      view.setUint32(28, targetRate * 2, true);
      view.setUint16(32, 2, true);
      view.setUint16(34, 16, true);
      writeAscii(36, 'data');
      view.setUint32(40, dataSize, true);

      let bytePos = 44;
      for (const buf of pcmBuffers) {
        for (let i = 0; i < buf.length; i++) {
          const s = Math.max(-1, Math.min(1, buf[i]));
          view.setInt16(bytePos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
          bytePos += 2;
        }
      }
      mergedBytes = out;
    } finally {
      await ctx.close().catch(() => undefined);
    }
  }

  if (Capacitor.isNativePlatform()) {
    const base64Merged = uint8ArrayToBase64(mergedBytes);
    const saved = await Filesystem.writeFile({
      path: outFilename,
      data: base64Merged,
      directory: Directory.Cache,
      recursive: true,
    });
    try {
      await Share.share({
        title: params.shareTitle,
        url: saved.uri,
        dialogTitle: 'অডিও ফাইল সংরক্ষণ বা শেয়ার করুন',
      });
      return `অডিও (${hasMp3 ? '.mp3' : '.wav'}) শেয়ার মেনুতে পাঠানো হয়েছে`;
    } catch {
      await Filesystem.writeFile({
        path: `MadamAudioStudio/${outFilename}`,
        data: base64Merged,
        directory: Directory.Documents,
        recursive: true,
      }).catch(() => undefined);
      return `Documents/MadamAudioStudio/${outFilename} হিসেবে সংরক্ষিত`;
    }
  }

  const blob = new Blob([mergedBytes.buffer as ArrayBuffer], { type: outMime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = outFilename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return `অডিও (${hasMp3 ? '.mp3' : '.wav'}) ডাউনলোড শুরু হয়েছে`;
}

export function isValidAudioBytes(bytes: Uint8Array, mimeType = 'audio/wav'): boolean {
  if (!bytes || bytes.length < 64) return false;
  const mime = mimeType.toLowerCase();
  if (mime.includes('wav')) {
    return (
      bytes.length >= 44 &&
      String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === 'RIFF' &&
      String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === 'WAVE'
    );
  }
  if (mime.includes('mpeg') || mime.includes('mp3')) {
    const isId3 = String.fromCharCode(bytes[0], bytes[1], bytes[2]) === 'ID3';
    const isMpegSync = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
    return bytes.length >= 128 && (isId3 || isMpegSync);
  }
  return bytes.length >= 128;
}

async function hasStoredAudioFile(filePath: string): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      const stat = await Filesystem.stat({
        path: filePath,
        directory: Directory.Data,
      });
      return Number(stat.size ?? 0) >= 64;
    } catch {
      return false;
    }
  }
  try {
    const base64 = await loadWebAudioBlob(filePath);
    return Boolean(base64 && base64.length >= 96);
  } catch {
    return false;
  }
}

export function extractAudioLangBucket(sceneKeyOrLang?: string): string {
  if (!sceneKeyOrLang) return 'default';
  if (sceneKeyOrLang === 'auto' || sceneKeyOrLang === 'bn-BD') return 'default';
  if (/^[a-z]{2}-[A-Z]{2}$/.test(sceneKeyOrLang)) return sceneKeyOrLang;
  const parts = sceneKeyOrLang.split('::');
  const found = parts.find((p) => /^[a-z]{2}-[A-Z]{2}$/.test(p));
  if (!found || found === 'bn-BD') return 'default';
  return found;
}

export async function findExistingValidAudioRecord(params: {
  sceneKey: string;
  storyId: string;
  trackId: string;
  blockIndex: number;
}): Promise<AudioCacheRecord | null> {
  const targetLangBucket = extractAudioLangBucket(params.sceneKey);
  const exact = await getAudioCacheRecord(params.sceneKey);
  if (
    exact &&
    isGeminiOrCartesiaModel(exact.modelUsed) &&
    (await hasStoredAudioFile(exact.filePath))
  ) {
    return exact;
  }
  try {
    const storyRecords = await listAudioCacheRecords(params.storyId);
    const sameBlock = storyRecords
      .filter(
        (rec) =>
          rec.trackId === params.trackId &&
          rec.blockIndex === params.blockIndex &&
          extractAudioLangBucket(rec.sceneKey) === targetLangBucket &&
          isGeminiOrCartesiaModel(rec.modelUsed)
      )
      .sort((a, b) =>
        String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
      );
    for (const rec of sameBlock) {
      if (await hasStoredAudioFile(rec.filePath)) {
        return rec;
      }
    }
  } catch {
    // Non-fatal fallback
  }
  return null;
}

export async function saveSceneAudioToStorage(params: {
  sceneKey: string;
  storyId: string;
  trackId: string;
  blockIndex: number;
  mode: 'exp' | 'lite';
  modelUsed: string;
  base64Wav: string;
  mimeType?: string;
  overwrite?: boolean;
  onDuplicateSkipped?: () => void;
}): Promise<AudioCacheRecord> {
  if (!isGeminiOrCartesiaModel(params.modelUsed)) {
    throw new Error('শুধু Gemini 3.8, Cartesia এবং Gemini 2.5 ভয়েস অফলাইনে সংরক্ষণ করা হয়।');
  }
  // Never save a second copy for the same story block unless overwrite is explicitly requested
  if (!params.overwrite) {
    const existing = await findExistingValidAudioRecord({
      sceneKey: params.sceneKey,
      storyId: params.storyId,
      trackId: params.trackId,
      blockIndex: params.blockIndex,
    });
    if (existing) {
      params.onDuplicateSkipped?.();
      return existing;
    }
  }
  const mime = params.mimeType ?? 'audio/wav';
  const rawBytes = base64ToUint8Array(params.base64Wav);
  if (!isValidAudioBytes(rawBytes, mime)) {
    throw new Error('তৈরি হওয়া অডিও ফাইলটি সঠিক নয় বা খালি—সংরক্ষণ করা হয়নি।');
  }

  const prefs = loadAudioPolishPrefs();
  let finalMime =
    mime.toLowerCase().includes('mpeg') || mime.toLowerCase().includes('mp3')
      ? 'audio/mpeg'
      : 'audio/wav';
  let finalBytes = rawBytes;
  let finalBase64 = params.base64Wav;
  if (finalMime === 'audio/wav') {
    try {
      if (prefs.normalizeVolume || prefs.trimSilence) {
        const polished = polishWavBytes(rawBytes, {
          normalizeVolume: prefs.normalizeVolume,
          trimSilence: prefs.trimSilence,
        });
        if (polished !== rawBytes && isValidAudioBytes(polished, finalMime)) {
          finalBytes = polished;
          finalBase64 = uint8ArrayToBase64(polished);
        }
      }
    } catch {
      // Keep raw bytes safely if WAV polish cannot run on an unusual header
      finalBytes = rawBytes;
      finalBase64 = params.base64Wav;
    }
  }

  // Capture exact WAV duration BEFORE MP3 encoding so encoder delay never drifts display time
  const exactDurationSec =
    finalMime === 'audio/wav' ? extractWavDurationSeconds(finalBytes) : null;

  // Compress ONLY the final clip right before storage save; fall back silently to WAV on failure
  if (finalMime === 'audio/wav' && prefs.audioCompressionEnabled) {
    try {
      const encoded = await encodeWavToMp3InWorker(
        finalBytes,
        prefs.audioCompressionBitrate
      );
      if (
        isValidAudioBytes(encoded.mp3Bytes, 'audio/mpeg') &&
        encoded.mp3Bytes.byteLength < finalBytes.byteLength
      ) {
        finalBytes = encoded.mp3Bytes;
        finalBase64 = uint8ArrayToBase64(encoded.mp3Bytes);
        finalMime = 'audio/mpeg';
      }
    } catch (err) {
      console.warn('[mp3Compression] Save-time encode failed, keeping WAV:', err);
    }
  }

  const filePath = buildSceneAudioFilePath(
    params.storyId,
    params.trackId,
    params.blockIndex,
    params.mode,
    params.sceneKey,
    finalMime
  );
  const sizeBytes = finalBytes.byteLength || estimateBase64ByteLength(finalBase64);

  try {
    if (Capacitor.isNativePlatform()) {
      await Filesystem.writeFile({
        path: filePath,
        data: finalBase64,
        directory: Directory.Data,
        recursive: true,
      });
    } else {
      await saveWebAudioBlob(filePath, finalBase64);
    }

    const record: AudioCacheRecord = {
      sceneKey: params.sceneKey,
      storyId: params.storyId,
      trackId: params.trackId,
      blockIndex: params.blockIndex,
      filePath,
      modelUsed: params.modelUsed,
      sizeBytes,
      createdAt: new Date().toISOString(),
      mimeType: finalMime,
      ...(exactDurationSec && exactDurationSec > 0.1
        ? { durationSec: exactDurationSec }
        : {}),
    };

    await upsertAudioCacheRecord(record);
    if (exactDurationSec && exactDurationSec > 0.1) {
      setBlockDuration(
        buildBlockIdFromTrackAndIndex(params.trackId, params.blockIndex),
        exactDurationSec,
        { sceneKey: params.sceneKey }
      );
    }
    return record;
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`অফলাইন স্টোরেজে অডিও সংরক্ষণ করা যায়নি: ${detail}`);
  }
}

export interface ResolvedAudioSource {
  url: string;
  nativeUri?: string;
  isObjectUrl: boolean;
  record: AudioCacheRecord;
}

export async function requestPersistentBrowserStorage(): Promise<boolean> {
  try {
    if (
      !Capacitor.isNativePlatform() &&
      typeof navigator !== 'undefined' &&
      navigator.storage &&
      typeof navigator.storage.persist === 'function'
    ) {
      const already = await navigator.storage.persisted?.();
      if (already) return true;
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore unsupported storage.persist
  }
  return false;
}

async function resolveCachedRecordSource(
  record: AudioCacheRecord
): Promise<ResolvedAudioSource | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Filesystem.stat({
        path: record.filePath,
        directory: Directory.Data,
      });
      const uriRes = await Filesystem.getUri({
        path: record.filePath,
        directory: Directory.Data,
      });
      return {
        url: Capacitor.convertFileSrc(uriRes.uri),
        nativeUri: uriRes.uri,
        isObjectUrl: false,
        record,
      };
    } catch {
      return null;
    }
  }

  const base64 = await loadWebAudioBlob(record.filePath);
  if (!base64) return null;
  return {
    url: base64AudioToObjectUrl(base64, record.filePath, record.mimeType),
    isObjectUrl: true,
    record,
  };
}

export async function resolveCachedSceneAudio(
  sceneKey: string
): Promise<ResolvedAudioSource | null> {
  const record = await getAudioCacheRecord(sceneKey);
  if (!record) return null;
  return resolveCachedRecordSource(record);
}

/**
 * Checks primary sceneKey first, then alternate mode key (exp <-> lite).
 * Guarantees that any clip already saved in storage (especially Gemini 3.8 WAV)
 * is replayed immediately with 0 new API credits even if Drama/Lite is toggled.
 */
export async function resolveAnyModeCachedSceneAudio(
  primaryKey: string,
  alternateKey?: string
): Promise<ResolvedAudioSource | null> {
  const checkKey = async (key: string): Promise<ResolvedAudioSource | null> => {
    const found = await resolveCachedSceneAudio(key);
    if (!found) return null;
    // Only Gemini and Cartesia voices are kept/served offline; ignore any legacy non-Gemini/Cartesia clips
    if (!isGeminiOrCartesiaModel(found.record.modelUsed)) {
      if (found.isObjectUrl) URL.revokeObjectURL(found.url);
      return null;
    }
    return found;
  };

  const primary = await checkKey(primaryKey);
  if (primary) return primary;

  if (alternateKey && alternateKey !== primaryKey) {
    const alt = await checkKey(alternateKey);
    if (alt) return alt;
  }

  return null;
}

/**
 * Resolves offline-cached audio for a specific block regardless of which TTS engine,
 * Drama/Lite mode, or cache key suffix originally generated it.
 * Checks exact primary/alternate keys first, then falls back to any valid
 * Gemini/Cartesia record saved for the same (storyId, trackId, blockIndex).
 */
export async function resolveOfflineAudioForBlock(params: {
  primaryKey: string;
  alternateKey?: string;
  storyId: string;
  trackId: string;
  blockIndex: number;
  preferredLang?: string;
}): Promise<ResolvedAudioSource | null> {
  const exact = await resolveAnyModeCachedSceneAudio(
    params.primaryKey,
    params.alternateKey
  );
  if (exact) return exact;

  const targetLangBucket = params.preferredLang
    ? extractAudioLangBucket(params.preferredLang)
    : extractAudioLangBucket(params.primaryKey);

  try {
    const allStoryRecords = await listAudioCacheRecords(params.storyId);
    const matches = allStoryRecords.filter(
      (rec) =>
        rec.trackId === params.trackId &&
        rec.blockIndex === params.blockIndex &&
        extractAudioLangBucket(rec.sceneKey) === targetLangBucket &&
        isGeminiOrCartesiaModel(rec.modelUsed)
    );
    if (matches.length === 0) return null;

    matches.sort((a, b) =>
      String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
    );

    for (const rec of matches) {
      const resolved = await resolveCachedRecordSource(rec);
      if (resolved) return resolved;
    }
  } catch {
    // Non-fatal fallback miss
  }

  return null;
}

export async function readSceneAudioBase64ForBackup(
  filePath: string
): Promise<string | null> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await Filesystem.readFile({
        path: filePath,
        directory: Directory.Data,
      });
      return typeof res.data === 'string' ? res.data : null;
    } catch {
      return null;
    }
  }
  return loadWebAudioBlob(filePath);
}

export async function restoreSceneAudioFromBackup(
  record: AudioCacheRecord,
  base64Wav: string,
  options?: { overwrite?: boolean }
): Promise<boolean> {
  // Enforce strict Gemini/Cartesia-only offline policy on backup restore as well
  if (!isGeminiOrCartesiaModel(record.modelUsed)) {
    return false;
  }
  if (!options?.overwrite) {
    const existing = await findExistingValidAudioRecord({
      sceneKey: record.sceneKey,
      storyId: record.storyId,
      trackId: record.trackId,
      blockIndex: record.blockIndex,
    });
    if (existing) {
      return false;
    }
  }
  const inferredMime = inferAudioRecordMime(record.filePath, record.mimeType);
  let restoredDurationSec =
    typeof record.durationSec === 'number' && record.durationSec > 0.1
      ? record.durationSec
      : null;

  if (!restoredDurationSec && inferredMime === 'audio/wav') {
    try {
      const rawBytes = base64ToUint8Array(base64Wav);
      restoredDurationSec = extractWavDurationSeconds(rawBytes);
    } catch {
      restoredDurationSec = null;
    }
  }

  const normalizedRecord: AudioCacheRecord = {
    ...record,
    mimeType: inferredMime,
    ...(restoredDurationSec && restoredDurationSec > 0.1
      ? { durationSec: restoredDurationSec }
      : {}),
  };

  if (Capacitor.isNativePlatform()) {
    await Filesystem.writeFile({
      path: normalizedRecord.filePath,
      data: base64Wav,
      directory: Directory.Data,
      recursive: true,
    });
  } else {
    await saveWebAudioBlob(normalizedRecord.filePath, base64Wav);
  }
  await upsertAudioCacheRecord(normalizedRecord);
  if (restoredDurationSec && restoredDurationSec > 0.1) {
    setBlockDuration(
      buildBlockIdFromTrackAndIndex(
        normalizedRecord.trackId,
        normalizedRecord.blockIndex
      ),
      restoredDurationSec,
      { sceneKey: normalizedRecord.sceneKey }
    );
  }
  return true;
}

async function removePhysicalFile(filePath: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Filesystem.deleteFile({
      path: filePath,
      directory: Directory.Data,
    }).catch(() => undefined);
    return;
  }
  await deleteWebAudioBlob(filePath);
}

export async function deleteTrackAudio(trackId: string): Promise<void> {
  const all = await listAudioCacheRecords();
  const matching = all.filter((r) => r.trackId === trackId);
  for (const rec of matching) {
    await removePhysicalFile(rec.filePath);
  }
  await deleteAudioCacheRecordsByTrack(trackId);
  deleteBlockDurationsByTrack(trackId);
}

export async function deleteStoryAudio(storyId: string): Promise<void> {
  const records = await listAudioCacheRecords(storyId);
  const trackIds = new Set<string>();
  for (const rec of records) {
    trackIds.add(rec.trackId);
    await removePhysicalFile(rec.filePath);
  }
  await deleteAudioCacheRecordsByStory(storyId);
  for (const tid of trackIds) {
    deleteBlockDurationsByTrack(tid);
  }
}

export async function clearAllAudioStorage(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Filesystem.rmdir({
      path: 'audio',
      directory: Directory.Data,
      recursive: true,
    }).catch(() => undefined);
  } else {
    await clearWebAudioBlobs();
  }
  await clearAudioCacheRecords();
  clearAllBlockDurations();
  clearAllFreshRegenerateMarks();
  await clearServerAudioCache();
}

/**
 * Quietly computes and persists exact WAV durations for any already-cached
 * audio files that do not yet have a stored duration entry.
 */
export async function backfillCachedAudioDurations(): Promise<number> {
  try {
    const records = await listAudioCacheRecords();
    const existing = loadBlockDurations();
    const batch: Array<{ blockId: string; sceneKey: string; durationSec: number }> = [];

    for (const rec of records) {
      const blockId = buildBlockIdFromTrackAndIndex(rec.trackId, rec.blockIndex);
      if (existing[blockId] !== undefined && existing[blockId] > 0.1) {
        continue;
      }
      if (typeof rec.durationSec === 'number' && rec.durationSec > 0.1) {
        batch.push({
          blockId,
          sceneKey: rec.sceneKey,
          durationSec: rec.durationSec,
        });
        continue;
      }
      if (inferAudioRecordMime(rec.filePath, rec.mimeType) !== 'audio/wav') {
        continue;
      }
      let wavDur: number | null = null;
      try {
        const b64 = await readSceneAudioBase64ForBackup(rec.filePath);
        if (b64) {
          wavDur = extractWavDurationSeconds(base64ToUint8Array(b64));
        }
      } catch {
        wavDur = null;
      }
      if ((!wavDur || wavDur <= 0.1) && rec.sizeBytes > 44) {
        // Canonical Gemini 24kHz 16-bit mono PCM fallback (48,000 bytes/sec)
        wavDur = (rec.sizeBytes - 44) / 48000;
      }
      if (wavDur && wavDur > 0.1 && Number.isFinite(wavDur)) {
        batch.push({ blockId, sceneKey: rec.sceneKey, durationSec: wavDur });
      }
    }

    if (batch.length > 0) {
      setBlockDurationsBatch(batch);
    }
    return batch.length;
  } catch {
    return 0;
  }
}

const ONLINE_ONLY_DENY_PATTERNS = [
  'meta',
  'agora',
  'sarvam',
  'google-free',
  'google_free',
  'device',
  'free',
  'bulbul',
  'muse',
];

export function isGeminiOrCartesiaModel(modelUsed?: string): boolean {
  const m = String(modelUsed ?? '').trim().toLowerCase();
  if (!m) return false;
  if (ONLINE_ONLY_DENY_PATTERNS.some((deny) => m.includes(deny))) {
    return false;
  }
  return (
    m.startsWith('gemini') ||
    m.includes('cartesia') ||
    m.startsWith('sonic')
  );
}

/**
 * Deletes every locally saved voice clip created by engines other than
 * Gemini TTS or Cartesia Sonic TTS (e.g., Google Free TTS / legacy clips).
 */
export async function deleteNonGeminiCartesiaAudio(): Promise<{
  deletedCount: number;
  freedBytes: number;
}> {
  const all = await listAudioCacheRecords();
  const toDelete = all.filter((rec) => !isGeminiOrCartesiaModel(rec.modelUsed));
  if (toDelete.length === 0) {
    return { deletedCount: 0, freedBytes: 0 };
  }

  let freedBytes = 0;
  const affectedTrackIds = new Set<string>();
  const keptRecords: AudioCacheRecord[] = [];
  const deleteKeys = new Set<string>();
  const keptFilePaths = new Set<string>();

  for (const rec of all) {
    if (isGeminiOrCartesiaModel(rec.modelUsed)) {
      keptRecords.push(rec);
      keptFilePaths.add(rec.filePath);
    }
  }

  for (const rec of all) {
    if (!isGeminiOrCartesiaModel(rec.modelUsed)) {
      deleteKeys.add(rec.sceneKey);
      freedBytes += rec.sizeBytes;
      affectedTrackIds.add(rec.trackId);
      if (!keptFilePaths.has(rec.filePath)) {
        await removePhysicalFile(rec.filePath);
      }
    }
  }

  // Rewrite metadata cleanly by clearing records and re-inserting only Gemini/Cartesia records
  // (or deleting per-track if all clips in a track were non-Gemini/Cartesia).
  if (keptRecords.length === 0) {
    await clearAudioCacheRecords();
  } else {
    const keptTrackIds = new Set(keptRecords.map((r) => r.trackId));
    const fullyDeletedTracks = Array.from(affectedTrackIds).filter(
      (tid) => !keptTrackIds.has(tid)
    );
    const mixedTracks = Array.from(affectedTrackIds).filter((tid) =>
      keptTrackIds.has(tid)
    );
    for (const tid of fullyDeletedTracks) {
      await deleteAudioCacheRecordsByTrack(tid);
    }
    for (const tid of mixedTracks) {
      await deleteAudioCacheRecordsByTrack(tid);
      const keepForTrack = keptRecords.filter((r) => r.trackId === tid);
      for (const rec of keepForTrack) {
        await upsertAudioCacheRecord(rec);
      }
    }
  }

  return { deletedCount: deleteKeys.size, freedBytes };
}

export interface StoryStorageBreakdown {
  storyId: string;
  clipCount: number;
  totalBytes: number;
}

export async function getAudioStorageSummary(): Promise<{
  totalClips: number;
  totalBytes: number;
  otherClipsCount: number;
  otherBytes: number;
  byStory: StoryStorageBreakdown[];
  byTrackId: Map<string, number>;
}> {
  const records = await listAudioCacheRecords();
  const storyMap = new Map<string, StoryStorageBreakdown>();
  const byTrackId = new Map<string, number>();
  let totalBytes = 0;
  let otherClipsCount = 0;
  let otherBytes = 0;

  for (const r of records) {
    totalBytes += r.sizeBytes;
    if (!isGeminiOrCartesiaModel(r.modelUsed)) {
      otherClipsCount += 1;
      otherBytes += r.sizeBytes;
    }
    const existing = storyMap.get(r.storyId) ?? {
      storyId: r.storyId,
      clipCount: 0,
      totalBytes: 0,
    };
    existing.clipCount += 1;
    existing.totalBytes += r.sizeBytes;
    storyMap.set(r.storyId, existing);

    byTrackId.set(r.trackId, (byTrackId.get(r.trackId) ?? 0) + 1);
  }

  return {
    totalClips: records.length,
    totalBytes,
    otherClipsCount,
    otherBytes,
    byStory: Array.from(storyMap.values()),
    byTrackId,
  };
}

export function formatBytesBn(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
