import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import {
  buildBlockIdFromTrackAndIndex,
  extractWavDurationSeconds,
  setBlockDuration,
} from './durationCache';
import {
  type AudioCacheRecord,
  inferAudioRecordMime,
  listAudioCacheRecords,
  saveWebAudioBlob,
  upsertAudioCacheRecord,
} from './localDatabase';
import {
  type AudioCompressionBitrate,
  loadAudioPolishPrefs,
} from './userLibraryService';

export interface Mp3EncodeResult {
  mp3Bytes: Uint8Array;
  sampleRate: number;
  sourceDurationSec: number;
}

export interface WavCompressionEstimate {
  wavClipCount: number;
  totalWavBytes: number;
  estimatedMp3Bytes: number;
  bitrateKbps: AudioCompressionBitrate;
}

export interface BatchCompressionResult {
  convertedCount: number;
  skippedCount: number;
  failedCount: number;
  totalWavClips: number;
  bytesBefore: number;
  bytesAfter: number;
  cancelled: boolean;
}

interface WorkerPendingJob {
  resolve: (result: Mp3EncodeResult) => void;
  reject: (err: Error) => void;
  onProgress?: (percent: number) => void;
}

let workerInstance: Worker | null = null;
let jobSeq = 0;
const pendingJobs = new Map<number, WorkerPendingJob>();

function getOrCreateEncoderWorker(): Worker {
  if (workerInstance) return workerInstance;
  // Relative URL works on root deploys, Capacitor Android, and GitHub Pages subpaths
  const workerUrl = new URL('./workers/mp3EncoderWorker.js', window.location.href).href;
  const worker = new Worker(workerUrl);

  worker.onmessage = (ev: MessageEvent) => {
    const data = ev.data as {
      id?: number;
      type?: 'progress' | 'done' | 'error';
      percent?: number;
      mp3Buffer?: ArrayBuffer;
      sampleRate?: number;
      sourceDurationSec?: number;
      error?: string;
    };
    const id = data?.id;
    if (typeof id !== 'number') return;
    const job = pendingJobs.get(id);
    if (!job) return;

    if (data.type === 'progress') {
      job.onProgress?.(typeof data.percent === 'number' ? data.percent : 0);
      return;
    }

    pendingJobs.delete(id);
    if (data.type === 'done' && data.mp3Buffer instanceof ArrayBuffer) {
      job.resolve({
        mp3Bytes: new Uint8Array(data.mp3Buffer),
        sampleRate: typeof data.sampleRate === 'number' ? data.sampleRate : 24000,
        sourceDurationSec:
          typeof data.sourceDurationSec === 'number' ? data.sourceDurationSec : 0,
      });
      return;
    }

    job.reject(new Error(data.error || 'MP3 encoding failed'));
  };

  worker.onerror = (ev) => {
    const err = new Error(ev?.message || 'MP3 Web Worker error');
    for (const [id, job] of pendingJobs.entries()) {
      pendingJobs.delete(id);
      job.reject(err);
    }
    try {
      worker.terminate();
    } catch {
      // Ignore
    }
    workerInstance = null;
  };

  workerInstance = worker;
  return worker;
}

export function encodeWavToMp3InWorker(
  wavBytes: Uint8Array,
  bitrateKbps: AudioCompressionBitrate = 64,
  onProgress?: (percent: number) => void
): Promise<Mp3EncodeResult> {
  return new Promise((resolve, reject) => {
    if (typeof Worker === 'undefined') {
      reject(new Error('Web Worker not supported'));
      return;
    }
    let worker: Worker;
    try {
      worker = getOrCreateEncoderWorker();
    } catch (err) {
      reject(err instanceof Error ? err : new Error(String(err)));
      return;
    }

    const id = ++jobSeq;
    // Copy slice so transferring never detaches caller's WAV buffer
    const copyBuf = wavBytes.buffer.slice(
      wavBytes.byteOffset,
      wavBytes.byteOffset + wavBytes.byteLength
    ) as ArrayBuffer;

    pendingJobs.set(id, { resolve, reject, onProgress });
    try {
      worker.postMessage({ id, wavBuffer: copyBuf, bitrateKbps }, [copyBuf]);
    } catch (err) {
      pendingJobs.delete(id);
      reject(err instanceof Error ? err : new Error(String(err)));
    }
  });
}

