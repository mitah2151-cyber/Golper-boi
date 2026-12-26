import 'dotenv/config';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { spawnSync } from 'child_process';
import crypto from 'crypto';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
type GeminiTtsModelId =
  | 'gemini-3.8-flash-tts'
  | 'gemini-3.8-flash-lite-tts'
  | 'gemini-2.5-flash-preview-tts'
  | 'gemini-2.5-pro-preview-tts';

const GEMINI_25_FLASH_MODEL: GeminiTtsModelId = 'gemini-2.5-flash-preview-tts';
const GEMINI_25_PRO_MODEL: GeminiTtsModelId = 'gemini-2.5-pro-preview-tts';

const GEMINI_25_VERIFIED_VOICES = [
  'Kore',
  'Puck',
  'Charon',
  'Fenrir',
  'Zephyr',
  'Aoede',
  'Leda',
  'Orus',
  'Schedar',
  'Gacrux',
  'Achernar',
  'Enceladus',
] as const;

const EDGE_TTS_FEMALE_VOICE = 'bn-BD-NabanitaNeural';
const EDGE_TTS_MALE_VOICE = 'bn-BD-PradeepNeural';
const EDGE_TTS_MODEL_ID = 'edge-tts';
const EDGE_TTS_OUTPUT_FORMAT = OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3;
const EDGE_TTS_TIMEOUT_MS = 30_000;

function isGemini25PreviewModel(model: GeminiTtsModelId): boolean {
  return model === GEMINI_25_FLASH_MODEL || model === GEMINI_25_PRO_MODEL;
}

function escapeXmlForSsml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const USER_AGENT_HEADERS = {
  'User-Agent': 'aistudio-build',
};

const AUDIO_CACHE_DIR = path.resolve(__dirname, '.audio_cache');

interface CachedAudioDiskEntry {
  audioBase64: string;
  modelUsed: string;
  mimeType: string;
  providerUsed: string;
  createdAt: string;
}

function ensureAudioCacheDir(): void {
  if (!fs.existsSync(AUDIO_CACHE_DIR)) {
    fs.mkdirSync(AUDIO_CACHE_DIR, { recursive: true });
  }
}

const ORIGINAL_BUILTIN_SPEAKER_TAGS = new Set([
  'Emu',
  'Madam',
  'Topu',
  'Tuhin',
  'Abir',
  'Azhar',
  'Aina',
  'HotelBoy',
  'BargunaBoy',
  'Hero',
  'PetniFather',
  'PetniMother',
  'Petni',
  'GhostGuard',
  'Ghost1',
  'Ghost2',
  'GafurMia',
  'Friend',
]);

function normalizeCustomEngineOverrides(
  p: TtsPartInput
): Record<string, string> | undefined {
  if (!p.engineVoices) return undefined;
  const baseVoice = String(p.voiceName || 'Puck').trim();
  const gender = resolvePartGender(p);
  const defaultEdge =
    gender === 'female' ? EDGE_TTS_FEMALE_VOICE : EDGE_TTS_MALE_VOICE;
  const overrides: Record<string, string> = {};
  for (const [k, rawVal] of Object.entries(p.engineVoices)) {
    const val = typeof rawVal === 'string' ? rawVal.trim() : '';
    if (!val) continue;
    // Skip redundant defaults matching base voice / gender default Edge so old caches remain valid
    if (
      (k === 'gemini' || k === 'gemini_25_flash' || k === 'gemini_25_pro') &&
      val === baseVoice
    ) {
      continue;
    }
    if (k === 'edge' && val === defaultEdge) {
      continue;
    }
    overrides[k] = val;
  }
  return Object.keys(overrides).length > 0 ? overrides : undefined;
}

function buildSceneContentHash(
  parts: TtsPartInput[],
  targetLangCode: string,
  modelNamespaceTag?: string,
  includeOverrides = true
): string {
  const normalizedLang =
    !targetLangCode || targetLangCode === 'auto'
      ? detectSourceIso(parts.map((p) => p.text).join(' '))
      : mapToIsoLang(targetLangCode);
  const usesNewCleanTags = parts.some(
    (p) => !ORIGINAL_BUILTIN_SPEAKER_TAGS.has(String(p.speakerTag || '').trim())
  );
  const payload: Record<string, unknown> = {
    v: usesNewCleanTags ? 2 : 1,
    lang: normalizedLang,
    parts: parts.map((p) => {
      const base: Record<string, unknown> = {
        s: String(p.speakerTag || 'Narrator').trim(),
        v: String(p.voiceName || 'Puck').trim(),
        g: resolvePartGender(p),
        t: sanitizeTextForTts(p.text || ''),
      };
      if (includeOverrides) {
        const overrides = normalizeCustomEngineOverrides(p);
        if (overrides) {
          base.ev = overrides;
        }
      }
      return base;
    }),
  };
  if (modelNamespaceTag) {
    payload.mTag = modelNamespaceTag;
  }
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex')
    .slice(0, 32);
}

function readServerAudioCache(
  namespace: 'gemini' | 'cartesia' | 'edge' | 'free',
  hash: string
): CachedAudioDiskEntry | null {
  try {
    const filePath = path.join(AUDIO_CACHE_DIR, `${namespace}_${hash}.json`);
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as CachedAudioDiskEntry;
    if (parsed?.audioBase64 && parsed?.modelUsed) {
      return parsed;
    }
  } catch {
    // Ignore corrupted cache file
  }
  return null;
}

function isValidAudioBuffer(buf: Buffer, mimeType = 'audio/wav'): boolean {
  if (!buf || buf.length < 64) return false;
  const mime = mimeType.toLowerCase();
  if (mime.includes('wav')) {
    return (
      buf.length >= 44 &&
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WAVE'
    );
  }
  if (mime.includes('mpeg') || mime.includes('mp3')) {
    const isId3 = buf.toString('ascii', 0, 3) === 'ID3';
    const isMpegSync = buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
    return buf.length >= 128 && (isId3 || isMpegSync);
  }
  return buf.length >= 128;
}

function writeServerAudioCache(
  namespace: 'gemini' | 'cartesia' | 'edge',
  hash: string,
  entry: CachedAudioDiskEntry
): void {
  // Strict provider isolation: only Gemini, Edge TTS, and Cartesia audio may be cached on disk
  if (
    !isGeminiOrCartesiaId(entry.modelUsed) &&
    !isGeminiOrCartesiaId(entry.providerUsed)
  ) {
    return;
  }
  try {
    const decoded = Buffer.from(entry.audioBase64, 'base64');
    if (!isValidAudioBuffer(decoded, entry.mimeType)) {
      return;
    }
    ensureAudioCacheDir();
    const filePath = path.join(AUDIO_CACHE_DIR, `${namespace}_${hash}.json`);
    fs.writeFileSync(filePath, JSON.stringify(entry), 'utf8');
  } catch {
    // Non-fatal if disk is read-only
  }
}

function deleteServerAudioCache(hash: string): {
  deletedCount: number;
  freedBytes: number;
} {
  let deletedCount = 0;
  let freedBytes = 0;
  const namespaces: Array<'cartesia' | 'edge' | 'gemini' | 'free'> = [
    'cartesia',
    'edge',
    'gemini',
    'free',
  ];
  for (const ns of namespaces) {
    try {
      const filePath = path.join(AUDIO_CACHE_DIR, `${ns}_${hash}.json`);
      if (fs.existsSync(filePath)) {
        const stat = fs.statSync(filePath);
        fs.unlinkSync(filePath);
        deletedCount += 1;
        freedBytes += stat.size;
      }
    } catch {
      // Ignore individual unlink failures
    }
  }
  return { deletedCount, freedBytes };
}

function clearAllServerAudioCache(): {
  deletedCount: number;
  freedBytes: number;
} {
  let deletedCount = 0;
  let freedBytes = 0;
  try {
    if (!fs.existsSync(AUDIO_CACHE_DIR)) {
      return { deletedCount, freedBytes };
    }
    const files = fs.readdirSync(AUDIO_CACHE_DIR);
    for (const file of files) {
      if (!file.endsWith('.json') || file.startsWith('tr_')) continue;
      const fullPath = path.join(AUDIO_CACHE_DIR, file);
      try {
        const stat = fs.statSync(fullPath);
        fs.unlinkSync(fullPath);
        deletedCount += 1;
        freedBytes += stat.size;
      } catch {
        // Ignore individual unlink failures
      }
    }
  } catch {
    // Non-fatal if disk is read-only
  }
  return { deletedCount, freedBytes };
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

function isGeminiOrCartesiaId(value?: string): boolean {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (!normalized) return false;
  if (ONLINE_ONLY_DENY_PATTERNS.some((deny) => normalized.includes(deny))) {
    return false;
  }
  return (
    normalized.startsWith('gemini') ||
    normalized.includes('cartesia') ||
    normalized.startsWith('sonic') ||
    normalized.includes('edge') ||
    normalized.startsWith('bn-bd-')
  );
}

function purgeNonGeminiCartesiaServerCache(): {
  deletedCount: number;
  freedBytes: number;
} {
  let deletedCount = 0;
  let freedBytes = 0;
  try {
    if (!fs.existsSync(AUDIO_CACHE_DIR)) {
      return { deletedCount, freedBytes };
    }
    const files = fs.readdirSync(AUDIO_CACHE_DIR);
    for (const file of files) {
      if (!file.endsWith('.json') || file.startsWith('tr_')) continue;
      const fullPath = path.join(AUDIO_CACHE_DIR, file);
      let shouldDelete = file.startsWith('free_');
      if (!shouldDelete) {
        try {
          const parsed = JSON.parse(
            fs.readFileSync(fullPath, 'utf8')
          ) as Partial<CachedAudioDiskEntry>;
          if (
            !isGeminiOrCartesiaId(parsed.modelUsed) &&
            !isGeminiOrCartesiaId(parsed.providerUsed)
          ) {
            shouldDelete = true;
          }
        } catch {
          // Skip unreadable or non-audio JSON files
          continue;
        }
      }
      if (shouldDelete) {
        try {
          const stat = fs.statSync(fullPath);
          fs.unlinkSync(fullPath);
          deletedCount += 1;
          freedBytes += stat.size;
        } catch {
          // Ignore individual unlink failures
        }
      }
    }
  } catch {
    // Non-fatal
  }
  return { deletedCount, freedBytes };
}

function buildTranslationHash(
  parts: TtsPartInput[],
  dstIso: string
): string {
  return crypto
    .createHash('sha256')
    .update(
      JSON.stringify({
        dstIso,
        texts: parts.map((p) => String(p.text || '').trim()),
      })
    )
    .digest('hex')
    .slice(0, 32);
}

function readServerTranslationCache(hash: string): string[] | null {
  try {
    const filePath = path.join(AUDIO_CACHE_DIR, `tr_${hash}.json`);
    if (!fs.existsSync(filePath)) return null;
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as {
      translatedTexts?: string[];
    };
    return Array.isArray(parsed?.translatedTexts)
      ? parsed.translatedTexts
      : null;
  } catch {
    return null;
  }
}

function writeServerTranslationCache(
  hash: string,
  translatedTexts: string[]
): void {
  try {
    ensureAudioCacheDir();
    const filePath = path.join(AUDIO_CACHE_DIR, `tr_${hash}.json`);
    fs.writeFileSync(filePath, JSON.stringify({ translatedTexts }), 'utf8');
  } catch {
    // Non-fatal
  }
}

function getServerGeminiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!key || key === 'MY_GEMINI_API_KEY') return '';
  return key;
}

function getServerCartesiaKey(): string {
  const key = process.env.CARTESIA_API_KEY?.trim() ?? '';
  if (!key || key === 'MY_CARTESIA_API_KEY') return '';
  return key;
}

const CARTESIA_API_BASE = 'https://api.cartesia.ai';
const CARTESIA_API_VERSION = '2026-08-14';
const CARTESIA_DEFAULT_MODEL = 'sonic-3.6';
let cartesiaAutoCooldownUntil = 0;
const CARTESIA_FALLBACK_MODEL = 'sonic-3';

interface CartesiaVoiceEntry {
  id: string;
  name?: string;
  language?: string;
  gender?: string;
}

let cachedCartesiaVoices: {
  keyHash: string;
  fetchedAt: number;
  voices: CartesiaVoiceEntry[];
} | null = null;

async function fetchCartesiaVoices(apiKey: string): Promise<CartesiaVoiceEntry[]> {
  const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex').slice(0, 12);
  if (
    cachedCartesiaVoices &&
    cachedCartesiaVoices.keyHash === keyHash &&
    Date.now() - cachedCartesiaVoices.fetchedAt < 60 * 60_000 &&
    cachedCartesiaVoices.voices.length > 0
  ) {
    return cachedCartesiaVoices.voices;
  }

  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(`${CARTESIA_API_BASE}/voices?limit=100`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Cartesia-Version': CARTESIA_API_VERSION,
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        const errRaw = redactSecret(await res.text().catch(() => ''), apiKey);
        const readable = extractReadableMessage(errRaw).slice(0, 180);
        throw Object.assign(
          new Error(`Cartesia authentication error (${res.status}): ${readable}`),
          { status: res.status }
        );
      }
      return [];
    }
    const raw = (await res.json()) as
      | CartesiaVoiceEntry[]
      | { data?: CartesiaVoiceEntry[] };
    const list = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.data)
        ? raw.data
        : [];
    const valid = list.filter((v) => v && typeof v.id === 'string' && v.id.trim().length > 0);
    if (valid.length > 0) {
      cachedCartesiaVoices = {
        keyHash,
        fetchedAt: Date.now(),
        voices: valid,
      };
    }
    return valid;
  } catch (err) {
    if (
      err instanceof Error &&
      ((err as { status?: number }).status === 401 ||
        (err as { status?: number }).status === 403)
    ) {
      throw err;
    }
    return [];
  } finally {
    clearTimeout(tid);
  }
}

