import { Capacitor } from '@capacitor/core';
import {
  type AudioLanguageCode,
  detectTextLanguageCode,
  getAudioLanguageOption,
} from '../data/languages';

export interface SceneSynthesisPart {
  speakerTag: string;
  voiceName: string;
  gender?: 'male' | 'female';
  style: string;
  text: string;
}

export interface FreeApiCatalogItem {
  id: string;
  name: string;
  tier: string;
}

export interface ServerFreeApiStatus {
  serverGeminiAvailable: boolean;
  serverCartesiaAvailable: boolean;
  multiLanguageSupported: boolean;
  freeApis: {
    tts: FreeApiCatalogItem[];
    translation: FreeApiCatalogItem[];
  };
}

export type ServerTtsProviderMode = 'auto' | 'gemini' | 'cartesia' | 'google_free';

export class OfflineError extends Error {
  constructor() {
    super(
      'ইন্টারনেট সংযোগ নেই। এই দৃশ্যের অডিও আগে থেকে সংরক্ষিত না থাকায় নতুন করে তৈরি করা যাচ্ছে না।'
    );
  }
}

export class ServerUnavailableError extends Error {
  constructor(
    message = 'সার্ভারের সাথে সংযোগ পাওয়া যাচ্ছে না। অফলাইন ক্যাশ বা ফ্রি ডিভাইস ভয়েসে শুনতে পারেন।'
  ) {
    super(message);
  }
}

export class GeminiQuotaError extends Error {
  public readonly quotaType: 'RPM' | 'RPD';
  public readonly retryAfterSeconds: number;
  public readonly model: string;

  constructor(
    message: string,
    quotaType: 'RPM' | 'RPD',
    retryAfterSeconds: number,
    model: string
  ) {
    super(message);
    this.quotaType = quotaType;
    this.retryAfterSeconds = retryAfterSeconds;
    this.model = model;
  }
}

const RPM_WINDOW_MS = 63_000;
const SAFE_RPM_LIMIT = 4;
const MAX_WAIT_MS = 25_000;

const modelCallTimestamps = new Map<string, number[]>();
const modelBlockedUntil = new Map<
  string,
  { until: number; quotaType: 'RPM' | 'RPD' }
>();
const modelQueues = new Map<string, Promise<void>>();
const translationCache = new Map<string, string[]>();

let cachedStatusResult: { status: ServerFreeApiStatus; checkedAt: number } | null =
  null;

function getApiBaseUrl(): string {
  try {
    const raw = (import.meta.env?.VITE_API_BASE_URL as string | undefined)?.trim();
    if (raw) return raw.replace(/\/+$/, '');
  } catch {
    // Default to same-origin relative /api routes
  }
  return '';
}

function redactSecretPatterns(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]')
    .replace(/sk_car_[0-9A-Za-z_-]{10,}/g, '[REDACTED_KEY]');
}

const OFFLINE_STATUS: ServerFreeApiStatus = {
  serverGeminiAvailable: false,
  serverCartesiaAvailable: false,
  multiLanguageSupported: true,
  freeApis: {
    tts: [
      {
        id: 'device-tts',
        name: 'Device / Browser Native TTS',
        tier: 'free-offline',
      },
    ],
    translation: [
      {
        id: 'ftapi-translate',
        name: 'Free Translate API (FTAPI)',
        tier: 'free-no-key',
      },
      {
        id: 'mymemory-translate',
        name: 'MyMemory Free Translation',
        tier: 'free-no-key',
      },
    ],
  },
};

