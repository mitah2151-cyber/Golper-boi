import 'dotenv/config';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { spawnSync } from 'child_process';
import crypto from 'crypto';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
type GeminiTtsModelId =
  | 'gemini-3.8-flash-tts'
  | 'gemini-3.8-flash-lite-tts';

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

function buildSceneContentHash(
  parts: TtsPartInput[],
  targetLangCode: string
): string {
  const normalizedLang =
    !targetLangCode || targetLangCode === 'auto'
      ? detectSourceIso(parts.map((p) => p.text).join(' '))
      : mapToIsoLang(targetLangCode);
  const usesNewCleanTags = parts.some(
    (p) => !ORIGINAL_BUILTIN_SPEAKER_TAGS.has(String(p.speakerTag || '').trim())
  );
  const payload = {
    v: usesNewCleanTags ? 2 : 1,
    lang: normalizedLang,
    parts: parts.map((p) => ({
      s: String(p.speakerTag || 'Narrator').trim(),
      v: String(p.voiceName || 'Puck').trim(),
      g: resolvePartGender(p),
      t: sanitizeTextForTts(p.text || ''),
    })),
  };
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex')
    .slice(0, 32);
}

function readServerAudioCache(
  namespace: 'gemini' | 'cartesia' | 'free',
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

function writeServerAudioCache(
  namespace: 'gemini' | 'cartesia' | 'free',
  hash: string,
  entry: CachedAudioDiskEntry
): void {
  try {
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
  const namespaces: Array<'cartesia' | 'gemini' | 'free'> = [
    'cartesia',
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

function isGeminiOrCartesiaId(value?: string): boolean {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (!normalized) return false;
  return (
    normalized.startsWith('gemini') ||
    normalized.includes('cartesia') ||
    normalized.startsWith('sonic')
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
  speakerSeed: string
): string {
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
    const voiceId = pickCartesiaVoiceId(voices, gender, cartesiaLang, seed);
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
        if (arrBuf.byteLength === 0) {
          lastErr = Object.assign(new Error('Cartesia returned empty audio.'), {
            status: 502,
          });
          continue;
        }
        audioBuf = Buffer.from(arrBuf);
        usedModel = modelId;
        break;
      } catch (err) {
        if (err instanceof Error && (err as { name?: string }).name === 'AbortError') {
          lastErr = Object.assign(new Error('Cartesia TTS request timed out.'), {
            status: 504,
          });
        } else if (err instanceof Error) {
          lastErr = err;
        } else {
          lastErr = new Error(String(err));
        }
        if ((lastErr as { status?: number }).status === 401 || (lastErr as { status?: number }).status === 402 || (lastErr as { status?: number }).status === 429) {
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

interface ParsedApiError {
  status: number;
  message: string;
  quotaType?: 'RPM' | 'RPD';
  retryAfterSeconds?: number;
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

function parseGeminiError(err: unknown, secret?: string): ParsedApiError {
  const raw = err instanceof Error ? err.message : String(err);
  const safe = redactSecret(raw, secret);
  const readable = extractReadableMessage(safe);

  const isQuota =
    safe.includes('429') ||
    safe.includes('RESOURCE_EXHAUSTED') ||
    safe.toLowerCase().includes('quota');

  if (isQuota) {
    const isDaily =
      safe.includes('PerDay') ||
      safe.includes('per day') ||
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
      message: readable,
      quotaType: isDaily ? 'RPD' : 'RPM',
      retryAfterSeconds,
    };
  }

  if (safe.includes('503') || safe.includes('UNAVAILABLE')) {
    return { status: 503, message: readable };
  }
  if (safe.includes('API_KEY_INVALID') || safe.includes('400')) {
    return { status: 400, message: readable };
  }
  if (safe.includes('PERMISSION_DENIED') || safe.includes('403')) {
    return { status: 403, message: readable };
  }
  if (safe.includes('NOT_FOUND') || safe.includes('404')) {
    return { status: 404, message: readable };
  }
  return { status: 500, message: readable };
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

async function synthesizeWithGeminiModel(params: {
  ttsAi: GoogleGenAI;
  model: 'gemini-3.8-flash-tts' | 'gemini-3.8-flash-lite-tts';
  parts: TtsPartInput[];
  uniqueSpeakers: Array<{ speakerTag: string; voiceName: string }>;
  langPrefix: string;
}): Promise<string> {
  const { ttsAi, model, parts, uniqueSpeakers, langPrefix } = params;
  const canMulti =
    model === 'gemini-3.8-flash-tts' && uniqueSpeakers.length === 2;

  const formatStyle = (p: TtsPartInput) => {
    const g = resolvePartGender(p);
    const genderCue =
      g === 'female' ? 'Female character voice. ' : 'Male character voice. ';
    return `${langPrefix}${genderCue}Read ONLY the exact spoken dialogue text naturally. Never read any speaker name, tag, label, or stage direction aloud. ${p.style}`;
  };

  const sanitizedParts = parts
    .map((p) => ({
      ...p,
      text: sanitizeTextForTts(p.text),
    }))
    .filter((p) => Boolean(p.text));

  if (sanitizedParts.length === 0) {
    throw new Error('No spoken text remaining after stripping instructions.');
  }

  if (canMulti) {
    const response = await ttsAi.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: sanitizedParts.map((p) => ({
            text: p.text,
            speechMetadata: {
              speaker: p.speakerTag,
              style: formatStyle(p),
            },
          })),
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: uniqueSpeakers.map((sp) => ({
              speaker: sp.speakerTag,
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: sp.voiceName },
              },
            })),
          },
        },
      },
    });

    const audioBase64 =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!audioBase64) {
      throw new Error(`No audio data returned from ${model}`);
    }
    return audioBase64;
  }

  // Single-speaker TTS (or lite model fallback): group consecutive turns by same voiceName so Male & Female never collapse
  const groups: TtsPartInput[] = [];
  for (const p of sanitizedParts) {
    const prev = groups[groups.length - 1];
    if (prev && prev.voiceName === p.voiceName) {
      prev.text = `${prev.text} ${p.text}`;
    } else {
      groups.push({ ...p });
    }
  }

  const wavChunks: string[] = [];
  for (const grp of groups) {
    const response = await ttsAi.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: grp.text,
              speechMetadata: {
                style: formatStyle(grp),
              },
            },
          ],
        },
      ],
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
    const chunkBase64 =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!chunkBase64) {
      throw new Error(`No audio data returned from ${model}`);
    }
    wavChunks.push(chunkBase64);
  }

  return mergeWavBase64Server(wavChunks);
}