function pickCartesiaVoiceId(
  voices: CartesiaVoiceEntry[],
  gender: 'male' | 'female',
  langIso: string,
  speakerSeed: string,
  lockedVoiceId?: string
): string {
  const cleanLocked = typeof lockedVoiceId === 'string' ? lockedVoiceId.trim() : '';
  if (cleanLocked) {
    const targetGender = gender === 'female' ? 'feminine' : 'masculine';
    const matchInCatalog = voices.find((v) => v.id === cleanLocked);
    if (!matchInCatalog) {
      // Catalog unavailable or custom voice ID: honor the explicitly locked ID
      if (voices.length === 0) return cleanLocked;
    } else {
      const entryGender = (matchInCatalog.gender || '').toLowerCase();
      if (!entryGender || entryGender === targetGender) {
        return cleanLocked;
      }
      // Locked ID conflicts with character gender — fall through to same-gender selection
    }
  }

  const envOverride =
    gender === 'female'
      ? process.env.CARTESIA_FEMALE_VOICE_ID?.trim()
      : process.env.CARTESIA_MALE_VOICE_ID?.trim();
  if (envOverride) return envOverride;

  if (voices.length === 0) {
    return '';
  }

  const targetGender = gender === 'female' ? 'feminine' : 'masculine';
  const langMatches = voices.filter((v) =>
    (v.language || '').toLowerCase().startsWith(langIso.toLowerCase())
  );
  const langGenderMatches = langMatches.filter(
    (v) => (v.gender || '').toLowerCase() === targetGender
  );
  const anyGenderMatches = voices.filter(
    (v) => (v.gender || '').toLowerCase() === targetGender
  );

  const pool =
    langGenderMatches.length > 0
      ? langGenderMatches
      : anyGenderMatches.length > 0
        ? anyGenderMatches
        : langMatches.length > 0
          ? langMatches
          : voices;

  // Deterministic selection per speaker/voice so the same character keeps one voice
  let hash = 0;
  for (let i = 0; i < speakerSeed.length; i++) {
    hash = (hash * 31 + speakerSeed.charCodeAt(i)) >>> 0;
  }
  return pool[hash % pool.length].id;
}

async function synthesizeWithCartesiaTts(
  parts: TtsPartInput[],
  targetLanguageCode: string
): Promise<{ audioBase64: string; modelUsed: string; mimeType: string }> {
  const apiKey = getServerCartesiaKey();
  if (!apiKey) {
    throw Object.assign(new Error('Server CARTESIA_API_KEY is not configured.'), {
      status: 400,
    });
  }

  const langIso =
    !targetLanguageCode || targetLanguageCode === 'auto'
      ? detectSourceIso(parts.map((p) => p.text).join(' '))
      : mapToIsoLang(targetLanguageCode);
  const cartesiaLang = langIso === 'bn' ? 'bn' : langIso === 'en' ? 'en' : langIso;

  const voices = await fetchCartesiaVoices(apiKey);
  const preferredModel =
    process.env.CARTESIA_MODEL_ID?.trim() || CARTESIA_DEFAULT_MODEL;
  const candidateModels = Array.from(
    new Set([preferredModel, CARTESIA_FALLBACK_MODEL])
  );

  const wavChunks: string[] = [];
  let usedModel = preferredModel;

  for (const part of parts) {
    const cleanText = sanitizeTextForTts(part.text || '');
    if (!cleanText) continue;

    const gender = resolvePartGender(part);
    const seed = `${part.speakerTag || 'Narrator'}::${part.voiceName || 'Puck'}::${gender}`;
    const voiceId = pickCartesiaVoiceId(
      voices,
      gender,
      cartesiaLang,
      seed,
      part.engineVoices?.cartesia
    );
    if (!voiceId) {
      throw Object.assign(
        new Error(
          'Could not resolve a Cartesia voice ID. Check CARTESIA_API_KEY or set CARTESIA_MALE_VOICE_ID / CARTESIA_FEMALE_VOICE_ID.'
        ),
        { status: 502 }
      );
    }

    let audioBuf: Buffer | null = null;
    let lastErr: Error | null = null;

    for (const modelId of candidateModels) {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 30_000);
      try {
        const res = await fetch(`${CARTESIA_API_BASE}/tts/bytes`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Cartesia-Version': CARTESIA_API_VERSION,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model_id: modelId,
            transcript: cleanText,
            voice: {
              mode: 'id',
              id: voiceId,
            },
            language: cartesiaLang,
            output_format: {
              container: 'wav',
              encoding: 'pcm_s16le',
              sample_rate: 24000,
            },
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errRaw = redactSecret(await res.text().catch(() => ''), apiKey);
          const readable = extractReadableMessage(errRaw).slice(0, 220);
          lastErr = Object.assign(
            new Error(`Cartesia TTS error (${res.status}): ${readable}`),
            { status: res.status >= 400 && res.status < 600 ? res.status : 502 }
          );
          // Retry fallback model only on invalid model / not found errors
          if (res.status === 400 || res.status === 404) {
            continue;
          }
          throw lastErr;
        }

        const arrBuf = await res.arrayBuffer();
        const candidateBuf = Buffer.from(arrBuf);
        if (!isValidAudioBuffer(candidateBuf, 'audio/wav')) {
          lastErr = Object.assign(
            new Error('Cartesia থেকে বৈধ অডিও (WAV) পাওয়া যায়নি।'),
            { status: 502, errorCode: 'invalid_audio_response' }
          );
          continue;
        }
        audioBuf = candidateBuf;
        usedModel = modelId;
        break;
      } catch (err) {
        if (err instanceof Error && (err as { name?: string }).name === 'AbortError') {
          lastErr = Object.assign(new Error('Cartesia TTS request timed out.'), {
            status: 504,
            errorCode: 'network_error',
          });
        } else if (err instanceof Error) {
          lastErr = err;
        } else {
          lastErr = new Error(String(err));
        }
        const st = (lastErr as { status?: number }).status;
        if (st === 401 || st === 402 || st === 403 || st === 429) {
          throw lastErr;
        }
      } finally {
        clearTimeout(tid);
      }
    }

    if (!audioBuf) {
      throw lastErr ?? Object.assign(new Error('Cartesia TTS failed.'), { status: 502 });
    }
    wavChunks.push(audioBuf.toString('base64'));
  }

  if (wavChunks.length === 0) {
    throw Object.assign(new Error('No spoken dialogue text found for Cartesia TTS.'), {
      status: 400,
    });
  }

  return {
    audioBase64: mergeWavBase64Server(wavChunks),
    modelUsed: usedModel,
    mimeType: 'audio/wav',
  };
}

// Module-scope Gemini SDK clients (server-only, never exposed to browser)
let cachedKey = '';
let cachedTextAi: GoogleGenAI | null = null;
let cachedTtsAi: GoogleGenAI | null = null;

function getGeminiClients(): {
  ai: GoogleGenAI;
  ttsAi: GoogleGenAI;
  apiKey: string;
} {
  const apiKey = getServerGeminiKey();
  if (!apiKey) {
    throw new Error('Server GEMINI_API_KEY is not configured.');
  }
  if (apiKey !== cachedKey || !cachedTextAi || !cachedTtsAi) {
    cachedKey = apiKey;
    cachedTextAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: USER_AGENT_HEADERS },
    });
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: USER_AGENT_HEADERS },
    });
  }
  return { ai: cachedTextAi, ttsAi: cachedTtsAi, apiKey };
}

function redactSecret(text: string, secret?: string): string {
  let out = text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]')
    .replace(/sk_car_[0-9A-Za-z_-]{10,}/g, '[REDACTED_KEY]');
  if (secret && secret.length > 6) {
    out = out.split(secret).join('[REDACTED_KEY]');
  }
  return out;
}

interface TtsPartInput {
  speakerTag: string;
  voiceName: string;
  gender?: 'male' | 'female';
  style: string;
  text: string;
  engineVoices?: Partial<
    Record<'gemini' | 'cartesia' | 'gemini_25_flash' | 'gemini_25_pro' | 'edge', string>
  >;
}

function getGeminiVoiceGender(voiceName: string): 'male' | 'female' | null {
  if (voiceName === 'Kore' || voiceName === 'Zephyr') return 'female';
  if (voiceName === 'Puck' || voiceName === 'Charon' || voiceName === 'Fenrir') {
    return 'male';
  }
  return null;
}

function resolveLockedGeminiVoiceForModel(
  part: TtsPartInput,
  model: GeminiTtsModelId
): string {
  const gender = resolvePartGender(part);
  const lockKey =
    model === GEMINI_25_FLASH_MODEL
      ? 'gemini_25_flash'
      : model === GEMINI_25_PRO_MODEL
        ? 'gemini_25_pro'
        : 'gemini';
  const locked = part.engineVoices?.[lockKey]?.trim();
  if (locked && GEMINI_25_VERIFIED_VOICES.includes(locked as (typeof GEMINI_25_VERIFIED_VOICES)[number])) {
    if (getGeminiVoiceGender(locked) === gender) {
      return locked;
    }
  }
  const baseGemini = part.engineVoices?.gemini?.trim();
  if (
    baseGemini &&
    GEMINI_25_VERIFIED_VOICES.includes(baseGemini as (typeof GEMINI_25_VERIFIED_VOICES)[number]) &&
    getGeminiVoiceGender(baseGemini) === gender
  ) {
    return baseGemini;
  }
  const rawVoice = (part.voiceName || '').trim();
  if (
    GEMINI_25_VERIFIED_VOICES.includes(rawVoice as (typeof GEMINI_25_VERIFIED_VOICES)[number]) &&
    getGeminiVoiceGender(rawVoice) === gender
  ) {
    return rawVoice;
  }
  return gender === 'female' ? 'Kore' : 'Puck';
}

function resolvePartGender(part: TtsPartInput): 'male' | 'female' {
  if (part.gender === 'female' || part.gender === 'male') {
    return part.gender;
  }
  const v = (part.voiceName || '').trim();
  if (v === 'Kore' || v === 'Zephyr') return 'female';
  const styleLower = (part.style || '').toLowerCase();
  if (styleLower.includes('female') || styleLower.includes('woman')) {
    return 'female';
  }
  return 'male';
}

type TtsErrorCode =
  | 'invalid_api_key'
  | 'auth_failure'
  | 'quota_exhausted'
  | 'insufficient_credits'
  | 'invalid_voice_id'
  | 'unsupported_voice'
  | 'unsupported_language'
  | 'unsupported_model'
  | 'network_error'
  | 'server_error'
  | 'permission_error'
  | 'invalid_audio_response'
  | 'playback_error'
  | 'storage_failure';

interface ParsedApiError {
  status: number;
  errorCode: TtsErrorCode;
  message: string;
  messageBn: string;
  quotaType?: 'RPM' | 'RPD';
  retryAfterSeconds?: number;
  retryable: boolean;
}

function extractReadableMessage(safe: string): string {
  try {
    const firstBrace = safe.indexOf('{');
    if (firstBrace >= 0) {
      const parsed = JSON.parse(safe.slice(firstBrace)) as {
        error?: { message?: string };
        message?: string;
      };
      if (parsed?.error?.message) return parsed.error.message;
      if (parsed?.message) return parsed.message;
    }
  } catch {
    // Fallback to raw safe string
  }
  return safe;
}

