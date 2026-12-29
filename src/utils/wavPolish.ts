/**
 * Pure PCM16 WAV loudness normalization and leading/trailing silence trimming.
 * Safely passes through non-WAV, non-PCM16, or tiny buffers untouched.
 */

export interface WavPolishOptions {
  normalizeVolume: boolean;
  trimSilence: boolean;
}

export function polishWavBytes(
  input: Uint8Array,
  options: WavPolishOptions
): Uint8Array {
  if (!options.normalizeVolume && !options.trimSilence) return input;
  if (!input || input.length < 44) return input;

  const isRiff =
    String.fromCharCode(input[0], input[1], input[2], input[3]) === 'RIFF';
  const isWave =
    String.fromCharCode(input[8], input[9], input[10], input[11]) === 'WAVE';
  if (!isRiff || !isWave) return input;

  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  let audioFormat = 1;
  let numChannels = 1;
  let sampleRate = 24000;
  let bitsPerSample = 16;
  let dataStart = -1;
  let dataSize = 0;

  let offset = 12;
  while (offset + 8 <= input.length) {
    const id = String.fromCharCode(
      input[offset],
      input[offset + 1],
      input[offset + 2],
      input[offset + 3]
    );
    const chunkSize = view.getUint32(offset + 4, true);
    const bodyStart = offset + 8;
    const bodyEnd = Math.min(input.length, bodyStart + chunkSize);

    if (id === 'fmt ' && chunkSize >= 16 && bodyStart + 16 <= input.length) {
      audioFormat = view.getUint16(bodyStart, true);
      numChannels = view.getUint16(bodyStart + 2, true);
      sampleRate = view.getUint32(bodyStart + 4, true);
      bitsPerSample = view.getUint16(bodyStart + 14, true);
    } else if (id === 'data') {
      dataStart = bodyStart;
      dataSize = Math.max(0, bodyEnd - bodyStart);
    }

    offset = bodyStart + chunkSize + (chunkSize % 2);
  }

  if (
    audioFormat !== 1 ||
    bitsPerSample !== 16 ||
    numChannels < 1 ||
    sampleRate < 8000 ||
    dataStart < 0 ||
    dataSize < numChannels * 2 * 400
  ) {
    return input;
  }

  const totalSamples = Math.floor(dataSize / 2);
  const frameSize = numChannels;
  const totalFrames = Math.floor(totalSamples / frameSize);
  const samples = new Int16Array(totalSamples);
  for (let i = 0; i < totalSamples; i++) {
    samples[i] = view.getInt16(dataStart + i * 2, true);
  }

  let startFrame = 0;
  let endFrame = totalFrames;

  // 1. Safe leading & trailing silence trim (threshold ~ -42dBFS, keeps 120ms lead + 160ms tail)
  if (options.trimSilence) {
    const silenceThreshold = 260;
    let firstActive = -1;
    let lastActive = -1;

    for (let f = 0; f < totalFrames; f++) {
      let active = false;
      const base = f * frameSize;
      for (let c = 0; c < frameSize; c++) {
        if (Math.abs(samples[base + c]) > silenceThreshold) {
          active = true;
          break;
        }
      }
      if (active) {
        firstActive = f;
        break;
      }
    }

    for (let f = totalFrames - 1; f >= 0; f--) {
      let active = false;
      const base = f * frameSize;
      for (let c = 0; c < frameSize; c++) {
        if (Math.abs(samples[base + c]) > silenceThreshold) {
          active = true;
          break;
        }
      }
      if (active) {
        lastActive = f;
        break;
      }
    }

    if (firstActive >= 0 && lastActive > firstActive) {
      const leadPad = Math.round(sampleRate * 0.12);
      const tailPad = Math.round(sampleRate * 0.16);
      const candStart = Math.max(0, firstActive - leadPad);
      const candEnd = Math.min(totalFrames, lastActive + 1 + tailPad);
      // Never shrink clip below 0.5 seconds
      if (candEnd - candStart >= Math.round(sampleRate * 0.5)) {
        startFrame = candStart;
        endFrame = candEnd;
      }
    }
  }

  const trimmedStartSample = startFrame * frameSize;
  const trimmedEndSample = endFrame * frameSize;
  const trimmedLen = Math.max(0, trimmedEndSample - trimmedStartSample);
  if (trimmedLen === 0) return input;

  // 2. Speech-gated RMS loudness normalization (levels Gemini & Cartesia consistently)
  let gain = 1.0;
  if (options.normalizeVolume) {
    const gate = 450;
    let sumSq = 0;
    let activeCount = 0;
    for (let i = trimmedStartSample; i < trimmedEndSample; i++) {
      const s = samples[i];
      if (Math.abs(s) > gate) {
        const norm = s / 32768;
        sumSq += norm * norm;
        activeCount++;
      }
    }
    if (activeCount > 100) {
      const rms = Math.sqrt(sumSq / activeCount);
      const targetRms = 0.135; // comfortable spoken-word audiobook level (~ -17.4 dBFS)
      if (rms > 0.005) {
        const rawGain = targetRms / rms;
        gain = Math.max(0.55, Math.min(2.15, rawGain));
      }
    }
  }

  const outDataBytes = trimmedLen * 2;
  const out = new Uint8Array(44 + outDataBytes);
  const outView = new DataView(out.buffer);
  const writeAscii = (pos: number, text: string) => {
    for (let i = 0; i < text.length; i++) out[pos + i] = text.charCodeAt(i);
  };
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;

  writeAscii(0, 'RIFF');
  outView.setUint32(4, 36 + outDataBytes, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  outView.setUint32(16, 16, true);
  outView.setUint16(20, 1, true);
  outView.setUint16(22, numChannels, true);
  outView.setUint32(24, sampleRate, true);
  outView.setUint32(28, byteRate, true);
  outView.setUint16(32, blockAlign, true);
  outView.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  outView.setUint32(40, outDataBytes, true);

  const softLimit = 31129; // ~0.95 full-scale
  for (let i = 0; i < trimmedLen; i++) {
    let val = samples[trimmedStartSample + i] * gain;
    if (val > softLimit) {
      val = softLimit + (val - softLimit) * 0.2;
    } else if (val < -softLimit) {
      val = -softLimit + (val + softLimit) * 0.2;
    }
    const clamped = Math.max(-32767, Math.min(32767, Math.round(val)));
    outView.setInt16(44 + i * 2, clamped, true);
  }

  return out;
}
