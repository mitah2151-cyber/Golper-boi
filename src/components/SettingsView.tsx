import {
  CheckCircle2,
  Globe,
  Languages,
  Moon,
  Sun,
  Volume2,
} from 'lucide-react';
import type { AppStrings } from '../data/i18n';
import {
  AUDIO_LANGUAGE_OPTIONS,
  type AudioLanguageCode,
  UI_LANGUAGE_OPTIONS,
  type UiLanguageCode,
} from '../data/languages';
import type { VoiceSourcePreference } from '../hooks/useAudioDramaPlayer';
import type { ServerFreeApiStatus } from '../services/geminiTtsClient';
import { InworldTtsLab } from './InworldTtsLab';

export type ThemeMode = 'dark' | 'light';

interface SettingsViewProps {
  expressive: boolean;
  ambienceEnabled: boolean;
  ambienceVolume: number;
  autoAdvance: boolean;
  voiceSourcePreference: VoiceSourcePreference;
  audioLanguage: AudioLanguageCode;
  uiLanguage: UiLanguageCode;
  theme: ThemeMode;
  serverGeminiAvailable: boolean;
  serverCartesiaAvailable: boolean;
  freeApisStatus: ServerFreeApiStatus | null;
  strings: AppStrings;
  onChangeVoiceSourcePreference: (pref: VoiceSourcePreference) => void;
  onChangeAudioLanguage: (lang: AudioLanguageCode) => void;
  onChangeUiLanguage: (lang: UiLanguageCode) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onToggleExpressive: () => void;
  onToggleAmbience: () => void;
  onChangeAmbienceVolume: (volume: number) => void;
  onPreviewAmbience: () => void;
  onToggleAutoAdvance: () => void;
}

const VOICE_ENGINE_OPTIONS: Array<{
  value: VoiceSourcePreference;
  title: string;
  desc: string;
  badge?: string;
  storageTag?: 'offline' | 'online';
}> = [
  {
    value: 'auto',
    title: 'Gemini + Inworld + Cartesia — অফলাইন সাপোর্টেড (স্বয়ংক্রিয়)',
    badge: 'ডিফল্ট',
    storageTag: 'offline',
    desc: 'আগে ফোনের সংরক্ষিত ক্যাশ দেখবে, না থাকলে সবার আগে Gemini TTS; Gemini-এর ক্রেডিট/কোটা শেষ হলে Inworld AI TTS, তারপর Cartesia Sonic। সব অডিও স্থায়ীভাবে অফলাইনে সেভ থাকে।',
  },
  {
    value: 'gemini_25_flash',
    title: 'Gemini 2.5 Flash TTS (Experimental) — অফলাইন লাইব্রেরি',
    badge: 'Experimental',
    storageTag: 'offline',
    desc: 'লাইভ API মডেল: gemini-2.5-flash-preview-tts (bn-BD)। অনলাইনে WAV তৈরি হয়ে ফোনে স্থায়ীভাবে সংরক্ষিত থাকে এবং অফলাইনে চলে।',
  },
  {
    value: 'gemini_25_pro',
    title: 'Gemini 2.5 Pro TTS (Experimental) — অফলাইন লাইব্রেরি',
    badge: 'Experimental',
    storageTag: 'offline',
    desc: 'লাইভ API মডেল: gemini-2.5-pro-preview-tts (bn-BD)। উচ্চমানের ভয়েস ও অফলাইন স্টোরেজ (পেইড কোটা/বিলিং টিয়ার প্রয়োজন হতে পারে)।',
  },
  {
    value: 'gemini',
    title: 'Gemini TTS (বিদ্যমান 3.8) — অফলাইন লাইব্রেরি',
    storageTag: 'offline',
    desc: 'মাল্টি-কণ্ঠ নাটকীয় অডিও (gemini-3.8-flash-tts / lite); তৈরি হলে ফোনে স্থায়ীভাবে সংরক্ষিত থাকে এবং অফলাইনে চলে।',
  },
  {
    value: 'cartesia',
    title: 'Cartesia Sonic TTS — অফলাইন লাইব্রেরি',
    storageTag: 'offline',
    desc: 'দ্রুত ও স্পষ্ট বাংলা/ইংরেজি কণ্ঠ (.wav); তৈরি হলে ফোনে স্থায়ীভাবে সংরক্ষিত থাকে। সার্ভারে CARTESIA_API_KEY প্রয়োজন।',
  },
  {
    value: 'inworld',
    title: 'Inworld AI TTS — অফলাইন লাইব্রেরি',
    badge: 'নতুন',
    storageTag: 'offline',
    desc: 'POST api.inworld.ai/tts/v1/voice (inworld-tts-2 / inworld-tts-2-flash · বাংলা Salma ভয়েসসহ)। ডিফল্ট (auto) মোডেও অন্তর্ভুক্ত এবং তৈরি অডিও স্থায়ীভাবে অফলাইনে সংরক্ষিত থাকে।',
  },
  {
    value: 'google_free',
    title: 'Google Free TTS — শুধু অনলাইন (ম্যানুয়াল)',
    storageTag: 'online',
    desc: 'শুধুমাত্র অনলাইনে স্ট্রিম হবে — IndexedDB, SQLite, সার্ভার ক্যাশ বা অফলাইন ডাউনলোডে কখনো সংরক্ষিত হবে না।',
  },
  {
    value: 'device',
    title: 'অফলাইন ডিভাইস TTS — ম্যানুয়াল',
    storageTag: 'online',
    desc: 'কোনো API কল বা অডিও ফাইল সংরক্ষণ ছাড়াই ফোনের নিজস্ব Text-to-Speech ইঞ্জিনে শুনুন।',
  },
];