function parseProviderError(
  err: unknown,
  providerLabel: string,
  secret?: string
): ParsedApiError {
  const raw = err instanceof Error ? err.message : String(err);
  const statusHint =
    typeof (err as { status?: number })?.status === 'number'
      ? (err as { status: number }).status
      : undefined;
  const codeHint =
    typeof (err as { errorCode?: TtsErrorCode })?.errorCode === 'string'
      ? (err as { errorCode: TtsErrorCode }).errorCode
      : undefined;

  const safe = redactSecret(raw, secret);
  const readable = extractReadableMessage(safe);
  const lower = safe.toLowerCase();

  if (codeHint === 'invalid_audio_response' || lower.includes('valid audio') || lower.includes('empty audio') || lower.includes('no audio data')) {
    return {
      status: 502,
      errorCode: 'invalid_audio_response',
      message: readable,
      messageBn: `${providerLabel} থেকে সঠিক অডিও ফাইল পাওয়া যায়নি। আবার চেষ্টা করুন।`,
      retryable: true,
    };
  }

  if (
    statusHint === 402 ||
    (lower.includes('insufficient') && lower.includes('credit')) ||
    lower.includes('out of credits') ||
    lower.includes('payment required')
  ) {
    return {
      status: 402,
      errorCode: 'insufficient_credits',
      message: readable,
      messageBn: `${providerLabel}-এর পর্যাপ্ত ক্রেডিট নেই। বিলিং বা অন্য ইঞ্জিন যাচাই করুন।`,
      retryable: false,
    };
  }

  const isQuota =
    statusHint === 429 ||
    safe.includes('429') ||
    safe.includes('RESOURCE_EXHAUSTED') ||
    lower.includes('quota') ||
    lower.includes('rate limit');

  if (isQuota) {
    const isDaily =
      safe.includes('PerDay') ||
      lower.includes('per day') ||
      safe.includes('RequestsPerDay');
    let retryAfterSeconds = isDaily ? 3600 : 45;
    const match =
      safe.match(/"retryDelay"\s*:\s*"(\d+)s"/) ||
      safe.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
    if (match) {
      retryAfterSeconds = Math.max(1, Math.ceil(Number(match[1])));
    }
    return {
      status: 429,
      errorCode: 'quota_exhausted',
      message: readable,
      messageBn: isDaily
        ? `${providerLabel}-এর দৈনিক কোটা শেষ হয়েছে। কোটা রিসেট হলে আবার চেষ্টা করুন।`
        : `${providerLabel}-এর প্রতি মিনিটের সীমা পূর্ণ হয়েছে। ${retryAfterSeconds} সেকেন্ড পর আবার চেষ্টা করুন।`,
      quotaType: isDaily ? 'RPD' : 'RPM',
      retryAfterSeconds,
      retryable: !isDaily && retryAfterSeconds <= 45,
    };
  }

  if (lower.includes('billing')) {
    return {
      status: 402,
      errorCode: 'insufficient_credits',
      message: readable,
      messageBn: `${providerLabel}-এর বিলিং বা ক্রেডিট সীমা পূর্ণ হয়েছে। অন্য ইঞ্জিন যাচাই করুন।`,
      retryable: false,
    };
  }

  if (
    statusHint === 401 ||
    safe.includes('API_KEY_INVALID') ||
    lower.includes('invalid api key') ||
    lower.includes('api key not valid') ||
    lower.includes('unauthorized') ||
    lower.includes('authentication error')
  ) {
    return {
      status: 401,
      errorCode: 'invalid_api_key',
      message: readable,
      messageBn: `${providerLabel}-এর API Key সঠিক নয় বা মেয়াদোত্তীর্ণ। সার্ভারের Secrets যাচাই করুন।`,
      retryable: false,
    };
  }

  if (
    statusHint === 403 ||
    safe.includes('PERMISSION_DENIED') ||
    lower.includes('permission denied') ||
    lower.includes('forbidden')
  ) {
    return {
      status: 403,
      errorCode: 'permission_error',
      message: readable,
      messageBn: `${providerLabel} ব্যবহারের অনুমতি পাওয়া যায়নি (Permission Denied)।`,
      retryable: false,
    };
  }


  if (
    lower.includes('language') && (lower.includes('unsupported') || lower.includes('not supported'))
  ) {
    return {
      status: 400,
      errorCode: 'unsupported_language',
      message: readable,
      messageBn: `${providerLabel}-এ নির্বাচিত ভাষাটি বর্তমানে সমর্থিত নয়।`,
      retryable: false,
    };
  }

  if (
    lower.includes('voice') && (lower.includes('not found') || lower.includes('invalid') || lower.includes('unknown') || lower.includes('unsupported'))
  ) {
    return {
      status: 400,
      errorCode: 'unsupported_voice',
      message: readable,
      messageBn: `${providerLabel}-এ নির্বাচিত ভয়েস আইডি পাওয়া যায়নি বা সমর্থিত নয়।`,
      retryable: false,
    };
  }

  if (
    statusHint === 404 ||
    safe.includes('NOT_FOUND') ||
    (lower.includes('model') && (lower.includes('not found') || lower.includes('unsupported') || lower.includes('deprecated')))
  ) {
    return {
      status: 404,
      errorCode: 'unsupported_model',
      message: readable,
      messageBn: `${providerLabel}-এর নির্বাচিত মডেলটি সমর্থিত নয় বা পাওয়া যায়নি।`,
      retryable: false,
    };
  }

  if (
    statusHint === 504 ||
    lower.includes('timed out') ||
    lower.includes('timeout') ||
    lower.includes('econnreset') ||
    lower.includes('enotfound') ||
    lower.includes('fetch failed') ||
    lower.includes('network')
  ) {
    return {
      status: 504,
      errorCode: 'network_error',
      message: readable,
      messageBn: `${providerLabel} সার্ভারে সংযোগ করা যাচ্ছে না বা নেটওয়ার্ক সময়সীমা পেরিয়ে গেছে।`,
      retryable: true,
    };
  }

  if (statusHint === 503 || safe.includes('503') || safe.includes('UNAVAILABLE')) {
    return {
      status: 503,
      errorCode: 'server_error',
      message: readable,
      messageBn: `${providerLabel} সার্ভার সাময়িকভাবে ব্যস্ত। কিছুক্ষণ পর আবার চেষ্টা করুন।`,
      retryable: true,
    };
  }

  return {
    status: statusHint && statusHint >= 400 && statusHint < 600 ? statusHint : 500,
    errorCode: 'server_error',
    message: readable,
    messageBn: `${providerLabel} সার্ভারে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।`,
    retryable: statusHint ? statusHint >= 500 : false,
  };
}

function parseGeminiError(err: unknown, secret?: string): ParsedApiError {
  return parseProviderError(err, 'Gemini TTS', secret);
}

async function retryWithBackoff<T>(
  task: () => Promise<T>,
  shouldRetry: (err: unknown) => boolean,
  maxAttempts = 2,
  baseDelayMs = 600
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await task();
    } catch (err) {
      lastErr = err;
      if (attempt >= maxAttempts || !shouldRetry(err)) {
        throw err;
      }
      const delay = baseDelayMs * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 180);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

function mapToIsoLang(code: string): string {
  const clean = (code || 'bn-BD').trim();
  if (clean.toLowerCase() === 'zh-cn' || clean.toLowerCase() === 'zh-tw') {
    return clean;
  }
  return clean.split(/[-_]/)[0].toLowerCase() || 'bn';
}

function detectSourceIso(text: string): string {
  const sample = text.slice(0, 600);
  if (/[\u0980-\u09FF]/.test(sample)) return 'bn';
  if (/[\u0900-\u097F]/.test(sample)) return 'hi';
  if (/[\u0B80-\u0BFF]/.test(sample)) return 'ta';
  if (/[\u0C00-\u0C7F]/.test(sample)) return 'te';
  if (/[\u0E00-\u0E7F]/.test(sample)) return 'th';
  if (/[\u0600-\u06FF]/.test(sample)) {
    return /[ٹڈڑںےھ]/.test(sample) ? 'ur' : 'ar';
  }
  if (/[\uAC00-\uD7AF]/.test(sample)) return 'ko';
  if (/[\u3040-\u30FF]/.test(sample)) return 'ja';
  if (/[\u4E00-\u9FAF]/.test(sample)) return 'zh-CN';
  if (/[\u0400-\u04FF]/.test(sample)) return 'ru';
  return 'en';
}

const SERVER_ACTING_CUE_REGEX =
  /(?:ফিসফিস|রাগী|রাগান্বিত|রাগে|শান্ত|নরম|কোমল|কঠোর|গম্ভীর|উত্তেজিত|ভীতু|ভয়ে|ভয়ে|আতঙ্কিত|অবাক|বিস্মিত|দুঃখী|দুঃখে|বেদনা|কাতর|কান্না|কাঁদতে|কাঁদা|হেসে|হাসতে|হাসি|মুচকি|দীর্ঘশ্বাস|চিৎকার|চেঁচিয়ে|চেঁচিয়ে|ধীরে|আস্তে|দ্রুত|জোরে|নীরবতা|নিরবতা|বিরতি|থেমে|আবেগ|স্বাভাবিক|প্রাণবন্ত|কণ্ঠে|স্বরে|ভঙ্গিতে|সুরে|টানে|হাস্যরস|ব্যঙ্গ|whisper|angry|angrily|sad|sadly|laugh|giggle|chuckle|cry|crying|sob|sigh|softly|quietly|calmly|loudly|shout|scream|nervous|scared|shocked|surprised|excited|serious|sarcastic|pause|beat|silence|music|sfx|bgm|tone|voice)/i;

const LEADING_SPEAKER_PREFIX_REGEX =
  /^(?:Voice[a-z0-9]{2,10}|Speaker\d{1,4}|Narrator|Heroine|Hero|Madam|Emu|Topu|Tuhin|Abir|Azhar|Aina|Yasir|MotherInLaw|Petni(?:Father|Mother)?|বর্ণনা(?:কারী)?|কথক(?:\s*\([^)]+\))?|নির্দেশনা|ভয়েস\s*নির্দেশনা|দৃশ্য(?:\s*নির্দেশনা)?|অভিনয়(?:\s*নির্দেশনা)?|সাউন্ড|আবহ|মিউজিক|SFX|BGM|NOTE)\s*[:：\-—]\s*/iu;

function sanitizeTextForTts(text: string): string {
  const cleaned = String(text || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !/^(?:নির্দেশনা|ভয়েস\s*নির্দেশনা|দৃশ্য\s*নির্দেশনা|SFX|BGM|NOTE)\s*[:：]/iu.test(line))
    .map((line) => {
      let out = line;
      while (LEADING_SPEAKER_PREFIX_REGEX.test(out)) {
        out = out.replace(LEADING_SPEAKER_PREFIX_REGEX, '').trim();
      }
      return out;
    })
    .join(' ')
    .replace(/\(\s*চলবে\s*\)/gi, '')
    .replace(/\[\s*পরবর্তী\s+পর্বই\s+শেষ\s+পর্ব\s*\]\.?/gi, '')
    .replace(
      /\[\s*(?:SFX|BGM|MUSIC|SOUND|PAUSE|SILENCE|AMBIENCE|FX|মিউজিক|আবহ|সাউন্ড|বিরতি|নির্দেশনা|দৃশ্য\s*পরিবর্তন|ব্যাকগ্রাউন্ড)[^\]]*\]/gi,
      ' '
    )
    .replace(/\[([^\[\]]{1,60})\]/g, (_full, inner: string) => {
      const tr = inner.trim();
      if (!tr) return ' ';
      if (/^(?:সুরা|সূরা|আয়াত|আয়াত|হাদিস)/i.test(tr)) return ' ';
      if (SERVER_ACTING_CUE_REGEX.test(tr) || tr.split(/\s+/).length <= 5) {
        return ' ';
      }
      return tr;
    })
    .replace(/\(([^()]{1,60})\)/g, (full, inner: string) => {
      const tr = inner.trim();
      if (!tr) return ' ';
      if (/^(?:চলবে|সমাপ্ত|OCR)/i.test(tr) || SERVER_ACTING_CUE_REGEX.test(tr)) {
        return ' ';
      }
      return full;
    })
    .replace(/[\[\]]/g, '')
    .replace(/\*{2,}/g, ', ')
    .replace(/—+/g, ', ')
    .replace(/\.{3,}/g, ', ')
    .replace(/\s+([।,.!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned;
}

function splitTextIntoChunks(text: string, maxLen: number): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) {
    return /[\p{L}\p{N}]/u.test(clean) ? [clean] : [];
  }

  const sentences = clean.split(/(?<=[।.!?؟\n,;:])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (!sentence || !/[\p{L}\p{N}]/u.test(sentence)) continue;
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      const words = sentence.split(/\s+/);
      let wordBuf = '';
      for (const word of words) {
        if ((wordBuf + ' ' + word).trim().length > maxLen) {
          if (wordBuf) chunks.push(wordBuf.trim());
          wordBuf = word;
        } else {
          wordBuf = (wordBuf + ' ' + word).trim();
        }
      }
      if (wordBuf) chunks.push(wordBuf.trim());
      continue;
    }

    if ((current + ' ' + sentence).trim().length > maxLen) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = (current + ' ' + sentence).trim();
    }
  }
  if (current && /[\p{L}\p{N}]/u.test(current)) chunks.push(current.trim());
  return chunks;
}

// Free Translation Provider 1 & 2: Gemini (gemini-4-hydrogen -> gemini-3.5-flash-lite)
async function translateWithGeminiModel(
  ai: GoogleGenAI,
  model: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite',
  parts: TtsPartInput[],
  targetLanguageCode: string,
  targetLanguageName: string
): Promise<string[]> {
  const indexedLines = parts.map((p, index) => ({
    index,
    speaker: String(p.speakerTag || 'Narrator').slice(0, 40),
    text: String(p.text || '').slice(0, 4000),
  }));

  const prompt = [
    `Translate the following audio drama lines accurately and naturally into ${targetLanguageName} (${targetLanguageCode}).`,
    'Preserve character emotion, conversational flow, dramatic pauses, and speaker tone.',
    'Return every index 1-to-1 without merging, skipping, or adding commentary.',
    '',
    JSON.stringify(indexedLines),
  ].join('\n');

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      ...(model === 'gemini-4-hydrogen'
        ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
        : {}),
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            index: { type: Type.INTEGER },
            translatedText: { type: Type.STRING },
          },
          required: ['index', 'translatedText'],
        },
      },
    },
  });

  const rawJson = (response.text ?? '[]').trim();
  const parsed = JSON.parse(rawJson) as Array<{
    index: number;
    translatedText: string;
  }>;

  const byIndex = new Map<number, string>();
  for (const item of parsed) {
    if (
      typeof item?.index === 'number' &&
      typeof item?.translatedText === 'string'
    ) {
      byIndex.set(item.index, item.translatedText.trim());
    }
  }
  return parts.map((p, idx) => byIndex.get(idx) || p.text);
}

// Free Translation Provider 3: Free Translator API (ftapi.pythonanywhere.com)
async function translateLineWithFtapi(
  text: string,
  srcIso: string,
  dstIso: string
): Promise<string | null> {
  const chunks = splitTextIntoChunks(text, 420);
  const translatedChunks: string[] = [];
  for (const chunk of chunks) {
    const url = `https://ftapi.pythonanywhere.com/translate?sl=${encodeURIComponent(srcIso)}&dl=${encodeURIComponent(dstIso)}&text=${encodeURIComponent(chunk)}`;
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0' },
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { 'destination-text'?: string };
      if (!json?.['destination-text']) return null;
      translatedChunks.push(json['destination-text'].trim());
    } finally {
      clearTimeout(tid);
    }
  }
  return translatedChunks.join(' ').trim() || null;
}