export async function fetchServerFreeApiStatus(
  forceRefresh = false
): Promise<ServerFreeApiStatus> {
  const apiBase = getApiBaseUrl();
  if (Capacitor.isNativePlatform() && !apiBase) {
    return OFFLINE_STATUS;
  }
  const now = Date.now();
  if (
    !forceRefresh &&
    cachedStatusResult &&
    now - cachedStatusResult.checkedAt < 30_000
  ) {
    return cachedStatusResult.status;
  }

  try {
    const controller = new AbortController();
    const tid = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${apiBase}/api/tts-status`, {
      signal: controller.signal,
    });
    window.clearTimeout(tid);
    if (!res.ok) {
      cachedStatusResult = { status: OFFLINE_STATUS, checkedAt: now };
      return OFFLINE_STATUS;
    }
    const json = (await res.json()) as Partial<ServerFreeApiStatus>;
    const normalized: ServerFreeApiStatus = {
      serverGeminiAvailable: Boolean(json.serverGeminiAvailable),
      serverCartesiaAvailable: Boolean(json.serverCartesiaAvailable),
      multiLanguageSupported: Boolean(json.multiLanguageSupported ?? true),
      freeApis: json.freeApis ?? OFFLINE_STATUS.freeApis,
    };
    cachedStatusResult = { status: normalized, checkedAt: now };
    return normalized;
  } catch {
    cachedStatusResult = { status: OFFLINE_STATUS, checkedAt: now };
    return OFFLINE_STATUS;
  }
}

export async function checkServerGeminiAvailability(
  forceRefresh = false
): Promise<boolean> {
  const status = await fetchServerFreeApiStatus(forceRefresh);
  return status.serverGeminiAvailable;
}

export async function checkServerReachable(
  forceRefresh = false
): Promise<boolean> {
  const apiBase = getApiBaseUrl();
  if (Capacitor.isNativePlatform() && !apiBase) return false;
  const status = await fetchServerFreeApiStatus(forceRefresh);
  return (
    status.serverGeminiAvailable ||
    status.serverCartesiaAvailable ||
    status.freeApis.tts.some((t) => t.id === 'google-free-tts')
  );
}

export async function checkAutoEnginesAvailable(
  forceRefresh = false
): Promise<boolean> {
  const apiBase = getApiBaseUrl();
  if (Capacitor.isNativePlatform() && !apiBase) return false;
  const status = await fetchServerFreeApiStatus(forceRefresh);
  return status.serverCartesiaAvailable || status.serverGeminiAvailable;
}

function enqueueModelRequest<T>(
  model: string,
  task: () => Promise<T>
): Promise<T> {
  const prevTail = modelQueues.get(model) ?? Promise.resolve();
  const run = prevTail.then(async () => {
    const now = Date.now();
    const blocked = modelBlockedUntil.get(model);
    if (blocked && blocked.until > now) {
      const waitMs = blocked.until - now;
      if (blocked.quotaType === 'RPD' || waitMs > MAX_WAIT_MS) {
        const secs = Math.max(1, Math.ceil(waitMs / 1000));
        throw new GeminiQuotaError(
          blocked.quotaType === 'RPD'
            ? `দৈনিক ফ্রি কোটা শেষ হয়েছে (${model})।`
            : `প্রতি মিনিটের অনুরোধ সীমা পূর্ণ হয়েছে (${model})। অনুগ্রহ করে ${secs} সেকেন্ড অপেক্ষা করুন।`,
          blocked.quotaType,
          secs,
          model
        );
      }
      await new Promise((r) => setTimeout(r, waitMs));
    }

    const afterNow = Date.now();
    const recent = (modelCallTimestamps.get(model) ?? []).filter(
      (ts) => afterNow - ts < RPM_WINDOW_MS
    );

    if (recent.length >= SAFE_RPM_LIMIT) {
      const waitMs = recent[0] + RPM_WINDOW_MS - afterNow;
      if (waitMs > MAX_WAIT_MS) {
        const secs = Math.max(1, Math.ceil(waitMs / 1000));
        throw new GeminiQuotaError(
          `প্রতি মিনিটের অনুরোধ সীমা পূর্ণ হয়েছে (${model})। অনুগ্রহ করে ${secs} সেকেন্ড অপেক্ষা করুন।`,
          'RPM',
          secs,
          model
        );
      }
      if (waitMs > 0) {
        await new Promise((r) => setTimeout(r, waitMs));
      }
    }

    const execNow = Date.now();
    const updated = (modelCallTimestamps.get(model) ?? []).filter(
      (ts) => execNow - ts < RPM_WINDOW_MS
    );
    updated.push(execNow);
    modelCallTimestamps.set(model, updated);

    return task();
  });

  modelQueues.set(
    model,
    run.then(
      () => undefined,
      () => undefined
    )
  );
  return run;
}

function parseQuotaFromErrorText(
  rawText: string,
  model: string,
  overrideQuotaType?: 'RPM' | 'RPD',
  overrideRetry?: number
): GeminiQuotaError | null {
  const isQuota =
    Boolean(overrideQuotaType) ||
    rawText.includes('429') ||
    rawText.includes('RESOURCE_EXHAUSTED') ||
    rawText.toLowerCase().includes('quota');
  if (!isQuota) return null;

  const isDaily =
    overrideQuotaType === 'RPD' ||
    rawText.includes('PerDay') ||
    rawText.includes('per day') ||
    rawText.includes('RequestsPerDay');

  let retryAfterSeconds = overrideRetry ?? (isDaily ? 3600 : 45);
  const retryMatch =
    rawText.match(/"retryDelay"\s*:\s*"(\d+)s"/) ||
    rawText.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
  if (retryMatch && !overrideRetry) {
    retryAfterSeconds = Math.max(1, Math.ceil(Number(retryMatch[1])));
  }

  const message = isDaily
    ? `দৈনিক ফ্রি কোটা শেষ হয়েছে (${model})। ফ্রি মাল্টি-ল্যাঙ্গুয়েজ ভয়েসে শুনতে পারেন অথবা কোটা রিসেট হওয়া পর্যন্ত অপেক্ষা করুন।`
    : `প্রতি মিনিটের অনুরোধ সীমা পূর্ণ হয়েছে (${model})। অনুগ্রহ করে ${retryAfterSeconds} সেকেন্ড অপেক্ষা করুন।`;

  return new GeminiQuotaError(
    message,
    isDaily ? 'RPD' : 'RPM',
    retryAfterSeconds,
    model
  );
}

async function translateViaPublicFreeEndpoints(
  texts: string[],
  srcIso: string,
  dstIso: string
): Promise<string[] | null> {
  // 1. FTAPI Free Translation (no key)
  try {
    const out: string[] = [];
    let ok = true;
    for (const line of texts) {
      const r = await fetch(
        `https://ftapi.pythonanywhere.com/translate?sl=${encodeURIComponent(srcIso)}&dl=${encodeURIComponent(dstIso)}&text=${encodeURIComponent(line.slice(0, 420))}`
      );
      if (!r.ok) {
        ok = false;
        break;
      }
      const j = (await r.json()) as { 'destination-text'?: string };
      if (!j['destination-text']) {
        ok = false;
        break;
      }
      out.push(j['destination-text'].trim());
    }
    if (ok && out.length === texts.length) return out;
  } catch {
    // Fall through to MyMemory
  }

  // 2. MyMemory Free Translation (no key)
  try {
    const out: string[] = [];
    let ok = true;
    for (const line of texts) {
      const r = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(line.slice(0, 420))}&langpair=${encodeURIComponent(`${srcIso}|${dstIso}`)}`
      );
      if (!r.ok) {
        ok = false;
        break;
      }
      const j = (await r.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
      };
      if (j.responseStatus === 429 || !j.responseData?.translatedText) {
        ok = false;
        break;
      }
      out.push(j.responseData.translatedText.trim());
    }
    if (ok && out.length === texts.length) return out;
  } catch {
    // Failed
  }
  return null;
}

export async function translateTextsForDubbing(params: {
  texts: string[];
  speakerTags: string[];
  targetLanguageCode: Exclude<AudioLanguageCode, 'auto'>;
  cacheKeyPrefix?: string;
}): Promise<string[]> {
  const { texts, speakerTags, targetLanguageCode, cacheKeyPrefix } = params;
  if (texts.length === 0) return [];

  const sample = texts.slice(0, 3).join(' ');
  const detectedSource = detectTextLanguageCode(sample);
  if (detectedSource === targetLanguageCode) {
    return texts;
  }

  const memKey = cacheKeyPrefix
    ? `${cacheKeyPrefix}::${targetLanguageCode}`
    : `${targetLanguageCode}::${texts.join('|').slice(0, 120)}`;
  const cached = translationCache.get(memKey);
  if (cached && cached.length === texts.length) {
    return cached;
  }

  const langOption = getAudioLanguageOption(targetLanguageCode);
  const srcOption = getAudioLanguageOption(detectedSource);
  const parts = texts.map((text, idx) => ({
    speakerTag: speakerTags[idx] ?? 'Narrator',
    voiceName: 'Puck',
    style: '',
    text,
  }));

  const apiBase = getApiBaseUrl();
  const serverReachable = await checkServerReachable();
  if (serverReachable) {
    try {
      const res = await fetch(`${apiBase}/api/translate-scene`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parts,
          targetLanguageCode,
          targetLanguageName: langOption.englishName,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { translatedTexts?: string[] };
        if (
          Array.isArray(data.translatedTexts) &&
          data.translatedTexts.length === texts.length
        ) {
          translationCache.set(memKey, data.translatedTexts);
          return data.translatedTexts;
        }
      }
    } catch {
      // Fall through to public free translators when offline/native
    }
  }

  const clientFree = await translateViaPublicFreeEndpoints(
    texts,
    srcOption.iso2,
    langOption.iso2
  );
  if (clientFree) {
    translationCache.set(memKey, clientFree);
    return clientFree;
  }

  return texts;
}

export async function deleteServerCachedScenes(
  scenes: Array<{
    parts: SceneSynthesisPart[];
    targetLanguageCode?: AudioLanguageCode;
  }>
): Promise<{ deletedCount: number; freedBytes: number }> {
  if (scenes.length === 0) return { deletedCount: 0, freedBytes: 0 };
  const apiBase = getApiBaseUrl();
  if (Capacitor.isNativePlatform() && !apiBase) {
    return { deletedCount: 0, freedBytes: 0 };
  }
  try {
    const res = await fetch(`${apiBase}/api/audio-cache/delete-scenes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenes }),
    });
    if (!res.ok) return { deletedCount: 0, freedBytes: 0 };
    const data = (await res.json()) as {
      deletedCount?: number;
      freedBytes?: number;
    };
    return {
      deletedCount: Number(data.deletedCount ?? 0),
      freedBytes: Number(data.freedBytes ?? 0),
    };
  } catch {
    return { deletedCount: 0, freedBytes: 0 };
  }
}