export function SettingsView({
  expressive,
  ambienceEnabled,
  ambienceVolume,
  autoAdvance,
  voiceSourcePreference,
  audioLanguage,
  uiLanguage,
  theme,
  serverGeminiAvailable,
  serverCartesiaAvailable,
  freeApisStatus,
  strings,
  onChangeVoiceSourcePreference,
  onChangeAudioLanguage,
  onChangeUiLanguage,
  onChangeTheme,
  onToggleExpressive,
  onToggleAmbience,
  onChangeAmbienceVolume,
  onPreviewAmbience,
  onToggleAutoAdvance,
}: SettingsViewProps) {
  const autoReady =
    serverGeminiAvailable ||
    serverCartesiaAvailable ||
    Boolean(freeApisStatus?.serverInworldConfigured);

  return (
    <section className="space-y-6">
      <div className="border-b border-[var(--gb-border)] pb-5">
        <h1 className="font-serif text-2xl font-bold text-[var(--gb-text)] sm:text-3xl">
          {strings.settingsTitle}
        </h1>
        <p className="mt-1 text-sm text-[var(--gb-text-muted)]">
          {strings.settingsSubtitle}
        </p>
      </div>

      {/* Top Row: Voice Engine Selection + Active API Status */}
      <div className="grid items-start gap-5 lg:grid-cols-12">
        {/* Voice Engine Mode Selector */}
        <div className="gb-card rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <Volume2 className="h-5 w-5 text-[var(--gb-accent)]" />
            <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
              {strings.voiceEngineTitle}
            </h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[var(--gb-text-muted)]">
            স্বয়ংক্রিয় মোডে সবার আগে Gemini ব্যবহার হয়; Gemini-এর ক্রেডিট শেষ হলে Inworld ও Cartesia চলে এবং সব অডিও অফলাইনে সেভ থাকে। Google Free ও ডিভাইস TTS কখনো স্বয়ংক্রিয় ফলব্যাক হিসেবে চলে না।
          </p>

          <div className="mt-4 grid gap-3">
            {VOICE_ENGINE_OPTIONS.map((opt) => {
              const active = voiceSourcePreference === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeVoiceSourcePreference(opt.value)}
                  className={`gb-btn-press min-h-[58px] w-full cursor-pointer rounded-xl border p-4 text-left ${
                    active
                      ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)]'
                      : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] hover:border-[var(--gb-border-strong)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-bold ${
                          active
                            ? 'text-[var(--gb-accent)]'
                            : 'text-[var(--gb-text)]'
                        }`}
                      >
                        {opt.title}
                      </span>
                      {opt.badge && (
                        <span className="rounded-md bg-[var(--gb-accent)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--gb-accent-fg)]">
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    {active && (
                      <span className="text-xs font-bold text-[var(--gb-accent)]">
                        সক্রিয়
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--gb-text-secondary)]">
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Theme + Engine Status + Languages */}
        <div className="space-y-5 lg:col-span-5">
          {/* Theme Mode Selector */}
          <div className="gb-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2.5">
              {theme === 'dark' ? (
                <Moon className="h-5 w-5 text-[var(--gb-accent)]" />
              ) : (
                <Sun className="h-5 w-5 text-[var(--gb-accent)]" />
              )}
              <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
                থিম নির্বাচন
              </h2>
            </div>
            <p className="mt-1 text-xs text-[var(--gb-text-muted)]">
              পড়ার ও শোনার সুবিধার্থে আধুনিক ডার্ক বা উজ্জ্বল লাইট থিম বেছে নিন।
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                className={`gb-btn-press inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold ${
                  theme === 'dark'
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text)] hover:border-[var(--gb-border-strong)]'
                }`}
              >
                <Moon className="h-4 w-4" />
                <span>ডার্ক থিম</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                className={`gb-btn-press inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold ${
                  theme === 'light'
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text)] hover:border-[var(--gb-border-strong)]'
                }`}
              >
                <Sun className="h-4 w-4" />
                <span>লাইট থিম</span>
              </button>
            </div>
          </div>

          {/* Active APIs Status */}
          <div className="gb-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex items-start gap-3 text-xs leading-relaxed">
              <CheckCircle2
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  autoReady
                    ? 'text-[var(--gb-success)]'
                    : 'text-[var(--gb-text-muted)]'
                }`}
              />
              <div className="space-y-1">
                <p className="text-sm font-bold text-[var(--gb-text)]">
                  ফোন স্টোরেজই সার্ভার · ভয়েস API
                </p>
                <p className="text-[var(--gb-text-secondary)]">
                  {autoReady
                    ? `স্বয়ংক্রিয় ইঞ্জিন সক্রিয়: ${[
                        serverGeminiAvailable ? 'Gemini TTS' : null,
                        freeApisStatus?.serverInworldConfigured ? 'Inworld AI' : null,
                        serverCartesiaAvailable ? 'Cartesia Sonic' : null,
                      ]
                        .filter(Boolean)
                        .join(' → ')}। যে অংশ একবার তৈরি হবে তা ফোনে স্থায়ীভাবে সংরক্ষিত থাকবে।`
                    : 'Gemini, Inworld বা Cartesia API কী সার্ভারে যুক্ত নেই। অটো অডিও তৈরির জন্য Secrets-এ কী যোগ করুন অথবা ম্যানুয়াল ইঞ্জিন বেছে নিন।'}
                </p>
                {!serverCartesiaAvailable && (
                  <p className="text-[var(--gb-text-muted)]">
                    Cartesia চালু করতে Settings → Secrets-এ{' '}
                    <span className="font-mono font-semibold text-[var(--gb-text)]">
                      CARTESIA_API_KEY
                    </span>{' '}
                    যুক্ত করুন।
                  </p>
                )}
              </div>
            </div>

            {freeApisStatus && (
              <div className="grid gap-3 border-t border-[var(--gb-border)] pt-4 text-xs">
                {freeApisStatus.providers && freeApisStatus.providers.length > 0 && (
                  <div>
                    <p className="mb-2 font-bold text-[var(--gb-accent)]">
                      অডিও স্টুডিও প্রোভাইডার তালিকা ({freeApisStatus.providers.length}টি)
                    </p>
                    <p className="mb-2 text-[11px] leading-relaxed text-[var(--gb-text-muted)]">
                      তৈরি (Generation): সবসময় অনলাইন · অফলাইন স্টোরেজ ও প্লেব্যাক: Gemini (3.8 / 2.5), Cartesia ও Inworld AI।
                    </p>
                    <div className="space-y-2">
                      {freeApisStatus.providers.map((prov) => (
                        <div
                          key={prov.id}
                          className="rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-bold text-[var(--gb-text)]">
                              {prov.name}
                            </span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                prov.offlineStorage
                                  ? 'bg-[var(--gb-success)]/15 text-[var(--gb-success)]'
                                  : 'bg-[var(--gb-danger)]/15 text-[var(--gb-danger)]'
                              }`}
                            >
                              {prov.offlineStorage ? 'অফলাইন সাপোর্টেড' : 'শুধু অনলাইন'}
                            </span>
                          </div>
                          <p className="mt-1 font-mono text-[10px] text-[var(--gb-text-muted)]">
                            মডেল: {prov.model} · ভাষা: {prov.language}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-[var(--gb-text-secondary)]">
                            <span>
                              বাংলা:{' '}
                              {prov.bengaliStatus === 'supported'
                                ? 'সমর্থিত'
                                : 'যাচাইকৃত নয়'}
                            </span>
                            <span>
                              অনলাইন তৈরি:{' '}
                              {prov.onlineGeneration === 'available'
                                ? 'প্রস্তুত'
                                : prov.onlineGeneration === 'quota_limited'
                                  ? 'কোটা সীমিত (429)'
                                  : prov.onlineGeneration === 'session_only'
                                    ? 'সেশন প্রয়োজন'
                                    : prov.onlineGeneration === 'unsupported'
                                      ? 'অসমর্থিত'
                                      : 'কী সেট নেই'}
                            </span>
                            <span>প্রিভিউ: {prov.voicePreview ? 'উপলব্ধ' : 'নেই'}</span>
                          </div>
                          {prov.note && (
                            <p className="mt-1 text-[10px] leading-snug text-[var(--gb-text-muted)]">
                              {prov.note}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <p className="mb-2 font-bold text-[var(--gb-accent)]">
                    ভয়েস / TTS API ({freeApisStatus.freeApis.tts.length}টি)
                  </p>
                  <ul className="divide-y divide-[var(--gb-border)] overflow-hidden rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]">
                    {freeApisStatus.freeApis.tts.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-3 py-2"
                      >
                        <span className="font-medium text-[var(--gb-text)]">
                          {item.name}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[var(--gb-success)]">
                          {item.tier}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="mb-2 font-bold text-[var(--gb-accent)]">
                    অনুবাদ / ডাবিং API ({freeApisStatus.freeApis.translation.length}টি)
                  </p>
                  <ul className="divide-y divide-[var(--gb-border)] overflow-hidden rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]">
                    {freeApisStatus.freeApis.translation.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-3 py-2"
                      >
                        <span className="font-medium text-[var(--gb-text)]">
                          {item.name}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[var(--gb-success)]">
                          {item.tier}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Middle Row: UI Language & Audio Language */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="gb-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Languages className="h-5 w-5 text-[var(--gb-accent)]" />
            <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
              {strings.uiLanguageTitle}
            </h2>
          </div>
          <p className="mt-1 text-xs text-[var(--gb-text-muted)]">
            {strings.uiLanguageDesc}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            {UI_LANGUAGE_OPTIONS.map((opt) => {
              const active = uiLanguage === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onChangeUiLanguage(opt.code)}
                  className={`gb-btn-press min-h-[46px] cursor-pointer rounded-xl border px-3 py-2.5 text-sm font-bold ${
                    active
                      ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                      : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text)] hover:border-[var(--gb-border-strong)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="gb-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-[var(--gb-accent)]" />
            <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
              {strings.audioLanguageTitle}
            </h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[var(--gb-text-muted)]">
            {strings.audioLanguageDesc}
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {AUDIO_LANGUAGE_OPTIONS.map((opt) => {
              const active = audioLanguage === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => onChangeAudioLanguage(opt.code)}
                  className={`gb-btn-press min-h-[52px] cursor-pointer rounded-xl border px-3 py-2 text-left ${
                    active
                      ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)]'
                      : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] hover:border-[var(--gb-border-strong)]'
                  }`}
                >
                  <span
                    className={`block text-xs font-bold ${
                      active
                        ? 'text-[var(--gb-accent)]'
                        : 'text-[var(--gb-text)]'
                    }`}
                  >
                    {opt.nativeLabel}
                  </span>
                  <span className="block text-[11px] text-[var(--gb-text-muted)]">
                    {opt.englishName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Audio & Playback Preferences */}
      <div className="gb-card divide-y divide-[var(--gb-border)] rounded-2xl px-5 sm:px-6">
        <div className="flex items-center justify-between gap-4 py-4">
          <div>
            <p className="text-sm font-bold text-[var(--gb-text)]">
              অডিও নাটক কণ্ঠ মোড (Drama)
            </p>
            <p className="mt-0.5 text-xs text-[var(--gb-text-muted)]">
              চালু থাকলে প্রতিটি চরিত্রে আলাদা কণ্ঠ ও আবেগ ব্যবহৃত হয়
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleExpressive}
            className={`gb-btn-press min-h-[42px] shrink-0 cursor-pointer rounded-xl border px-4 py-2 text-xs font-bold ${
              expressive
                ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                : 'border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
            }`}
          >
            {expressive ? 'Drama চালু' : 'Lite'}
          </button>
        </div>

        <div className="space-y-3 py-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[var(--gb-text)]">
                শুধু প্রয়োজনীয় সাউন্ড ইফেক্ট (SFX)
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--gb-text-muted)]">
                কোনো মৃদু ব্যাকগ্রাউন্ড শব্দ চলবে না — শুধু গল্পের প্রয়োজনে হাঁটার শব্দ, পানির উপর হাঁটা, রাতের ঝিঁঝিঁ পোকা, দরজায় ধাক্কা, পালানোর সময় পেছনে ভয়ংকর হাসি ও বজ্রপাত বাজবে
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleAmbience}
              className={`gb-btn-press min-h-[42px] shrink-0 cursor-pointer rounded-xl border px-4 py-2 text-xs font-bold ${
                ambienceEnabled
                  ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                  : 'border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
              }`}
            >
              {ambienceEnabled ? strings.onText : strings.offText}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3.5 py-2.5">
            <label
              htmlFor="settings-ambience-volume"
              className="shrink-0 text-xs font-semibold text-[var(--gb-text-secondary)]"
            >
              সাউন্ড ইফেক্ট ভলিউম
            </label>
            <input
              id="settings-ambience-volume"
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(ambienceVolume * 100)}
              disabled={!ambienceEnabled}
              onChange={(e) => onChangeAmbienceVolume(Number(e.target.value) / 100)}
              style={{
                background: `linear-gradient(to right, var(--gb-accent) ${Math.round(ambienceVolume * 100)}%, var(--gb-border-strong) ${Math.round(ambienceVolume * 100)}%)`,
              }}
              className="gb-slider min-w-[120px] flex-1 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
            />
            <span className="w-10 shrink-0 text-right text-xs font-bold tabular-nums text-[var(--gb-text)]">
              {Math.round(ambienceVolume * 100)}%
            </span>
            <button
              type="button"
              onClick={onPreviewAmbience}
              className="gb-btn-press inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-3 py-1.5 text-xs font-bold text-[var(--gb-accent)] hover:border-[var(--gb-accent)]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>টেস্ট শুনুন</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 py-4">
          <div>
            <p className="text-sm font-bold text-[var(--gb-text)]">
              স্বয়ংক্রিয় পরবর্তী পর্ব
            </p>
            <p className="mt-0.5 text-xs text-[var(--gb-text-muted)]">
              একটি পর্ব শেষ হলে স্বয়ংক্রিয়ভাবে পরের পর্ব চালু হবে
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleAutoAdvance}
            className={`gb-btn-press min-h-[42px] shrink-0 cursor-pointer rounded-xl border px-4 py-2 text-xs font-bold ${
              autoAdvance
                ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                : 'border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
            }`}
          >
            {autoAdvance ? strings.onText : strings.offText}
          </button>
        </div>
      </div>

      {/* Online-only Inworld AI TTS Test Lab */}
      <InworldTtsLab />
    </section>
  );
}