// Free Translation Provider 4: MyMemory Free Translation API (api.mymemory.translated.net)
async function translateLineWithMyMemory(
  text: string,
  srcIso: string,
  dstIso: string
): Promise<string | null> {
  const chunks = splitTextIntoChunks(text, 420);
  const translatedChunks: string[] = [];
  for (const chunk of chunks) {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${encodeURIComponent(`${srcIso}|${dstIso}`)}`;
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const json = (await res.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
      };
      if (json?.responseStatus === 429 || !json?.responseData?.translatedText) {
        return null;
      }
      translatedChunks.push(json.responseData.translatedText.trim());
    } finally {
      clearTimeout(tid);
    }
  }
  return translatedChunks.join(' ').trim() || null;
}

let cachedSilenceGapMp3: Buffer | null | undefined = undefined;

function getSilenceGapMp3(): Buffer | null {
  if (cachedSilenceGapMp3 !== undefined) return cachedSilenceGapMp3;
  try {
    const ff = spawnSync(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-f',
        'lavfi',
        '-i',
        'anullsrc=r=24000:cl=mono',
        '-t',
        '0.16',
        '-ar',
        '24000',
        '-ac',
        '1',
        '-b:a',
        '64k',
        '-f',
        'mp3',
        'pipe:1',
      ],
      { maxBuffer: 1024 * 1024 }
    );
    cachedSilenceGapMp3 =
      ff.status === 0 && ff.stdout && ff.stdout.length > 0 ? ff.stdout : null;
  } catch {
    cachedSilenceGapMp3 = null;
  }
  return cachedSilenceGapMp3;
}

function shapeMp3BySpeakerGender(
  rawMp3: Buffer,
  gender: 'male' | 'female',
  voiceName: string
): Buffer {
  if (rawMp3.length === 0) return rawMp3;
  let filter: string;
  if (gender === 'male') {
    if (voiceName === 'Charon') {
      // Mature/deep male (তুহিন, আজহার ভাই, হোটেলবয়)
      filter =
        'rubberband=pitch=0.71:tempo=0.96:transients=smooth:detector=compound,bass=g=3.8:f=140,apad=pad_dur=0.06,aresample=24000';
    } else if (voiceName === 'Fenrir') {
      // Warm friend male (তপু, আবীর, বরগুনার ছেলে) — clearly distinct from Emu (Puck)
      filter =
        'rubberband=pitch=0.77:transients=smooth:detector=compound,bass=g=3.2:f=150,treble=g=-1.2:f=3400,apad=pad_dur=0.06,aresample=24000';
    } else {
      // Lead young male (ইমু / Puck)
      filter =
        'rubberband=pitch=0.84:transients=smooth:detector=compound,bass=g=2.0:f=180,apad=pad_dur=0.06,aresample=24000';
    }
  } else {
    filter =
      voiceName === 'Zephyr'
        ? 'rubberband=pitch=1.09:transients=smooth,treble=g=1.8:f=3200,apad=pad_dur=0.06,aresample=24000'
        : 'rubberband=pitch=1.03:transients=smooth,treble=g=1.2:f=3000,apad=pad_dur=0.06,aresample=24000';
  }

  try {
    const ff = spawnSync(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-f',
        'mp3',
        '-i',
        'pipe:0',
        '-af',
        filter,
        '-ar',
        '24000',
        '-ac',
        '1',
        '-b:a',
        '64k',
        '-f',
        'mp3',
        'pipe:1',
      ],
      { input: rawMp3, maxBuffer: 12 * 1024 * 1024 }
    );
    if (ff.status === 0 && ff.stdout && ff.stdout.length > 0) {
      return ff.stdout;
    }
  } catch {
    // Fallback to raw MP3 if ffmpeg is unavailable
  }
  return rawMp3;
}

// Free Multi-Language TTS Fallback: Google Free Translate TTS + per-speaker Male/Female Voice Shaping (MP3, 21 languages, no key)
async function synthesizeWithGoogleFreeTts(
  parts: TtsPartInput[],
  targetLanguageCode: string
): Promise<{ audioBase64: string; modelUsed: string; mimeType: string }> {
  const combinedText = parts.map((p) => p.text).join(' ');
  const langIso =
    !targetLanguageCode || targetLanguageCode === 'auto'
      ? detectSourceIso(combinedText)
      : mapToIsoLang(targetLanguageCode);

  // Merge consecutive parts with the exact same speakerTag & voiceName to minimize requests
  const speakerTurns: TtsPartInput[] = [];
  for (const p of parts) {
    const cleanText = sanitizeTextForTts(p.text || '');
    if (!cleanText) continue;
    const prev = speakerTurns[speakerTurns.length - 1];
    if (
      prev &&
      prev.speakerTag === p.speakerTag &&
      prev.voiceName === p.voiceName
    ) {
      prev.text = `${prev.text} ${cleanText}`;
    } else {
      speakerTurns.push({ ...p, text: cleanText });
    }
  }

  if (speakerTurns.length === 0) {
    throw new Error('No text to synthesize.');
  }

  const finalMp3Parts: Buffer[] = [];
  const silenceGap = getSilenceGapMp3();

  for (let tIdx = 0; tIdx < speakerTurns.length; tIdx++) {
    const turn = speakerTurns[tIdx];
    const chunks = splitTextIntoChunks(turn.text, 175);
    const turnRawMp3s: Buffer[] = [];

    for (const chunk of chunks) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(langIso)}&q=${encodeURIComponent(chunk)}`;
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), 9000);
      try {
        const res = await fetch(url, {
          signal: controller.signal,
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            Referer: 'https://translate.google.com/',
          },
        });
        if (!res.ok) {
          throw new Error(`Free Multi-Language TTS returned ${res.status}`);
        }
        const arr = await res.arrayBuffer();
        if (arr.byteLength > 0) {
          turnRawMp3s.push(Buffer.from(arr));
        }
      } finally {
        clearTimeout(tid);
      }
    }

    if (turnRawMp3s.length > 0) {
      const turnRaw = Buffer.concat(turnRawMp3s);
      const gender = resolvePartGender(turn);
      const shaped = shapeMp3BySpeakerGender(turnRaw, gender, turn.voiceName);
      if (tIdx > 0 && silenceGap) {
        finalMp3Parts.push(silenceGap);
      }
      finalMp3Parts.push(shaped);
    }
  }

  if (finalMp3Parts.length === 0) {
    throw new Error('Free Multi-Language TTS returned empty audio.');
  }

  return {
    audioBase64: Buffer.concat(finalMp3Parts).toString('base64'),
    modelUsed: 'google-free-gendered-tts',
    mimeType: 'audio/mpeg',
  };
}

function mergeWavBase64Server(base64List: string[]): string {
  if (base64List.length === 1) return base64List[0];
  const parsed = base64List.map((b64) => {
    const buf = Buffer.from(b64, 'base64');
    if (
      buf.length >= 44 &&
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WAVE'
    ) {
      let offset = 12;
      let pcm = buf.subarray(44);
      let audioFormat = 1;
      let numChannels = 1;
      let sampleRate = 24000;
      let bitsPerSample = 16;
      while (offset + 8 <= buf.length) {
        const id = buf.toString('ascii', offset, offset + 4);
        const sz = buf.readUInt32LE(offset + 4);
        const start = offset + 8;
        const end = Math.min(buf.length, start + sz);
        if (id === 'fmt ' && sz >= 16 && start + 16 <= buf.length) {
          audioFormat = buf.readUInt16LE(start);
          numChannels = buf.readUInt16LE(start + 2);
          sampleRate = buf.readUInt32LE(start + 4);
          bitsPerSample = buf.readUInt16LE(start + 14);
        } else if (id === 'data') {
          pcm = buf.subarray(start, end);
        }
        offset = start + sz + (sz % 2);
      }
      return { audioFormat, numChannels, sampleRate, bitsPerSample, pcm };
    }
    return {
      audioFormat: 1,
      numChannels: 1,
      sampleRate: 24000,
      bitsPerSample: 16,
      pcm: buf,
    };
  });

  const fmt = parsed[0];
  const totalPcm = parsed.reduce((sum, p) => sum + p.pcm.length, 0);
  const out = Buffer.alloc(44 + totalPcm);
  const blockAlign = (fmt.numChannels * fmt.bitsPerSample) / 8;
  const byteRate = fmt.sampleRate * blockAlign;

  out.write('RIFF', 0, 'ascii');
  out.writeUInt32LE(36 + totalPcm, 4);
  out.write('WAVE', 8, 'ascii');
  out.write('fmt ', 12, 'ascii');
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(fmt.audioFormat, 20);
  out.writeUInt16LE(fmt.numChannels, 22);
  out.writeUInt32LE(fmt.sampleRate, 24);
  out.writeUInt32LE(byteRate, 28);
  out.writeUInt16LE(blockAlign, 32);
  out.writeUInt16LE(fmt.bitsPerSample, 34);
  out.write('data', 36, 'ascii');
  out.writeUInt32LE(totalPcm, 40);

  let pos = 44;
  for (const item of parsed) {
    item.pcm.copy(out, pos);
    pos += item.pcm.length;
  }
  return out.toString('base64');
}

function wrapRawPcmToWavBuffer(
  pcmBuf: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Buffer {
  // If already a valid RIFF/WAVE container, return as-is
  if (
    pcmBuf.length >= 44 &&
    pcmBuf.toString('ascii', 0, 4) === 'RIFF' &&
    pcmBuf.toString('ascii', 8, 12) === 'WAVE'
  ) {
    return pcmBuf;
  }
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + pcmBuf.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcmBuf.length, 40);
  return Buffer.concat([header, pcmBuf]);
}

function parseSampleRateFromMime(mimeType?: string): number {
  if (!mimeType) return 24000;
  const match = mimeType.match(/rate=(\d{4,6})/i);
  if (match) {
    const rate = Number(match[1]);
    if (Number.isFinite(rate) && rate >= 8000 && rate <= 96000) {
      return rate;
    }
  }
  return 24000;
}

function splitTextIntoSafeChunks(text: string, maxChars = 1500): string[] {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return [trimmed];

  // Split safely on Bengali dari (।), sentence punctuations, or newlines
  const sentences = trimmed.split(/(?<=[।.?!\n])\s+/).filter(Boolean);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (!current) {
      if (sentence.length <= maxChars) {
        current = sentence;
      } else {
        // Hard-split exceptionally long unpunctuated segment on whitespace
        const words = sentence.split(/\s+/);
        let wordBuf = '';
        for (const w of words) {
          if (wordBuf.length + w.length + 1 > maxChars && wordBuf) {
            chunks.push(wordBuf.trim());
            wordBuf = w;
          } else {
            wordBuf = wordBuf ? `${wordBuf} ${w}` : w;
          }
        }
        if (wordBuf) current = wordBuf;
      }
      continue;
    }
    if (current.length + sentence.length + 1 <= maxChars) {
      current = `${current} ${sentence}`;
    } else {
      chunks.push(current.trim());
      current = sentence;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

async function synthesizeWithGemini25Preview(params: {
  ttsAi: GoogleGenAI;
  model: 'gemini-2.5-flash-preview-tts' | 'gemini-2.5-pro-preview-tts';
  sanitizedParts: TtsPartInput[];
  uniqueSpeakers: Array<{ speakerTag: string; voiceName: string }>;
  langPrefix: string;
}): Promise<string> {
  const { ttsAi, model, sanitizedParts, uniqueSpeakers, langPrefix } = params;
  const totalChars = sanitizedParts.reduce((sum, p) => sum + p.text.length, 0);

  const extractWavFromResponse = (response: unknown): string => {
    const resp = response as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            inlineData?: { data?: string; mimeType?: string };
          }>;
        };
      }>;
    };
    const inlinePart = resp?.candidates?.[0]?.content?.parts?.find(
      (pt) => pt?.inlineData?.data
    );
    const rawBase64 = inlinePart?.inlineData?.data;
    if (!rawBase64) {
      throw Object.assign(new Error(`No audio data returned from ${model}`), {
        status: 502,
        errorCode: 'invalid_audio_response',
      });
    }
    const mimeType = inlinePart?.inlineData?.mimeType || 'audio/L16;codec=pcm;rate=24000';
    const decoded = Buffer.from(rawBase64, 'base64');
    const wavBuf = wrapRawPcmToWavBuffer(decoded, parseSampleRateFromMime(mimeType), 1, 16);
    if (!isValidAudioBuffer(wavBuf, 'audio/wav')) {
      throw Object.assign(new Error(`Invalid WAV audio returned from ${model}`), {
        status: 502,
        errorCode: 'invalid_audio_response',
      });
    }
    return wavBuf.toString('base64');
  };

  // Multi-speaker mode (2 speakers, safe length under 1800 chars)
  if (uniqueSpeakers.length === 2 && totalChars <= 1800) {
    const transcript = sanitizedParts
      .map((p) => `${p.speakerTag}: ${p.text}`)
      .join('\n');
    const styleHints = Array.from(
      new Map(
        sanitizedParts
          .filter((p) => (p.style || '').trim())
          .map((p) => [p.speakerTag, (p.style || '').trim()])
      ).entries()
    )
      .map(([sp, st]) => `${sp}: ${st}`)
      .join('; ');
    const styleGuide = styleHints
      ? `Character performance notes (do NOT read aloud): ${styleHints}. `
      : '';
    const promptText = `${langPrefix}${styleGuide}Read the following Bengali audio drama dialogue naturally with expressive emotion and pauses. Only speak the dialogue lines.\n\n${transcript}`;
    const response = await ttsAi.models.generateContent({
      model,
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: uniqueSpeakers.map((sp) => ({
              speaker: sp.speakerTag,
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: sp.voiceName,
                },
              },
            })),
          },
        },
      },
    });
    return extractWavFromResponse(response);
  }

  // Single-speaker or long-text chunking mode: preserve speaker and emotional style shifts
  const groups: TtsPartInput[] = [];
  for (const p of sanitizedParts) {
    const prev = groups[groups.length - 1];
    if (
      prev &&
      prev.speakerTag === p.speakerTag &&
      prev.voiceName === p.voiceName &&
      (prev.style || '').trim() === (p.style || '').trim()
    ) {
      prev.text = `${prev.text} ${p.text}`;
    } else {
      groups.push({ ...p });
    }
  }

  const wavChunks: string[] = [];
  for (const grp of groups) {
    const g = resolvePartGender(grp);
    const genderCue =
      g === 'female' ? 'Female character voice. ' : 'Male character voice. ';
    const styleCue = grp.style ? `${grp.style}. ` : '';
    const safeChunks = splitTextIntoSafeChunks(grp.text, 1500);
    for (const chunkText of safeChunks) {
      const promptText = `${langPrefix}${genderCue}${styleCue}Read ONLY the following text aloud naturally with expressive storytelling tone:\n\n${chunkText}`;
      const response = await ttsAi.models.generateContent({
        model,
        contents: [{ role: 'user', parts: [{ text: promptText }] }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: grp.voiceName,
              },
            },
          },
        },
      });
      wavChunks.push(extractWavFromResponse(response));
    }
  }

  return mergeWavBase64Server(wavChunks);
}