export async function clearServerAudioCache(): Promise<{
  deletedCount: number;
  freedBytes: number;
}> {
  const apiBase = getApiBaseUrl();
  if (Capacitor.isNativePlatform() && !apiBase) {
    return { deletedCount: 0, freedBytes: 0 };
  }
  try {
    const res = await fetch(`${apiBase}/api/audio-cache/clear`, {
      method: 'POST',
    });
    if (!res.ok) return { deletedCount: 0, freedBytes: 0 };
    const data = (await res.json()) as {
      deletedCount?: number;
      freedBytes?: number;
    };
    return {
      deletedCount: Number(data.deletedCount ?? 0),
      freedBytes: Number(data.freedBytes ?? 0),
    };
  } catch {
    return { deletedCount: 0, freedBytes: 0 };
  }
}

export async function synthesizeSceneViaGeminiDirect(params: {
  parts: SceneSynthesisPart[];
  useLiteForSingle: boolean;
  audioLanguage?: AudioLanguageCode;
  sceneCachePrefix?: string;
  preferredTtsProvider?: ServerTtsProviderMode;
  forceRegenerate?: boolean;
}): Promise<{
  base64Wav: string;
  mimeType: string;
  modelUsed: string;
  providerUsed: string;
  effectiveLanguage: Exclude<AudioLanguageCode, 'auto'>;
  translated: boolean;
  fromServerCache: boolean;
}> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new OfflineError();
  }

  const combinedSample = params.parts.map((p) => p.text).join(' ');
  const detectedLang = detectTextLanguageCode(combinedSample);
  const requestedLang = params.audioLanguage ?? 'auto';
  const effectiveLang: Exclude<AudioLanguageCode, 'auto'> =
    requestedLang === 'auto' ? detectedLang : requestedLang;

  let workingParts = params.parts;
  let translated = false;

  if (requestedLang !== 'auto' && requestedLang !== detectedLang) {
    const translatedTexts = await translateTextsForDubbing({
      texts: params.parts.map((p) => p.text),
      speakerTags: params.parts.map((p) => p.speakerTag),
      targetLanguageCode: effectiveLang,
      cacheKeyPrefix: params.sceneCachePrefix,
    });
    workingParts = params.parts.map((p, idx) => ({
      ...p,
      text: translatedTexts[idx] ?? p.text,
    }));
    translated = true;
  }

  const speakerVoiceMap = new Map<string, string>();
  for (const p of workingParts) {
    if (!speakerVoiceMap.has(p.speakerTag)) {
      speakerVoiceMap.set(p.speakerTag, p.voiceName);
    }
  }
  const uniqueSpeakers = Array.from(speakerVoiceMap.entries()).map(
    ([speakerTag, voiceName]) => ({ speakerTag, voiceName })
  );

  if (uniqueSpeakers.length === 0 || uniqueSpeakers.length > 2) {
    throw new Error('একটি দৃশ্যে ১ বা ২ জন বক্তা থাকতে পারবেন।');
  }

  const useMulti = uniqueSpeakers.length === 2;
  const model = useMulti
    ? 'gemini-3.8-flash-tts'
    : params.useLiteForSingle
      ? 'gemini-3.8-flash-lite-tts'
      : 'gemini-3.8-flash-tts';

  const langMeta = getAudioLanguageOption(effectiveLang);
  const preferredProvider = params.preferredTtsProvider ?? 'auto';
  const apiBase = getApiBaseUrl();

  const serverReachable = await checkServerReachable();
  if (!serverReachable) {
    throw new ServerUnavailableError();
  }

  const runFetch = async () => {
    let res: Response;
    try {
      res = await fetch(`${apiBase}/api/tts-scene`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parts: workingParts,
          useLiteForSingle: params.useLiteForSingle,
          targetLanguageCode: effectiveLang,
          targetLanguageLabel: langMeta.englishName,
          preferredTtsProvider: preferredProvider,
          forceRegenerate: Boolean(params.forceRegenerate),
        }),
      });
    } catch {
      throw new ServerUnavailableError();
    }

    const rawText = await res.text();
    if (!res.ok) {
      let parsedErr: {
        error?: string;
        quotaType?: 'RPM' | 'RPD';
        retryAfterSeconds?: number;
      } = {};
      try {
        parsedErr = JSON.parse(rawText);
      } catch {
        parsedErr = { error: rawText };
      }
      const safeText = redactSecretPatterns(parsedErr.error ?? rawText);

      if (res.status === 429) {
        const quotaErr = parseQuotaFromErrorText(
          safeText,
          model,
          parsedErr.quotaType,
          parsedErr.retryAfterSeconds
        );
        if (quotaErr) {
          modelBlockedUntil.set(model, {
            until: Date.now() + quotaErr.retryAfterSeconds * 1000,
            quotaType: quotaErr.quotaType,
          });
          throw quotaErr;
        }
      }
      throw new Error(`TTS ত্রুটি (${res.status}): ${safeText.slice(0, 180)}`);
    }

    const json = JSON.parse(rawText) as {
      audioBase64?: string;
      mimeType?: string;
      modelUsed?: string;
      providerUsed?: string;
      fromServerCache?: boolean;
    };
    if (!json.audioBase64) {
      throw new Error('TTS থেকে কোনো অডিও ডেটা পাওয়া যায়নি।');
    }
    modelBlockedUntil.delete(model);
    return json;
  };

  const result =
    preferredProvider === 'gemini'
      ? await enqueueModelRequest(model, runFetch)
      : await runFetch();

  return {
    base64Wav: result.audioBase64!,
    mimeType: result.mimeType ?? 'audio/wav',
    modelUsed: result.modelUsed ?? model,
    providerUsed: result.providerUsed ?? result.modelUsed ?? model,
    effectiveLanguage: effectiveLang,
    translated,
    fromServerCache: Boolean(result.fromServerCache),
  };
}