const geminiModelCooldownUntil = new Map<string, number>();

interface SynthesizeCoreParams {
  parts: TtsPartInput[];
  useLiteForSingle?: boolean;
  targetLanguageCode?: string;
  targetLanguageLabel?: string;
  preferredTtsProvider?: 'auto' | 'gemini' | 'cartesia' | 'google_free';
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

async function synthesizeSceneCore(
  params: SynthesizeCoreParams
): Promise<SynthesizeCoreResult> {
  const { parts } = params;
  if (!Array.isArray(parts) || parts.length === 0) {
    throw Object.assign(new Error('Scene parts cannot be empty.'), { status: 400 });
  }

  const preferredProvider = params.preferredTtsProvider ?? 'auto';
  const targetLangCode = params.targetLanguageCode?.trim() || 'auto';
  const contentHash = buildSceneContentHash(parts, targetLangCode);
  const forceRegenerate = Boolean(params.forceRegenerate);

  if (forceRegenerate) {
    deleteServerAudioCache(contentHash);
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
  if (!forceRegenerate && preferredProvider !== 'google_free') {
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
    }
    const cachedGemini = readServerAudioCache('gemini', contentHash);
    if (cachedGemini) {
      return {
        audioBase64: cachedGemini.audioBase64,
        modelUsed: cachedGemini.modelUsed,
        mimeType: cachedGemini.mimeType,
        providerUsed: cachedGemini.providerUsed,
        fromServerCache: true,
      };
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

  // 1. In 'auto' (Gemini + Cartesia) mode, try Cartesia Sonic TTS FIRST if CARTESIA_API_KEY is configured
  let lastCartesiaErr: unknown = null;
  if (preferredProvider === 'auto' && getServerCartesiaKey()) {
    try {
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
    } catch (err) {
      lastCartesiaErr = err;
      // Fall through strictly to Gemini TTS (never Google Free TTS)
    }
  }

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
    params.bengaliPronunciationBoost && isBengaliText
      ? 'Use authentic Bengali pronunciation, proper consonant aspiration, and natural dramatic pauses at dari (।). '
      : '';

  const langPrefix = `${langBase}${bnPronunciationCue}`;

  const allowedModels: GeminiTtsModelId[] = [
    'gemini-3.8-flash-tts',
    'gemini-3.8-flash-lite-tts',
  ];

  const defaultPrimary: GeminiTtsModelId =
    uniqueSpeakers.length === 2
      ? 'gemini-3.8-flash-tts'
      : params.useLiteForSingle
        ? 'gemini-3.8-flash-lite-tts'
        : 'gemini-3.8-flash-tts';

  const primaryGeminiModel: GeminiTtsModelId =
    params.primaryModel && allowedModels.includes(params.primaryModel)
      ? uniqueSpeakers.length === 2
        ? 'gemini-3.8-flash-tts'
        : params.primaryModel
      : defaultPrimary;

  const secondaryGeminiModel: GeminiTtsModelId =
    params.secondaryModel &&
    allowedModels.includes(params.secondaryModel) &&
    params.secondaryModel !== primaryGeminiModel
      ? params.secondaryModel
      : primaryGeminiModel === 'gemini-3.8-flash-tts'
        ? 'gemini-3.8-flash-lite-tts'
        : 'gemini-3.8-flash-tts';

  let lastGeminiErr: unknown = null;

  if (getServerGeminiKey()) {
    const { ttsAi } = getGeminiClients();

    const candidateModels: GeminiTtsModelId[] =
      preferredProvider === 'auto' && parts.length > 4
        ? [primaryGeminiModel]
        : [primaryGeminiModel, secondaryGeminiModel];

    for (const model of candidateModels) {
      const cooldownUntil = geminiModelCooldownUntil.get(model) ?? 0;
      if (preferredProvider === 'auto' && Date.now() < cooldownUntil) {
        continue;
      }
      try {
        const audioBase64 = await synthesizeWithGeminiModel({
          ttsAi,
          model,
          parts,
          uniqueSpeakers,
          langPrefix,
        });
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
          if (preferredProvider === 'auto') {
            break;
          }
        }
      }
    }
  }

  if (preferredProvider === 'gemini') {
    throw lastGeminiErr ?? new Error('Server GEMINI_API_KEY is not configured.');
  }

  // Strictly NO fallback to Google Free TTS in 'auto' (Gemini + Cartesia) mode!
  const hasCartesia = Boolean(getServerCartesiaKey());
  const hasGemini = Boolean(getServerGeminiKey());
  if (!hasCartesia && !hasGemini) {
    throw Object.assign(
      new Error(
        'Cartesia বা Gemini কোনো API Key সার্ভারে সেট করা নেই। অনুগ্রহ করে সেটিংস থেকে ম্যানুয়াল ইঞ্জিন বেছে নিন অথবা সার্ভারে কী যুক্ত করুন।'
      ),
      { status: 503 }
    );
  }
  if (lastGeminiErr) {
    const parsedGemini = parseGeminiError(lastGeminiErr, getServerGeminiKey());
    if (parsedGemini.status === 429) {
      throw Object.assign(
        new Error(
          hasCartesia
            ? 'Cartesia ও Gemini দুটো ইঞ্জিনই ব্যর্থ হয়েছে (Gemini কোটা সীমা পূর্ণ)। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'
            : 'Gemini TTS-এর কোটা সীমা পূর্ণ হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।'
        ),
        {
          status: 429,
          quotaType: parsedGemini.quotaType,
          retryAfterSeconds: parsedGemini.retryAfterSeconds,
        }
      );
    }
  }
  const errSummary = [
    hasCartesia ? (lastCartesiaErr ? 'Cartesia ব্যর্থ' : null) : null,
    hasGemini ? (lastGeminiErr ? 'Gemini ব্যর্থ' : 'Gemini সাময়িক বিরতিতে') : null,
  ]
    .filter(Boolean)
    .join(' এবং ');
  throw Object.assign(
    new Error(
      `${errSummary || 'Cartesia ও Gemini দুটোই ব্যর্থ হয়েছে'}। স্বয়ংক্রিয়ভাবে অন্য কোনো ফ্রি ইঞ্জিন চালানো হয়নি—আবার চেষ্টা করুন।`
    ),
    { status: 502 }
  );
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/tts-status', (_req: Request, res: Response) => {
    const geminiAvailable = Boolean(getServerGeminiKey());
    const cartesiaAvailable = Boolean(getServerCartesiaKey());
    res.json({
      serverGeminiAvailable: geminiAvailable,
      serverCartesiaAvailable: cartesiaAvailable,
      multiLanguageSupported: true,
      freeApis: {
        tts: [
          ...(geminiAvailable
            ? [
                {
                  id: 'gemini-3.8-flash-tts',
                  name: 'Gemini 3.8 Flash TTS (Multi-Speaker)',
                  tier: 'free',
                },
                {
                  id: 'gemini-3.8-flash-lite-tts',
                  name: 'Gemini 3.8 Flash Lite TTS',
                  tier: 'free',
                },
              ]
            : []),
          ...(cartesiaAvailable
            ? [
                {
                  id: 'cartesia-sonic',
                  name: `Cartesia Sonic TTS (${process.env.CARTESIA_MODEL_ID?.trim() || CARTESIA_DEFAULT_MODEL})`,
                  tier: 'api-key',
                },
              ]
            : []),
          {
            id: 'google-free-tts',
            name: 'Google Multi-Language Free TTS (MP3)',
            tier: 'free-unlimited',
          },
          {
            id: 'device-tts',
            name: 'Device / Browser Native TTS',
            tier: 'free-offline',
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
      const customStatus =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : undefined;
      if (customStatus && customStatus < 500) {
        res.status(customStatus).json({
          error: err instanceof Error ? err.message : String(err),
        });
        return;
      }
      const parsedErr = parseGeminiError(err, secretForRedaction);
      res.status(parsedErr.status).json({
        error: parsedErr.message,
        quotaType: parsedErr.quotaType,
        retryAfterSeconds: parsedErr.retryAfterSeconds,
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