async function synthesizeWithGeminiModel(params: {
  ttsAi: GoogleGenAI;
  model: GeminiTtsModelId;
  parts: TtsPartInput[];
  uniqueSpeakers: Array<{ speakerTag: string; voiceName: string }>;
  langPrefix: string;
  targetLanguageCode?: string;
}): Promise<string> {
  const { ttsAi, model, parts, uniqueSpeakers, langPrefix, targetLanguageCode } = params;

  const formatStyle = (p: TtsPartInput) => {
    const g = resolvePartGender(p);
    const genderCue =
      g === 'female' ? 'Female character voice. ' : 'Male character voice. ';
    const actingCue = (p.style || '').trim();
    const actingSegment = actingCue ? `Acting & emotion: ${actingCue}. ` : '';
    return `${langPrefix}${genderCue}${actingSegment}Read ONLY the exact spoken dialogue text naturally with rich emotional expression and realistic pauses. Never read any speaker name, tag, label, or stage direction aloud.`;
  };

  const sanitizedParts = parts
    .map((p) => ({
      ...p,
      voiceName: resolveLockedGeminiVoiceForModel(p, model),
      text: sanitizeTextForTts(p.text),
    }))
    .filter((p) => Boolean(p.text));

  if (sanitizedParts.length === 0) {
    throw Object.assign(
      new Error('No spoken text remaining after stripping instructions.'),
      { status: 400 }
    );
  }

  const effectiveSpeakerMap = new Map<string, string>();
  for (const spPart of sanitizedParts) {
    const tag = String(spPart.speakerTag || 'Narrator').trim();
    if (!effectiveSpeakerMap.has(tag)) {
      effectiveSpeakerMap.set(tag, spPart.voiceName);
    }
  }
  const effectiveSpeakers =
    effectiveSpeakerMap.size > 0
      ? Array.from(effectiveSpeakerMap.entries()).map(([speakerTag, voiceName]) => ({
          speakerTag,
          voiceName,
        }))
      : uniqueSpeakers;

  const canMulti =
    model === 'gemini-3.8-flash-tts' && effectiveSpeakers.length === 2;

  // Gemini 2.5 Preview TTS uses models.generateContent (v1beta) returning raw PCM -> wrap to WAV
  if (isGemini25PreviewModel(model)) {
    return synthesizeWithGemini25Preview({
      ttsAi,
      model: model as 'gemini-2.5-flash-preview-tts' | 'gemini-2.5-pro-preview-tts',
      sanitizedParts,
      uniqueSpeakers: effectiveSpeakers,
      langPrefix,
    });
  }

  const normalizedLang =
    targetLanguageCode && targetLanguageCode !== 'auto'
      ? targetLanguageCode
      : /[\u0980-\u09FF]/.test(sanitizedParts.map((p) => p.text).join(' '))
        ? 'bn-BD'
        : 'en-US';

  const geminiCallTimeoutMs = model === 'gemini-3.8-flash-lite-tts' ? 18_000 : 25_000;
  const runInteractionWithTimeout = async <T>(p: Promise<T>): Promise<T> => {
    let tid: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        p,
        new Promise<T>((_, reject) => {
          tid = setTimeout(() => {
            reject(
              Object.assign(
                new Error(`${model} timed out after ${geminiCallTimeoutMs}ms`),
                { status: 504, errorCode: 'network_error' as TtsErrorCode }
              )
            );
          }, geminiCallTimeoutMs);
        }),
      ]);
    } finally {
      if (tid) clearTimeout(tid);
    }
  };

  if (canMulti) {
    const interaction = await runInteractionWithTimeout(
      ttsAi.interactions.create({
        model,
        input: sanitizedParts.map((p) => ({
          type: 'text' as const,
          text: `${p.speakerTag}: ${p.text}`,
          annotations: [
            {
              type: 'speech_metadata' as const,
              speaker: p.speakerTag,
              style: formatStyle(p),
            },
          ],
        })),
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: {
            speakers: effectiveSpeakers.map((sp) => ({
              speaker: sp.speakerTag,
              voice: sp.voiceName,
            })),
          },
        },
        store: false,
      })
    );

    const audioBase64 = interaction?.output_audio?.data;
    if (!audioBase64) {
      throw Object.assign(new Error(`No audio data returned from ${model}`), {
        status: 502,
        errorCode: 'invalid_audio_response',
      });
    }
    const decoded = Buffer.from(audioBase64, 'base64');
    if (!isValidAudioBuffer(decoded, 'audio/wav')) {
      throw Object.assign(new Error(`Invalid WAV audio returned from ${model}`), {
        status: 502,
        errorCode: 'invalid_audio_response',
      });
    }
    return audioBase64;
  }

  // Single-speaker TTS (or lite model fallback): preserve speaker and emotional style shifts
  const groups: TtsPartInput[] = [];
  for (const p of sanitizedParts) {
    const prev = groups[groups.length - 1];
    if (
      prev &&
      prev.speakerTag === p.speakerTag &&
      prev.voiceName === p.voiceName &&
      (prev.style || '').trim() === (p.style || '').trim()
    ) {
      prev.text = `${prev.text} ${p.text}`;
    } else {
      groups.push({ ...p });
    }
  }

  const wavChunks: string[] = [];
  for (const grp of groups) {
    const interaction = await runInteractionWithTimeout(
      ttsAi.interactions.create({
        model,
        input: [
          {
            type: 'text' as const,
            text: grp.text,
            annotations: [
              {
                type: 'speech_metadata' as const,
                style: formatStyle(grp),
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: normalizedLang,
              voice: grp.voiceName,
            },
          ],
        },
        store: false,
      })
    );
    const chunkBase64 = interaction?.output_audio?.data;
    if (!chunkBase64) {
      throw Object.assign(new Error(`No audio data returned from ${model}`), {
        status: 502,
        errorCode: 'invalid_audio_response',
      });
    }
    const decoded = Buffer.from(chunkBase64, 'base64');
    if (!isValidAudioBuffer(decoded, 'audio/wav')) {
      throw Object.assign(new Error(`Invalid WAV audio returned from ${model}`), {
        status: 502,
        errorCode: 'invalid_audio_response',
      });
    }
    wavChunks.push(chunkBase64);
  }

  return mergeWavBase64Server(wavChunks);
}

const geminiModelCooldownUntil = new Map<string, number>();

type PreferredTtsProvider =
  | 'auto'
  | 'gemini'
  | 'gemini_25_flash'
  | 'gemini_25_pro'
  | 'cartesia'
  | 'edge'
  | 'google_free';

interface SynthesizeCoreParams {
  parts: TtsPartInput[];
  useLiteForSingle?: boolean;
  targetLanguageCode?: string;
  targetLanguageLabel?: string;
  preferredTtsProvider?: PreferredTtsProvider;
  forceRegenerate?: boolean;
  primaryModel?: GeminiTtsModelId;
  secondaryModel?: GeminiTtsModelId;
  bengaliPronunciationBoost?: boolean;
}

interface SynthesizeCoreResult {
  audioBase64: string;
  modelUsed: string;
  mimeType: string;
  providerUsed: string;
  fromServerCache: boolean;
}

function resolveEdgeVoiceId(part: TtsPartInput): string {
  const gender = resolvePartGender(part);
  const locked = part.engineVoices?.edge?.trim();
  if (gender === 'female') {
    return locked === EDGE_TTS_FEMALE_VOICE ? locked : EDGE_TTS_FEMALE_VOICE;
  }
  return locked === EDGE_TTS_MALE_VOICE ? locked : EDGE_TTS_MALE_VOICE;
}

async function synthesizeEdgeChunkWithTimeout(
  voiceName: string,
  text: string
): Promise<Buffer> {
  const escaped = escapeXmlForSsml(text);
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 10_000,
    synthesisTimeoutMs: EDGE_TTS_TIMEOUT_MS,
  });

  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const streamRef: { current: NodeJS.ReadableStream | null } = { current: null };
  try {
    const synthesisPromise = (async () => {
      await tts.setMetadata(voiceName, EDGE_TTS_OUTPUT_FORMAT);
      const { audioStream } = tts.toStream(escaped);
      streamRef.current = audioStream;
      const chunks: Buffer[] = [];
      return await new Promise<Buffer>((resolve, reject) => {
        let settled = false;
        const doneResolve = (val: Buffer) => {
          if (settled) return;
          settled = true;
          resolve(val);
        };
        const doneReject = (err: unknown) => {
          if (settled) return;
          settled = true;
          reject(err);
        };
        audioStream.on('data', (chunk: Buffer | Uint8Array) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        audioStream.once('end', () => {
          doneResolve(Buffer.concat(chunks));
        });
        // Keep persistent error listener so closing the socket in finally never throws uncaughtException
        audioStream.on('error', (err: unknown) => {
          doneReject(err);
        });
      });
    })();

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(
          Object.assign(
            new Error('Edge TTS অনুরোধ ৩০ সেকেন্ডের মধ্যে শেষ হয়নি।'),
            { status: 504, errorCode: 'network_error' as TtsErrorCode }
          )
        );
      }, EDGE_TTS_TIMEOUT_MS);
    });

    const buf = await Promise.race([synthesisPromise, timeoutPromise]);
    if (!isValidAudioBuffer(buf, 'audio/mpeg')) {
      throw Object.assign(
        new Error('Edge TTS থেকে বৈধ MP3 অডিও তৈরি হয়নি।'),
        { status: 502, errorCode: 'invalid_audio_response' as TtsErrorCode }
      );
    }
    return buf;
  } catch (err) {
    const hasBn = err instanceof Error && /[\u0980-\u09FF]/.test(err.message);
    if (hasBn) throw err;
    const rawMsg = err instanceof Error ? err.message : String(err);
    throw Object.assign(
      new Error(`Edge TTS ত্রুটি: ${rawMsg}`),
      { status: 502, errorCode: 'network_error' as TtsErrorCode }
    );
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    // Keep error listener attached during close
    if (streamRef.current && typeof streamRef.current.on === 'function') {
      streamRef.current.on('error', () => undefined);
    }
    try {
      tts.close();
    } catch {
      // Ignore close errors
    }
  }
}

function isTransientEdgeTtsError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (/৩০ সেকেন্ডের মধ্যে শেষ হয়নি/i.test(msg)) {
    return false;
  }
  return /turn\.end|Stream closed|connection closed|WebSocket error|not open|ECONNRESET|ETIMEDOUT|socket hang up|বৈধ MP3 অডিও তৈরি হয়নি/i.test(
    msg
  );
}

async function synthesizeWithEdgeTts(
  parts: TtsPartInput[],
  _targetLangCode: string
): Promise<{
  audioBase64: string;
  modelUsed: string;
  mimeType: string;
}> {
  // Group consecutive turns with the same voice, keeping chunks compact (<= 600 chars)
  // so Edge TTS WebSocket requests stay fast and rarely truncate.
  const MAX_EDGE_CHUNK_CHARS = 600;
  const MAX_EDGE_RETRIES = 2;
  const RETRY_DELAYS_MS = [250, 600];
  const EDGE_CONCURRENCY = 1;

  const groupedTurns: Array<{ voiceName: string; text: string }> = [];
  for (const rawPart of parts) {
    const cleanText = sanitizeTextForTts(rawPart.text || '');
    // Skip punctuation-only fragments (e.g. "—") that cause Edge TTS to return 0 bytes
    if (!cleanText || !/[\p{L}\p{N}]/u.test(cleanText)) continue;
    const voiceName = resolveEdgeVoiceId(rawPart);
    const prev = groupedTurns[groupedTurns.length - 1];
    if (
      prev &&
      prev.voiceName === voiceName &&
      prev.text.length + cleanText.length + 1 <= MAX_EDGE_CHUNK_CHARS
    ) {
      prev.text = `${prev.text} ${cleanText}`;
    } else {
      groupedTurns.push({ voiceName, text: cleanText });
    }
  }

  const jobs: Array<{ voiceName: string; chunkText: string }> = [];
  for (const turn of groupedTurns) {
    const chunks = splitTextIntoSafeChunks(turn.text, MAX_EDGE_CHUNK_CHARS);
    for (const chunkText of chunks) {
      if (!chunkText || !/[\p{L}\p{N}]/u.test(chunkText)) continue;
      jobs.push({ voiceName: turn.voiceName, chunkText });
    }
  }

  if (jobs.length === 0) {
    throw Object.assign(new Error('পড়ার মতো কোনো টেক্সট পাওয়া যায়নি।'), {
      status: 400,
    });
  }

  const mp3Buffers: Buffer[] = new Array(jobs.length);
  let nextIdx = 0;
  let firstError: unknown = null;

  const workerCount = Math.min(EDGE_CONCURRENCY, jobs.length);
  await Promise.all(
    Array.from({ length: workerCount }, async () => {
      while (!firstError) {
        const idx = nextIdx++;
        if (idx >= jobs.length) return;
        const job = jobs[idx];
        let buf: Buffer | null = null;
        let lastErr: unknown = null;
        for (let attempt = 0; attempt <= MAX_EDGE_RETRIES; attempt++) {
          if (firstError) return;
          try {
            buf = await synthesizeEdgeChunkWithTimeout(
              job.voiceName,
              job.chunkText
            );
            break;
          } catch (err) {
            lastErr = err;
            if (attempt < MAX_EDGE_RETRIES && isTransientEdgeTtsError(err)) {
              const delayMs =
                RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)];
              await new Promise((resolve) => setTimeout(resolve, delayMs));
              continue;
            }
            firstError = err;
            return;
          }
        }
        if (!buf) {
          firstError =
            lastErr ?? new Error('Edge TTS থেকে বৈধ MP3 অডিও তৈরি হয়নি।');
          return;
        }
        mp3Buffers[idx] = buf;
      }
    })
  );

  if (firstError) {
    throw firstError;
  }

  const validBuffers = mp3Buffers.filter(Boolean);
  if (validBuffers.length === 0) {
    throw Object.assign(new Error('পড়ার মতো কোনো টেক্সট পাওয়া যায়নি।'), {
      status: 400,
    });
  }

  const merged =
    validBuffers.length === 1 ? validBuffers[0] : Buffer.concat(validBuffers);
  return {
    audioBase64: merged.toString('base64'),
    modelUsed: EDGE_TTS_MODEL_ID,
    mimeType: 'audio/mpeg',
  };
}

