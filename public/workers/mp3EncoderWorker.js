/* eslint-disable no-restricted-globals */
/**
 * Classic Web Worker for off-main-thread mono MP3 encoding using lamejs.
 * Preserves the source WAV sample rate and reports incremental progress.
 */
importScripts('../vendor/lame.min.js');

function parseMonoPcmFromWav(bytes) {
  let audioFormat = 1;
  let numChannels = 1;
  let sampleRate = 24000;
  let bitsPerSample = 16;
  let pcmStart = 0;
  let pcmEnd = bytes.length;

  if (
    bytes.length >= 44 &&
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === 'RIFF' &&
    String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === 'WAVE'
  ) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 12;
    let foundData = false;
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
        pcmStart = dataStart;
        pcmEnd = dataEnd;
        foundData = true;
        break;
      }
      offset = dataStart + chunkSize + (chunkSize % 2);
    }
    if (!foundData) {
      pcmStart = 44;
    }
  } else {
    throw new Error('Invalid WAV header');
  }

  if (audioFormat !== 1 && audioFormat !== 3) {
    throw new Error('Unsupported WAV format: ' + audioFormat);
  }
  if (!sampleRate || sampleRate <= 0) {
    throw new Error('Invalid sample rate');
  }
  if (numChannels < 1 || numChannels > 8) {
    throw new Error('Unsupported channel count: ' + numChannels);
  }

  const bytesPerSample = bitsPerSample / 8;
  if (bytesPerSample !== 2 && bytesPerSample !== 4) {
    throw new Error('Unsupported bit depth: ' + bitsPerSample);
  }

  const frameBytes = bytesPerSample * numChannels;
  const totalFrames = Math.floor((pcmEnd - pcmStart) / frameBytes);
  if (totalFrames <= 0) {
    throw new Error('WAV contains no audio samples');
  }

  const mono = new Int16Array(totalFrames);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  for (let i = 0; i < totalFrames; i++) {
    let sum = 0;
    const frameOffset = pcmStart + i * frameBytes;
    for (let ch = 0; ch < numChannels; ch++) {
      const sampleOffset = frameOffset + ch * bytesPerSample;
      if (audioFormat === 3 && bytesPerSample === 4) {
        const f = view.getFloat32(sampleOffset, true);
        const clamped = Math.max(-1, Math.min(1, f));
        sum += clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
      } else if (bytesPerSample === 2) {
        sum += view.getInt16(sampleOffset, true);
      } else {
        const val = view.getInt32(sampleOffset, true);
        sum += val / 65536;
      }
    }
    const avg = Math.round(sum / numChannels);
    mono[i] = Math.max(-32768, Math.min(32767, avg));
  }

  return { sampleRate, samples: mono };
}

self.onmessage = function (ev) {
  const msg = ev.data || {};
  const id = msg.id;
  try {
    if (!self.lamejs || typeof self.lamejs.Mp3Encoder !== 'function') {
      throw new Error('lamejs Mp3Encoder not loaded');
    }

    const bitrate = Number(msg.bitrateKbps) || 64;
    const wavBuffer = msg.wavBuffer;
    if (!(wavBuffer instanceof ArrayBuffer)) {
      throw new Error('Missing WAV ArrayBuffer');
    }

    const wavBytes = new Uint8Array(wavBuffer);
    const parsed = parseMonoPcmFromWav(wavBytes);
    const encoder = new self.lamejs.Mp3Encoder(1, parsed.sampleRate, bitrate);

    const chunkSize = 1152 * 4;
    const total = parsed.samples.length;
    const mp3Chunks = [];
    let totalMp3Bytes = 0;
    let lastReportedPct = -1;

    for (let offset = 0; offset < total; offset += chunkSize) {
      const slice = parsed.samples.subarray(offset, Math.min(total, offset + chunkSize));
      const encoded = encoder.encodeBuffer(slice);
      if (encoded && encoded.length > 0) {
        const u8 = new Uint8Array(encoded.buffer, encoded.byteOffset, encoded.byteLength);
        mp3Chunks.push(u8.slice());
        totalMp3Bytes += u8.byteLength;
      }
      const pct = Math.min(98, Math.round(((offset + slice.length) / total) * 98));
      if (pct !== lastReportedPct && (pct - lastReportedPct >= 4 || pct >= 98)) {
        lastReportedPct = pct;
        self.postMessage({ id, type: 'progress', percent: pct });
      }
    }

    const flushed = encoder.flush();
    if (flushed && flushed.length > 0) {
      const u8 = new Uint8Array(flushed.buffer, flushed.byteOffset, flushed.byteLength);
      mp3Chunks.push(u8.slice());
      totalMp3Bytes += u8.byteLength;
    }

    if (totalMp3Bytes < 128) {
      throw new Error('Encoded MP3 output is unexpectedly small');
    }

    const out = new Uint8Array(totalMp3Bytes);
    let pos = 0;
    for (let i = 0; i < mp3Chunks.length; i++) {
      out.set(mp3Chunks[i], pos);
      pos += mp3Chunks[i].byteLength;
    }

    self.postMessage({ id, type: 'progress', percent: 100 });
    self.postMessage(
      {
        id,
        type: 'done',
        mp3Buffer: out.buffer,
        sampleRate: parsed.sampleRate,
        sourceDurationSec: parsed.samples.length / parsed.sampleRate,
      },
      [out.buffer]
    );
  } catch (err) {
    self.postMessage({
      id,
      type: 'error',
      error: err && err.message ? String(err.message) : String(err),
    });
  }
};