function isValidMp3HeaderBytes(bytes: Uint8Array): boolean {
  if (!bytes || bytes.length < 128) return false;
  const isId3 = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
  const isMpegSync = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
  return isId3 || isMpegSync;
}

function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function decodeMp3DurationSeconds(mp3Bytes: Uint8Array): Promise<number | null> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  const ctx = new AudioCtx();
  try {
    const ab = mp3Bytes.buffer.slice(
      mp3Bytes.byteOffset,
      mp3Bytes.byteOffset + mp3Bytes.byteLength
    ) as ArrayBuffer;
    const decoded = await ctx.decodeAudioData(ab);
    return Number.isFinite(decoded.duration) && decoded.duration > 0
      ? decoded.duration
      : null;
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

async function readAudioFileBase64(filePath: string): Promise<string | null> {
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
  const { loadWebAudioBlob } = await import('./localDatabase');
  return loadWebAudioBlob(filePath);
}

async function verifySavedFileExists(filePath: string): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      const stat = await Filesystem.stat({
        path: filePath,
        directory: Directory.Data,
      });
      return Number(stat.size ?? 0) >= 128;
    } catch {
      return false;
    }
  }
  const { loadWebAudioBlob } = await import('./localDatabase');
  const data = await loadWebAudioBlob(filePath);
  return Boolean(data && data.length >= 160);
}

async function removeOldFile(filePath: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await Filesystem.deleteFile({
      path: filePath,
      directory: Directory.Data,
    }).catch(() => undefined);
    return;
  }
  const { deleteWebAudioBlob } = await import('./localDatabase');
  await deleteWebAudioBlob(filePath);
}

function isWavRecord(rec: AudioCacheRecord): boolean {
  const mime = inferAudioRecordMime(rec.filePath, rec.mimeType);
  return mime === 'audio/wav' || rec.filePath.toLowerCase().endsWith('.wav');
}

export async function estimateWavCompressionSavings(
  bitrateOverride?: AudioCompressionBitrate
): Promise<WavCompressionEstimate> {
  const prefs = loadAudioPolishPrefs();
  const bitrateKbps = bitrateOverride ?? prefs.audioCompressionBitrate;
  const records = await listAudioCacheRecords();
  const wavRecords = records.filter(isWavRecord);

  let totalWavBytes = 0;
  let estimatedMp3Bytes = 0;

  for (const rec of wavRecords) {
    const wavBytes = Math.max(0, Number(rec.sizeBytes) || 0);
    totalWavBytes += wavBytes;

    // Canonical Gemini TTS: 24 kHz 16-bit mono PCM = 48,000 bytes/sec
    const estDurationSec =
      typeof rec.durationSec === 'number' && rec.durationSec > 0.1
        ? rec.durationSec
        : wavBytes > 44
          ? (wavBytes - 44) / 48000
          : 0;

    // CBR MP3 size = durationSec * (bitrateKbps * 1000 / 8) + tiny frame/header overhead (~1-2%)
    const mp3Est =
      estDurationSec > 0
        ? Math.min(wavBytes, Math.ceil(estDurationSec * ((bitrateKbps * 1000) / 8) * 1.03) + 256)
        : Math.round(wavBytes * (bitrateKbps / 384));
    estimatedMp3Bytes += mp3Est;
  }

  return {
    wavClipCount: wavRecords.length,
    totalWavBytes,
    estimatedMp3Bytes,
    bitrateKbps,
  };
}