async function synthesizeSceneCore(
  params: SynthesizeCoreParams
): Promise<SynthesizeCoreResult> {
  const { parts } = params;
  if (!Array.isArray(parts) || parts.length === 0) {
    throw Object.assign(new Error('Scene parts cannot be empty.'), { status: 400 });
  }

  const preferredProvider: PreferredTtsProvider = params.preferredTtsProvider ?? 'auto';
  const targetLangCode = params.targetLanguageCode?.trim() || 'auto';

  const modelNamespaceTag =
    preferredProvider === 'gemini_25_flash'
      ? 'g25f'
      : preferredProvider === 'gemini_25_pro'
        ? 'g25p'
        : preferredProvider === 'edge'
          ? 'edge'
          : undefined;
  const contentHash = buildSceneContentHash(parts, targetLangCode, modelNamespaceTag);
  const legacyHash = buildSceneContentHash(parts, targetLangCode, modelNamespaceTag, false);
  const hasCustomGeminiOverride = parts.some((p) => {
    const ov = normalizeCustomEngineOverrides(p);
    return Boolean(ov && (ov.gemini || ov.gemini_25_flash || ov.gemini_25_pro));
  });
  const forceRegenerate = Boolean(params.forceRegenerate);

  if (forceRegenerate) {
    deleteServerAudioCache(contentHash);
    if (legacyHash !== contentHash) {
      deleteServerAudioCache(legacyHash);
    }
  }

  // Direct Edge TTS mode (no API key required, persistent MP3 cache)
  if (preferredProvider === 'edge') {
    if (!forceRegenerate) {
      const cachedEdge = readServerAudioCache('edge', contentHash);
      if (cachedEdge) {
        return {
          audioBase64: cachedEdge.audioBase64,
          modelUsed: cachedEdge.modelUsed,
          mimeType: cachedEdge.mimeType,
          providerUsed: cachedEdge.providerUsed,
          fromServerCache: true,
        };
      }
    }
    const edgeRes = await synthesizeWithEdgeTts(parts, targetLangCode);
    writeServerAudioCache('edge', contentHash, {
      audioBase64: edgeRes.audioBase64,
      modelUsed: edgeRes.modelUsed,
      mimeType: edgeRes.mimeType,
      providerUsed: EDGE_TTS_MODEL_ID,
      createdAt: new Date().toISOString(),
    });
    return {
      ...edgeRes,
      providerUsed: EDGE_TTS_MODEL_ID,
      fromServerCache: false,
    };
  }

  // Direct Cartesia Sonic TTS mode when selected
  if (preferredProvider === 'cartesia') {
    if (!forceRegenerate) {
      const cachedCartesia = readServerAudioCache('cartesia', contentHash);
      if (cachedCartesia) {
        return {
          audioBase64: cachedCartesia.audioBase64,
          modelUsed: cachedCartesia.modelUsed,
          mimeType: cachedCartesia.mimeType,
          providerUsed: cachedCartesia.providerUsed,
          fromServerCache: true,
        };
      }
    }
    const cartesiaRes = await synthesizeWithCartesiaTts(parts, targetLangCode);
    writeServerAudioCache('cartesia', contentHash, {
      audioBase64: cartesiaRes.audioBase64,
      modelUsed: cartesiaRes.modelUsed,
      mimeType: cartesiaRes.mimeType,
      providerUsed: 'cartesia-sonic',
      createdAt: new Date().toISOString(),
    });
    return {
      ...cartesiaRes,
      providerUsed: 'cartesia-sonic',
      fromServerCache: false,
    };
  }

  // 0. Check permanent server-side disk cache first (ZERO repeat credits!) unless regenerating
  let cachedEdgeFallback: CachedAudioDiskEntry | null = null;
  if (!forceRegenerate && preferredProvider !== 'google_free') {
    const cachedGemini =
      readServerAudioCache('gemini', contentHash) ??
      (!hasCustomGeminiOverride && legacyHash !== contentHash
        ? readServerAudioCache('gemini', legacyHash)
        : null);
    if (cachedGemini) {
      return {
        audioBase64: cachedGemini.audioBase64,
        modelUsed: cachedGemini.modelUsed,
        mimeType: cachedGemini.mimeType,
        providerUsed: cachedGemini.providerUsed,
        fromServerCache: true,
      };
    }
    if (preferredProvider === 'auto') {
      const cachedCartesia = readServerAudioCache('cartesia', contentHash);
      if (cachedCartesia) {
        return {
          audioBase64: cachedCartesia.audioBase64,
          modelUsed: cachedCartesia.modelUsed,
          mimeType: cachedCartesia.mimeType,
          providerUsed: cachedCartesia.providerUsed,
          fromServerCache: true,
        };
      }
      const g25fHash = buildSceneContentHash(parts, targetLangCode, 'g25f');
      const g25fLegacyHash = buildSceneContentHash(parts, targetLangCode, 'g25f', false);
      const cachedG25f =
        readServerAudioCache('gemini', g25fHash) ??
        (!hasCustomGeminiOverride && g25fLegacyHash !== g25fHash
          ? readServerAudioCache('gemini', g25fLegacyHash)
          : null);
      if (cachedG25f) {
        return {
          audioBase64: cachedG25f.audioBase64,
          modelUsed: cachedG25f.modelUsed,
          mimeType: cachedG25f.mimeType,
          providerUsed: cachedG25f.providerUsed,
          fromServerCache: true,
        };
      }
      // Keep cached Edge only as last-resort fallback in step 4 so previously timed-out
      // flat Edge caches automatically upgrade back to expressive Gemini/Cartesia!
      cachedEdgeFallback =
        readServerAudioCache('edge', contentHash) ??
        (legacyHash !== contentHash ? readServerAudioCache('edge', legacyHash) : null);
    }
  }

  // Direct Google Free Multi-Language TTS mode ONLY when manually selected (online-only, NEVER cached on disk)
  if (preferredProvider === 'google_free') {
    const freeRes = await synthesizeWithGoogleFreeTts(parts, targetLangCode);
    return {
      ...freeRes,
      providerUsed: 'google-free-tts',
      fromServerCache: false,
    };
  }

  // In 'auto' mode, prioritize: 1. Gemini (3.8) -> 2. Cartesia Sonic -> 3. Gemini 2.5 -> 4. Edge TTS
  // (Never auto-fallback to Google Free or Device TTS)
  let lastCartesiaErr: unknown = null;
  let lastGemini25Err: unknown = null;
  let lastEdgeErr: unknown = null;

  const speakerVoiceMap = new Map<string, string>();
  for (const part of parts) {
    const tag = String(part.speakerTag || 'Narrator').trim();
    const voice = String(part.voiceName || 'Puck').trim();
    if (!speakerVoiceMap.has(tag)) {
      speakerVoiceMap.set(tag, voice);
    }
  }

  const uniqueSpeakers = Array.from(speakerVoiceMap.entries()).map(
    ([speakerTag, voiceName]) => ({ speakerTag, voiceName })
  );

  if (uniqueSpeakers.length === 0 || uniqueSpeakers.length > 2) {
    throw Object.assign(
      new Error('Each scene block supports 1 or 2 speakers.'),
      { status: 400 }
    );
  }

  const isBengaliText =
    targetLangCode.startsWith('bn') ||
    (targetLangCode === 'auto' &&
      /[\u0980-\u09FF]/.test(parts.map((p) => p.text).join(' ')));

  const langBase =
    typeof params.targetLanguageLabel === 'string' &&
    params.targetLanguageLabel.trim()
      ? `Speak naturally in ${params.targetLanguageLabel.trim()}. `
      : isBengaliText
        ? 'Speak naturally in clear Bangladeshi Bengali (বাংলা). '
        : '';

  const bnPronunciationCue =
    params.bengaliPronunciationBoost !== false && isBengaliText
      ? 'Use authentic Bengali pronunciation, proper consonant aspiration, and natural dramatic pauses at dari (।). '
      : '';

  const langPrefix = `${langBase}${bnPronunciationCue}`;

  const allowedModels: GeminiTtsModelId[] = [
    'gemini-3.8-flash-tts',
    'gemini-3.8-flash-lite-tts',
    GEMINI_25_FLASH_MODEL,
    GEMINI_25_PRO_MODEL,
  ];

  // Explicit Gemini 2.5 Flash or Pro mode: NEVER silently substitute another model!
  const isExplicitGemini25 =
    preferredProvider === 'gemini_25_flash' ||
    preferredProvider === 'gemini_25_pro';
  const explicitGemini25Model: GeminiTtsModelId | null =
    preferredProvider === 'gemini_25_flash'
      ? GEMINI_25_FLASH_MODEL
      : preferredProvider === 'gemini_25_pro'
        ? GEMINI_25_PRO_MODEL
        : null;

  const defaultPrimary: GeminiTtsModelId =
    uniqueSpeakers.length === 2 || params.useLiteForSingle === false
      ? 'gemini-3.8-flash-tts'
      : 'gemini-3.8-flash-lite-tts';

  const primaryGeminiModel: GeminiTtsModelId = explicitGemini25Model
    ? explicitGemini25Model
    : params.primaryModel && allowedModels.includes(params.primaryModel)
      ? params.primaryModel
      : defaultPrimary;

  const secondaryGeminiModel: GeminiTtsModelId =
    params.secondaryModel &&
    allowedModels.includes(params.secondaryModel) &&
    params.secondaryModel !== primaryGeminiModel
      ? params.secondaryModel
      : primaryGeminiModel === 'gemini-3.8-flash-lite-tts'
        ? 'gemini-3.8-flash-tts'
        : 'gemini-3.8-flash-lite-tts';

  let lastGeminiErr: unknown = null;

  if (getServerGeminiKey()) {
    const { ttsAi } = getGeminiClients();

    const candidateModels: GeminiTtsModelId[] = isExplicitGemini25
      ? [primaryGeminiModel]
      : [primaryGeminiModel, secondaryGeminiModel];

    for (const model of candidateModels) {
      const cooldownUntil = geminiModelCooldownUntil.get(model) ?? 0;
      if (preferredProvider === 'auto' && Date.now() < cooldownUntil) {
        continue;
      }
      try {
        const audioBase64 = await retryWithBackoff(
          () =>
            synthesizeWithGeminiModel({
              ttsAi,
              model,
              parts,
              uniqueSpeakers,
              langPrefix,
              targetLanguageCode: targetLangCode,
            }),
          (err) => {
            if (model !== 'gemini-3.8-flash-lite-tts') return false;
            const p = parseGeminiError(err, getServerGeminiKey());
            return p.status === 503 || p.errorCode === 'invalid_audio_response';
          },
          2,
          650
        );
        geminiModelCooldownUntil.delete(model);
        writeServerAudioCache('gemini', contentHash, {
          audioBase64,
          modelUsed: model,
          mimeType: 'audio/wav',
          providerUsed: model,
          createdAt: new Date().toISOString(),
        });
        return {
          audioBase64,
          modelUsed: model,
          mimeType: 'audio/wav',
          providerUsed: model,
          fromServerCache: false,
        };
      } catch (err) {
        lastGeminiErr = err;
        const parsed = parseGeminiError(err, getServerGeminiKey());
        if (parsed.status === 429) {
          const cooldownMs =
            parsed.quotaType === 'RPD'
              ? 15 * 60_000
              : Math.min(
                  90_000,
                  Math.max(30_000, (parsed.retryAfterSeconds ?? 45) * 1000)
                );
          geminiModelCooldownUntil.set(model, Date.now() + cooldownMs);
          if (preferredProvider === 'auto' || isExplicitGemini25) {
            break;
          }
        }
        // Cool down models briefly on transient timeouts/5xx so fallback stays fast without starving expressive Gemini
        if (parsed.errorCode === 'network_error' || parsed.status >= 500) {
          geminiModelCooldownUntil.set(model, Date.now() + 30_000);
        }
        // Do not blindly retry another Gemini model on permanent API key / permission / billing errors
        if (parsed.errorCode === 'insufficient_credits') {
          geminiModelCooldownUntil.set(model, Date.now() + 15 * 60_000);
          break;
        }
        if (
          parsed.errorCode === 'invalid_api_key' ||
          parsed.errorCode === 'permission_error'
        ) {
          break;
        }
      }
    }
  }

  if (preferredProvider === 'gemini' || isExplicitGemini25) {
    if (!lastGeminiErr) {
      throw Object.assign(new Error('Server GEMINI_API_KEY is not configured.'), {
        status: 400,
        errorCode: 'invalid_api_key',
      });
    }
    throw lastGeminiErr;
  }

  // 2. In 'auto' mode, fall back to Cartesia Sonic TTS
  if (
    preferredProvider === 'auto' &&
    getServerCartesiaKey() &&
    Date.now() >= cartesiaAutoCooldownUntil
  ) {
    try {
      const cartesiaRes = await synthesizeWithCartesiaTts(parts, targetLangCode);
      cartesiaAutoCooldownUntil = 0;
      writeServerAudioCache('cartesia', contentHash, {
        audioBase64: cartesiaRes.audioBase64,
        modelUsed: cartesiaRes.modelUsed,
        mimeType: cartesiaRes.mimeType,
        providerUsed: 'cartesia-sonic',
        createdAt: new Date().toISOString(),
      });
      return {
        ...cartesiaRes,
        providerUsed: 'cartesia-sonic',
        fromServerCache: false,
      };
    } catch (err) {
      lastCartesiaErr = err;
      const errStatus = (err as { status?: number } | null)?.status;
      if (errStatus === 401 || errStatus === 402 || errStatus === 403) {
        cartesiaAutoCooldownUntil = Date.now() + 5 * 60 * 1000;
      }
    }
  }

  // 3. In 'auto' mode, fall back to Gemini 2.5 (Flash -> Pro) if key is valid
  const parsedPrimaryGemini = lastGeminiErr
    ? parseGeminiError(lastGeminiErr, getServerGeminiKey())
    : null;
  const geminiKeyUsableFor25 =
    Boolean(getServerGeminiKey()) &&
    parsedPrimaryGemini?.errorCode !== 'invalid_api_key' &&
    parsedPrimaryGemini?.errorCode !== 'permission_error';

  if (preferredProvider === 'auto' && geminiKeyUsableFor25) {
    const { ttsAi } = getGeminiClients();
    const fallback25Models: Array<{ model: GeminiTtsModelId; tag: 'g25f' | 'g25p' }> = [
      { model: GEMINI_25_FLASH_MODEL, tag: 'g25f' },
      { model: GEMINI_25_PRO_MODEL, tag: 'g25p' },
    ];
    for (const candidate of fallback25Models) {
      const cooldownUntil = geminiModelCooldownUntil.get(candidate.model) ?? 0;
      if (Date.now() < cooldownUntil) continue;
      try {
        const audioBase64 = await synthesizeWithGeminiModel({
          ttsAi,
          model: candidate.model,
          parts,
          uniqueSpeakers,
          langPrefix,
          targetLanguageCode: targetLangCode,
        });
        geminiModelCooldownUntil.delete(candidate.model);
        const hash25 = buildSceneContentHash(parts, targetLangCode, candidate.tag);
        writeServerAudioCache('gemini', hash25, {
          audioBase64,
          modelUsed: candidate.model,
          mimeType: 'audio/wav',
          providerUsed: candidate.model,
          createdAt: new Date().toISOString(),
        });
        return {
          audioBase64,
          modelUsed: candidate.model,
          mimeType: 'audio/wav',
          providerUsed: candidate.model,
          fromServerCache: false,
        };
      } catch (err) {
        lastGemini25Err = err;
        const parsed = parseGeminiError(err, getServerGeminiKey());
        if (parsed.status === 429) {
          const cooldownMs =
            parsed.quotaType === 'RPD'
              ? 15 * 60_000
              : Math.min(90_000, Math.max(30_000, (parsed.retryAfterSeconds ?? 45) * 1000));
          geminiModelCooldownUntil.set(candidate.model, Date.now() + cooldownMs);
        } else if (parsed.errorCode === 'network_error' || parsed.status >= 500) {
          geminiModelCooldownUntil.set(candidate.model, Date.now() + 2 * 60_000);
        } else if (
          parsed.errorCode === 'insufficient_credits' ||
          parsed.errorCode === 'invalid_api_key' ||
          parsed.errorCode === 'permission_error'
        ) {
          break;
        }
      }
    }
  }

  // 4. In 'auto' mode, final fallback to Edge TTS (reuse cached Edge first if present)
  if (preferredProvider === 'auto') {
    if (cachedEdgeFallback) {
      return {
        audioBase64: cachedEdgeFallback.audioBase64,
        modelUsed: cachedEdgeFallback.modelUsed,
        mimeType: cachedEdgeFallback.mimeType,
        providerUsed: cachedEdgeFallback.providerUsed,
        fromServerCache: true,
      };
    }
    try {
      const edgeRes = await synthesizeWithEdgeTts(parts, targetLangCode);
      writeServerAudioCache('edge', contentHash, {
        audioBase64: edgeRes.audioBase64,
        modelUsed: edgeRes.modelUsed,
        mimeType: edgeRes.mimeType,
        providerUsed: EDGE_TTS_MODEL_ID,
        createdAt: new Date().toISOString(),
      });
      return {
        ...edgeRes,
        providerUsed: EDGE_TTS_MODEL_ID,
        fromServerCache: false,
      };
    } catch (err) {
      lastEdgeErr = err;
    }
  }

  const parsedGemini = lastGeminiErr
    ? parseGeminiError(lastGeminiErr, getServerGeminiKey())
    : null;
  const parsedCartesia = lastCartesiaErr
    ? parseProviderError(lastCartesiaErr, 'Cartesia TTS', getServerCartesiaKey())
    : null;
  const parsedGemini25 = lastGemini25Err
    ? parseGeminiError(lastGemini25Err, getServerGeminiKey())
    : null;

  const reasons: string[] = [];
  if (parsedGemini) reasons.push(parsedGemini.messageBn);
  if (parsedCartesia) reasons.push(parsedCartesia.messageBn);
  if (parsedGemini25 && !parsedGemini) reasons.push(parsedGemini25.messageBn);
  if (lastEdgeErr instanceof Error) reasons.push(`Edge TTS: ${lastEdgeErr.message}`);
  const finalStatus = parsedGemini?.status ?? parsedCartesia?.status ?? parsedGemini25?.status ?? 502;
  const finalCode =
    parsedGemini?.errorCode ?? parsedCartesia?.errorCode ?? parsedGemini25?.errorCode ?? 'server_error';

  throw Object.assign(
    new Error(
      reasons.length > 0
        ? reasons.join(' ')
        : 'Gemini, Cartesia, Gemini 2.5 ও Edge কোনো ইঞ্জিন থেকেই অডিও তৈরি করা যায়নি। আবার চেষ্টা করুন।'
    ),
    {
      status: finalStatus,
      errorCode: finalCode,
      quotaType: parsedGemini?.quotaType ?? parsedGemini25?.quotaType,
      retryAfterSeconds: parsedGemini?.retryAfterSeconds ?? parsedGemini25?.retryAfterSeconds,
    }
  );
}

async function createApp() {
  const app = express();
  // Allow mobile/Capacitor WebView origins (https://localhost, capacitor://localhost, etc.)
  app.use((req: Request, res: Response, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, timestamp: Date.now() });
  });

  app.get('/api/tts-voices', async (_req: Request, res: Response) => {
    const cartesiaKey = getServerCartesiaKey();
    let cartesiaVoices: CartesiaVoiceEntry[] = [];
    if (cartesiaKey) {
      try {
        cartesiaVoices = await fetchCartesiaVoices(cartesiaKey);
      } catch {
        cartesiaVoices = [];
      }
    }
    res.json({
      gemini: GEMINI_25_VERIFIED_VOICES.map((id) => ({
        id,
        name: id,
        gender: getGeminiVoiceGender(id) ?? 'male',
      })),
      edge: [
        {
          id: EDGE_TTS_MALE_VOICE,
          name: 'Pradeep',
          language: 'bn-BD',
          gender: 'male',
        },
        {
          id: EDGE_TTS_FEMALE_VOICE,
          name: 'Nabanita',
          language: 'bn-BD',
          gender: 'female',
        },
      ],
      cartesia: cartesiaVoices.map((v) => ({
        id: v.id,
        name: v.name ?? v.id,
        language: v.language ?? '',
        gender: v.gender ?? '',
      })),
      cartesiaConfigured: Boolean(cartesiaKey),
    });
  });

  app.get('/api/tts-status', (_req: Request, res: Response) => {
    const geminiAvailable = Boolean(getServerGeminiKey());
    const cartesiaAvailable = Boolean(getServerCartesiaKey());
    const cartesiaModel = process.env.CARTESIA_MODEL_ID?.trim() || CARTESIA_DEFAULT_MODEL;

    res.json({
      serverGeminiAvailable: geminiAvailable,
      serverEdgeAvailable: true,
      serverCartesiaAvailable: cartesiaAvailable,
      multiLanguageSupported: true,
      providers: [
        {
          id: 'gemini_25_flash',
          name: 'Gemini 2.5 Flash TTS (Experimental)',
          requestedModel: 'gemini-2.5-flash-tts',
          model: GEMINI_25_FLASH_MODEL,
          language: 'bn-BD',
          bengaliStatus: 'supported',
          onlineGeneration: geminiAvailable ? 'available' : 'unconfigured',
          offlineStorage: true,
          offlinePlayback: true,
          voicePreview: geminiAvailable,
          experimental: true,
          voicesCount: GEMINI_25_VERIFIED_VOICES.length,
          note: 'Official live API ID is gemini-2.5-flash-preview-tts (bare gemini-2.5-flash-tts returns 404). Offline library supported.',
        },
        {
          id: 'gemini_25_pro',
          name: 'Gemini 2.5 Pro TTS (Experimental)',
          requestedModel: 'gemini-2.5-pro-tts',
          model: GEMINI_25_PRO_MODEL,
          language: 'bn-BD',
          bengaliStatus: 'supported',
          onlineGeneration: geminiAvailable ? 'quota_limited' : 'unconfigured',
          offlineStorage: true,
          offlinePlayback: true,
          voicePreview: geminiAvailable,
          experimental: true,
          voicesCount: GEMINI_25_VERIFIED_VOICES.length,
          note: 'Official live API ID is gemini-2.5-pro-preview-tts (bare gemini-2.5-pro-tts returns 404). Requires paid/available quota tier.',
        },
        {
          id: 'gemini',
          name: 'Gemini TTS (Existing 3.8)',
          requestedModel: 'gemini-3.8-flash-tts',
          model: 'gemini-3.8-flash-tts / gemini-3.8-flash-lite-tts',
          language: 'bn-BD',
          bengaliStatus: 'supported',
          onlineGeneration: geminiAvailable ? 'available' : 'unconfigured',
          offlineStorage: true,
          offlinePlayback: true,
          voicePreview: geminiAvailable,
          experimental: false,
          voicesCount: 12,
        },
        {
          id: 'cartesia',
          name: 'Cartesia Sonic TTS',
          requestedModel: cartesiaModel,
          model: cartesiaModel,
          language: 'bn-BD',
          bengaliStatus: 'supported',
          onlineGeneration: cartesiaAvailable ? 'available' : 'unconfigured',
          offlineStorage: true,
          offlinePlayback: true,
          voicePreview: cartesiaAvailable,
          experimental: false,
          voicesCount: 4,
        },
        {
          id: 'edge',
          name: 'Microsoft Edge TTS (বাংলা)',
          requestedModel: EDGE_TTS_MODEL_ID,
          model: `${EDGE_TTS_FEMALE_VOICE} / ${EDGE_TTS_MALE_VOICE}`,
          language: 'bn-BD',
          bengaliStatus: 'supported',
          onlineGeneration: 'available',
          offlineStorage: true,
          offlinePlayback: true,
          voicePreview: true,
          experimental: false,
          voicesCount: 2,
          note: 'No API key required. Output: audio-24khz-48kbitrate-mono-mp3.',
        },
      ],
      freeApis: {
        tts: [
          ...(geminiAvailable
            ? [
                {
                  id: GEMINI_25_FLASH_MODEL,
                  name: 'Gemini 2.5 Flash TTS (Preview)',
                  tier: 'offline-supported',
                },
                {
                  id: GEMINI_25_PRO_MODEL,
                  name: 'Gemini 2.5 Pro TTS (Preview)',
                  tier: 'offline-supported',
                },
                {
                  id: 'gemini-3.8-flash-tts',
                  name: 'Gemini 3.8 Flash TTS (Multi-Speaker)',
                  tier: 'offline-supported',
                },
                {
                  id: 'gemini-3.8-flash-lite-tts',
                  name: 'Gemini 3.8 Flash Lite TTS',
                  tier: 'offline-supported',
                },
              ]
            : []),
          ...(cartesiaAvailable
            ? [
                {
                  id: 'cartesia-sonic',
                  name: `Cartesia Sonic TTS (${cartesiaModel})`,
                  tier: 'offline-supported',
                },
              ]
            : []),
          {
            id: EDGE_TTS_MODEL_ID,
            name: 'Microsoft Edge TTS (Nabanita / Pradeep)',
            tier: 'offline-supported',
          },
          {
            id: 'google-free-tts',
            name: 'Google Multi-Language Free TTS (MP3)',
            tier: 'online-only',
          },
          {
            id: 'device-tts',
            name: 'Device / Browser Native TTS',
            tier: 'device-native',
          },
        ],
        translation: [
          ...(geminiAvailable
            ? [
                { id: 'gemini-4-hydrogen', name: 'Gemini 4 Hydrogen', tier: 'free' },
                { id: 'gemini-3.5-flash-lite', name: 'Gemini 3.5 Flash Lite', tier: 'free' },
              ]
            : []),
          { id: 'ftapi-translate', name: 'Free Translate API (FTAPI)', tier: 'free-no-key' },
          { id: 'mymemory-translate', name: 'MyMemory Free Translation', tier: 'free-no-key' },
        ],
      },
      models: {
        multiSpeaker: 'gemini-3.8-flash-tts',
        singleSpeaker: 'gemini-3.8-flash-lite-tts',
        gemini25Flash: GEMINI_25_FLASH_MODEL,
        gemini25Pro: GEMINI_25_PRO_MODEL,
        translator: 'gemini-4-hydrogen',
        translatorFallback: 'gemini-3.5-flash-lite',
        freeTtsFallback: 'google-free-tts',
      },
    });
  });

  app.post('/api/translate-scene', async (req: Request, res: Response) => {
    let secretForRedaction = '';
    try {
      const body = req.body as {
        parts?: TtsPartInput[];
        targetLanguageCode?: string;
        targetLanguageName?: string;
      };

      const parts = Array.isArray(body?.parts) ? body.parts : [];
      const targetLanguageCode =
        typeof body?.targetLanguageCode === 'string'
          ? body.targetLanguageCode.trim()
          : '';
      const targetLanguageName =
        typeof body?.targetLanguageName === 'string'
          ? body.targetLanguageName.trim()
          : targetLanguageCode;

      if (parts.length === 0 || !targetLanguageCode) {
        res.status(400).json({ error: 'Missing parts or targetLanguageCode.' });
        return;
      }

      const dstIso = mapToIsoLang(targetLanguageCode);
      const srcIso = detectSourceIso(parts.map((p) => p.text).join(' '));
      if (srcIso === dstIso) {
        res.json({
          translatedTexts: parts.map((p) => p.text),
          targetLanguageCode,
          providerUsed: 'native-unchanged',
        });
        return;
      }

      const trHash = buildTranslationHash(parts, dstIso);
      const cachedTr = readServerTranslationCache(trHash);
      if (cachedTr && cachedTr.length === parts.length) {
        res.json({
          translatedTexts: cachedTr,
          targetLanguageCode,
          providerUsed: 'server-cache',
          fromServerCache: true,
        });
        return;
      }

      // 1 & 2: Try Gemini 4 Hydrogen, then Gemini 3.5 Flash Lite
      if (getServerGeminiKey()) {
        const { ai, apiKey } = getGeminiClients();
        secretForRedaction = apiKey;

        for (const model of [
          'gemini-4-hydrogen',
          'gemini-3.5-flash-lite',
        ] as const) {
          try {
            const translatedTexts = await translateWithGeminiModel(
              ai,
              model,
              parts,
              targetLanguageCode,
              targetLanguageName
            );
            writeServerTranslationCache(trHash, translatedTexts);
            res.json({
              translatedTexts,
              targetLanguageCode,
              providerUsed: model,
            });
            return;
          } catch {
            // Try next free translation API
          }
        }
      }

      // 3: Try FTAPI Free Translation (no key, 20+ languages)
      try {
        const ftResults: string[] = [];
        let ftOk = true;
        for (const part of parts) {
          const out = await translateLineWithFtapi(part.text, srcIso, dstIso);
          if (!out) {
            ftOk = false;
            break;
          }
          ftResults.push(out);
        }
        if (ftOk && ftResults.length === parts.length) {
          res.json({
            translatedTexts: ftResults,
            targetLanguageCode,
            providerUsed: 'ftapi-translate',
          });
          return;
        }
      } catch {
        // Continue to MyMemory
      }

      // 4: Try MyMemory Free Translation API (no key)
      try {
        const mmResults: string[] = [];
        let mmOk = true;
        for (const part of parts) {
          const out = await translateLineWithMyMemory(part.text, srcIso, dstIso);
          if (!out) {
            mmOk = false;
            break;
          }
          mmResults.push(out);
        }
        if (mmOk && mmResults.length === parts.length) {
          res.json({
            translatedTexts: mmResults,
            targetLanguageCode,
            providerUsed: 'mymemory-translate',
          });
          return;
        }
      } catch {
        // All translators failed
      }

      res.status(503).json({
        error: 'Translation providers are temporarily busy. Please try again.',
      });
    } catch (err) {
      const parsedErr = parseGeminiError(err, secretForRedaction);
      res.status(parsedErr.status).json({
        error: parsedErr.message,
        quotaType: parsedErr.quotaType,
        retryAfterSeconds: parsedErr.retryAfterSeconds,
      });
    }
  });

  app.post('/api/tts-scene', async (req: Request, res: Response) => {
    const secretForRedaction = getServerGeminiKey();
    try {
      const body = req.body as SynthesizeCoreParams;
      const result = await synthesizeSceneCore(body);
      res.json(result);
    } catch (err) {
      const preferredProvider =
        (req.body as SynthesizeCoreParams | undefined)?.preferredTtsProvider ?? 'auto';
      const label =
        preferredProvider === 'cartesia'
          ? 'Cartesia TTS'
          : preferredProvider === 'edge'
            ? 'Edge TTS'
            : preferredProvider === 'google_free'
              ? 'Google Free TTS'
              : preferredProvider === 'gemini_25_flash'
                ? 'Gemini 2.5 Flash TTS'
                : preferredProvider === 'gemini_25_pro'
                  ? 'Gemini 2.5 Pro TTS'
                  : 'Gemini TTS';
      const activeSecret =
        preferredProvider === 'cartesia'
          ? getServerCartesiaKey()
          : preferredProvider === 'edge'
            ? undefined
            : secretForRedaction;
      const parsedErr = parseProviderError(err, label, activeSecret);
      const hasBengaliMessage =
        err instanceof Error && /[\u0980-\u09FF]/.test(err.message);
      const customStatus =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : undefined;
      const customCode =
        typeof (err as { errorCode?: TtsErrorCode })?.errorCode === 'string'
          ? (err as { errorCode: TtsErrorCode }).errorCode
          : undefined;
      if (hasBengaliMessage && customStatus) {
        res.status(customStatus).json({
          error: (err as Error).message,
          errorCode: customCode ?? parsedErr.errorCode,
          quotaType: (err as { quotaType?: 'RPM' | 'RPD' }).quotaType ?? parsedErr.quotaType,
          retryAfterSeconds:
            (err as { retryAfterSeconds?: number }).retryAfterSeconds ??
            parsedErr.retryAfterSeconds,
        });
        return;
      }
      res.status(parsedErr.status).json({
        error: parsedErr.messageBn,
        detail: parsedErr.message,
        errorCode: parsedErr.errorCode,
        quotaType: parsedErr.quotaType,
        retryAfterSeconds: parsedErr.retryAfterSeconds,
      });
    }
  });

  // Short non-persisted voice preview endpoint for Studio character auditions
  app.post('/api/tts-preview', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        text?: string;
        voiceName?: string;
        gender?: 'male' | 'female';
        style?: string;
        preferredTtsProvider?: PreferredTtsProvider;
        modelId?: string;
        targetLanguageCode?: string;
        deliveryMode?: string;
        timestampType?: string;
        audioFormat?: 'wav' | 'mp3';
        engineVoices?: TtsPartInput['engineVoices'];
      };
      const preferred: PreferredTtsProvider = body?.preferredTtsProvider ?? 'auto';
      const cleanText = sanitizeTextForTts(String(body?.text || '').slice(0, 220));
      if (!cleanText) {
        res.status(400).json({ error: 'প্রিভিউ করার জন্য সংক্ষিপ্ত টেক্সট দিন।' });
        return;
      }
      const voiceName = String(body?.voiceName || 'Puck').trim();
      const gender = body?.gender === 'female' ? 'female' : 'male';
      const style = String(body?.style || 'Natural expressive voice').slice(0, 200);
      const targetLang = String(body?.targetLanguageCode || 'bn-BD').trim();
      const previewParts: TtsPartInput[] = [
        {
          speakerTag: 'Preview',
          voiceName,
          gender,
          style,
          text: cleanText,
          ...(body?.engineVoices ? { engineVoices: body.engineVoices } : {}),
        },
      ];

      if (preferred === 'edge') {
        const edgeRes = await synthesizeWithEdgeTts(previewParts, targetLang);
        res.json({
          ...edgeRes,
          providerUsed: EDGE_TTS_MODEL_ID,
          ephemeral: true,
        });
        return;
      }

      const parts: TtsPartInput[] = previewParts;

      if (preferred === 'google_free') {
        const freeRes = await synthesizeWithGoogleFreeTts(parts, targetLang);
        res.json({ ...freeRes, providerUsed: 'google-free-tts', ephemeral: true });
        return;
      }

      if (preferred === 'gemini_25_flash' || preferred === 'gemini_25_pro') {
        if (!getServerGeminiKey()) {
          res.status(400).json({
            error: 'সার্ভারে GEMINI_API_KEY সেট করা নেই।',
            errorCode: 'invalid_api_key',
          });
          return;
        }
        const previewModel: GeminiTtsModelId =
          preferred === 'gemini_25_flash' ? GEMINI_25_FLASH_MODEL : GEMINI_25_PRO_MODEL;
        const { ttsAi } = getGeminiClients();
        const audioBase64 = await synthesizeWithGeminiModel({
          ttsAi,
          model: previewModel,
          parts,
          uniqueSpeakers: [{ speakerTag: 'Preview', voiceName }],
          langPrefix: targetLang.startsWith('bn')
            ? 'Speak naturally in clear Bangladeshi Bengali (বাংলা). '
            : '',
          targetLanguageCode: targetLang,
        });
        res.json({
          audioBase64,
          modelUsed: previewModel,
          mimeType: 'audio/wav',
          providerUsed: previewModel,
          ephemeral: true,
        });
        return;
      }

      if (preferred === 'cartesia') {
        const cartesiaRes = await synthesizeWithCartesiaTts(parts, targetLang);
        res.json({ ...cartesiaRes, providerUsed: 'cartesia-sonic', ephemeral: true });
        return;
      }

      // 'auto' or 'gemini' preview: Gemini -> Cartesia -> Gemini 2.5 -> Edge TTS
      if (getServerGeminiKey()) {
        try {
          const { ttsAi } = getGeminiClients();
          const audioBase64 = await synthesizeWithGeminiModel({
            ttsAi,
            model: 'gemini-3.8-flash-lite-tts',
            parts,
            uniqueSpeakers: [{ speakerTag: 'Preview', voiceName }],
            langPrefix: targetLang.startsWith('bn')
              ? 'Speak naturally in clear Bangladeshi Bengali (বাংলা). '
              : '',
            targetLanguageCode: targetLang,
          });
          res.json({
            audioBase64,
            modelUsed: 'gemini-3.8-flash-lite-tts',
            mimeType: 'audio/wav',
            providerUsed: 'gemini-3.8-flash-lite-tts',
            ephemeral: true,
          });
          return;
        } catch (err) {
          if (preferred === 'gemini') throw err;
        }
      }

      if (preferred === 'auto' && getServerCartesiaKey() && Date.now() >= cartesiaAutoCooldownUntil) {
        try {
          const cartesiaRes = await synthesizeWithCartesiaTts(parts, targetLang);
          res.json({ ...cartesiaRes, providerUsed: 'cartesia-sonic', ephemeral: true });
          return;
        } catch (err) {
          const errStatus = (err as { status?: number } | null)?.status;
          if (errStatus === 401 || errStatus === 402 || errStatus === 403) {
            cartesiaAutoCooldownUntil = Date.now() + 5 * 60 * 1000;
          }
        }
      }

      if (preferred === 'auto' && getServerGeminiKey()) {
        try {
          const { ttsAi } = getGeminiClients();
          const audioBase64 = await synthesizeWithGeminiModel({
            ttsAi,
            model: GEMINI_25_FLASH_MODEL,
            parts,
            uniqueSpeakers: [{ speakerTag: 'Preview', voiceName }],
            langPrefix: targetLang.startsWith('bn')
              ? 'Speak naturally in clear Bangladeshi Bengali (বাংলা). '
              : '',
            targetLanguageCode: targetLang,
          });
          res.json({
            audioBase64,
            modelUsed: GEMINI_25_FLASH_MODEL,
            mimeType: 'audio/wav',
            providerUsed: GEMINI_25_FLASH_MODEL,
            ephemeral: true,
          });
          return;
        } catch {
          // Fall through to Edge TTS preview
        }
      }

      if (preferred === 'auto') {
        try {
          const edgeRes = await synthesizeWithEdgeTts(previewParts, targetLang);
          res.json({
            ...edgeRes,
            providerUsed: EDGE_TTS_MODEL_ID,
            ephemeral: true,
          });
          return;
        } catch {
          // Fall through to 503
        }
      }

      res.status(503).json({
        error: 'ভয়েস প্রিভিউ তৈরি করা যায়নি। আবার চেষ্টা করুন।',
        errorCode: 'server_error',
      });
    } catch (err) {
      const preferred: PreferredTtsProvider =
        (req.body as { preferredTtsProvider?: PreferredTtsProvider } | undefined)
          ?.preferredTtsProvider ?? 'auto';
      const activeSecret =
        preferred === 'edge'
          ? undefined
          : preferred === 'cartesia'
            ? getServerCartesiaKey()
            : getServerGeminiKey();
      const hasBengaliMsg =
        err instanceof Error && /[\u0980-\u09FF]/.test(err.message);
      const customStatus =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : undefined;
      const customCode =
        typeof (err as { errorCode?: TtsErrorCode })?.errorCode === 'string'
          ? (err as { errorCode: TtsErrorCode }).errorCode
          : undefined;
      if (hasBengaliMsg && customStatus) {
        res.status(customStatus).json({
          error: redactSecret((err as Error).message, activeSecret),
          errorCode: customCode ?? 'server_error',
        });
        return;
      }
      const parsedErr = parseProviderError(err, 'TTS Preview', activeSecret);
      res.status(parsedErr.status).json({
        error: parsedErr.messageBn,
        errorCode: parsedErr.errorCode,
      });
    }
  });


  app.post('/api/audio-cache/purge-other', (_req: Request, res: Response) => {
    const result = purgeNonGeminiCartesiaServerCache();
    res.json(result);
  });

  app.post('/api/audio-cache/delete-scenes', (req: Request, res: Response) => {
    const body = req.body as {
      scenes?: Array<{ parts?: TtsPartInput[]; targetLanguageCode?: string }>;
    };
    const scenes = Array.isArray(body?.scenes) ? body.scenes : [];
    let deletedCount = 0;
    let freedBytes = 0;
    const seenHashes = new Set<string>();

    for (const scene of scenes) {
      const parts = Array.isArray(scene?.parts) ? scene.parts : [];
      if (parts.length === 0) continue;
      const requestedLang =
        typeof scene?.targetLanguageCode === 'string' && scene.targetLanguageCode.trim()
          ? scene.targetLanguageCode.trim()
          : 'auto';
      const candidateLangs = new Set<string>([requestedLang, 'auto']);
      if (requestedLang === 'auto') {
        candidateLangs.add(detectSourceIso(parts.map((p) => p.text || '').join(' ')));
      }
      for (const lang of candidateLangs) {
        const hash = buildSceneContentHash(parts, lang);
        if (seenHashes.has(hash)) continue;
        seenHashes.add(hash);
        const del = deleteServerAudioCache(hash);
        deletedCount += del.deletedCount;
        freedBytes += del.freedBytes;
      }
    }

    res.json({ deletedCount, freedBytes });
  });

  app.post('/api/audio-cache/clear', (_req: Request, res: Response) => {
    const result = clearAllServerAudioCache();
    res.json(result);
  });

  // Remove any leftover non-Gemini/Cartesia audio cache files on boot
  purgeNonGeminiCartesiaServerCache();

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const host = process.env.HOST?.trim() || '0.0.0.0';
  app.listen(PORT, host, () => {
    console.log(`Server listening on http://${host}:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