export async function compressExistingWavClips(params: {
  bitrateKbps?: AudioCompressionBitrate;
  shouldCancel: () => boolean;
  onProgress: (percent: number, label: string) => void;
}): Promise<BatchCompressionResult> {
  const prefs = loadAudioPolishPrefs();
  const bitrateKbps = params.bitrateKbps ?? prefs.audioCompressionBitrate;
  const allRecords = await listAudioCacheRecords();
  const wavRecords = allRecords.filter(isWavRecord);

  let convertedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  let bytesBefore = 0;
  let bytesAfter = 0;
  let cancelled = false;

  const total = wavRecords.length;
  for (let i = 0; i < total; i++) {
    if (params.shouldCancel()) {
      cancelled = true;
      break;
    }

    const rec = wavRecords[i];
    const basePct = Math.round((i / Math.max(1, total)) * 100);
    params.onProgress(basePct, `সংকোচন হচ্ছে (${i + 1}/${total})...`);

    const wavBase64 = await readAudioFileBase64(rec.filePath);
    if (!wavBase64) {
      skippedCount++;
      continue;
    }

    let wavBytes: Uint8Array;
    try {
      wavBytes = base64ToUint8(wavBase64);
    } catch {
      failedCount++;
      continue;
    }

    const origDurationSec =
      extractWavDurationSeconds(wavBytes) ??
      (typeof rec.durationSec === 'number' && rec.durationSec > 0.1
        ? rec.durationSec
        : null);

    if (!origDurationSec || origDurationSec <= 0.1) {
      skippedCount++;
      continue;
    }

    try {
      // 1. Encode WAV -> mono MP3 in Web Worker (preserving source sample rate)
      const encoded = await encodeWavToMp3InWorker(wavBytes, bitrateKbps, (workerPct) => {
        const overall = Math.min(
          99,
          Math.round(((i + workerPct / 100) / Math.max(1, total)) * 100)
        );
        params.onProgress(overall, `MP3 এনকোড হচ্ছে (${i + 1}/${total})... ${workerPct}%`);
      });

      if (!isValidMp3HeaderBytes(encoded.mp3Bytes)) {
        throw new Error('Invalid encoded MP3 header');
      }

      // Skip replacing if MP3 somehow isn't smaller than WAV
      if (encoded.mp3Bytes.byteLength >= wavBytes.byteLength) {
        skippedCount++;
        continue;
      }

      // 2. Verify encoded MP3 by decoding and checking duration matches source WAV
      const decodedDur = await decodeMp3DurationSeconds(encoded.mp3Bytes);
      if (decodedDur === null || decodedDur <= 0.1) {
        throw new Error('MP3 decode verification returned empty duration');
      }
      const driftSec = Math.abs(decodedDur - origDurationSec);
      const maxAllowedDrift = Math.max(0.25, origDurationSec * 0.03);
      if (driftSec > maxAllowedDrift) {
        throw new Error(
          `Duration mismatch after MP3 encode (wav=${origDurationSec.toFixed(3)}s, mp3=${decodedDur.toFixed(3)}s)`
        );
      }

      // Check cancel before writing & deleting so mid-way stop leaves clip untouched
      if (params.shouldCancel()) {
        cancelled = true;
        break;
      }

      // 3. Save new .mp3 file alongside old .wav first
      const newFilePath = rec.filePath.replace(/\.wav$/i, '.mp3');
      const mp3Base64 = uint8ToBase64(encoded.mp3Bytes);

      if (Capacitor.isNativePlatform()) {
        await Filesystem.writeFile({
          path: newFilePath,
          data: mp3Base64,
          directory: Directory.Data,
          recursive: true,
        });
      } else {
        await saveWebAudioBlob(newFilePath, mp3Base64);
      }

      // 4. Confirm new .mp3 file physically exists before touching DB or deleting old WAV
      const exists = await verifySavedFileExists(newFilePath);
      if (!exists) {
        throw new Error('Saved MP3 file verification failed');
      }

      // 5. Update cache record with exact original WAV durationSec (prevents MP3 delay drift)
      const updatedRecord: AudioCacheRecord = {
        ...rec,
        filePath: newFilePath,
        mimeType: 'audio/mpeg',
        sizeBytes: encoded.mp3Bytes.byteLength,
        durationSec: origDurationSec,
      };
      await upsertAudioCacheRecord(updatedRecord);
      setBlockDuration(
        buildBlockIdFromTrackAndIndex(rec.trackId, rec.blockIndex),
        origDurationSec,
        { sceneKey: rec.sceneKey }
      );

      // 6. Only NOW delete the old .wav file
      if (newFilePath !== rec.filePath) {
        await removeOldFile(rec.filePath);
      }

      convertedCount++;
      bytesBefore += wavBytes.byteLength;
      bytesAfter += encoded.mp3Bytes.byteLength;
    } catch (err) {
      // Quietly log and keep original WAV untouched
      console.warn('[mp3Compression] Failed to compress clip, keeping WAV:', rec.filePath, err);
      failedCount++;
    }
  }

  params.onProgress(100, cancelled ? 'থামানো হয়েছে' : 'সংকোচন সম্পন্ন');
  return {
    convertedCount,
    skippedCount,
    failedCount,
    totalWavClips: total,
    bytesBefore,
    bytesAfter,
    cancelled,
  };
}
