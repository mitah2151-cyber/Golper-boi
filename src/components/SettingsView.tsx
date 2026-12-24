import {
  CheckCircle2,
  ChevronDown,
  Globe,
  Languages,
  Moon,
  Sun,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import type { AppStrings } from '../data/i18n';
import {
  AUDIO_LANGUAGE_OPTIONS,
  type AudioLanguageCode,
  UI_LANGUAGE_OPTIONS,
  type UiLanguageCode,
} from '../data/languages';
import type { VoiceSourcePreference } from '../hooks/useAudioDramaPlayer';
import type { ServerFreeApiStatus } from '../services/geminiTtsClient';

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
  serverEdgeAvailable?: boolean;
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
}> = [
  {
    value: 'auto',
    title: 'স্বয়ংক্রিয় (Gemini → Cartesia)',
    badge: 'ডিফল্ট',
    desc: 'আগে ফোনের সংরক্ষিত অডিও দেখবে; না থাকলে প্রথমে Gemini, তারপর Cartesia ব্যবহার হবে (Edge TTS শুধু ম্যানুয়ালি বেছে নিলে চলবে)।',
  },
  {
    value: 'gemini',
    title: 'Gemini TTS (3.8)',
    desc: 'একাধিক চরিত্রে নাটকীয় কণ্ঠ ও অফলাইন সংরক্ষণ।',
  },
  {
    value: 'gemini_25_flash',
    title: 'Gemini 2.5 Flash TTS',
    badge: 'Experimental',
    desc: 'দ্রুত বাংলা কণ্ঠ ও অফলাইন সংরক্ষণ।',
  },
  {
    value: 'gemini_25_pro',
    title: 'Gemini 2.5 Pro TTS',
    badge: 'Experimental',
    desc: 'উচ্চমানের বাংলা কণ্ঠ (পেইড কোটা লাগতে পারে)।',
  },
  {
    value: 'edge',
    title: 'Microsoft Edge TTS (বাংলা)',
    badge: 'কোনো কী নেই',
    desc: 'নারী (Nabanita) ও পুরুষ (Pradeep) বাংলা কণ্ঠ, কোনো API কী লাগে না।',
  },
  {
    value: 'cartesia',
    title: 'Cartesia Sonic TTS',
    desc: 'দ্রুত ও স্পষ্ট কণ্ঠ ও অফলাইন সংরক্ষণ।',
  },
  {
    value: 'google_free',
    title: 'Google Free TTS (শুধু অনলাইন)',
    desc: 'শুধু অনলাইনে চলে, ফোনে সেভ হয় না।',
  },
  {
    value: 'device',
    title: 'ডিভাইস TTS',
    desc: 'ফোনের নিজস্ব Text-to-Speech ইঞ্জিন।',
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
  serverEdgeAvailable = true,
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
  // Collapsed by default per user request: engine/model/API/cache details live here
  const [detailsOpen, setDetailsOpen] = useState(false);

  const autoReady = serverGeminiAvailable || serverCartesiaAvailable;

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

      {/* Top Row: Voice Engine Selection + Theme */}
      <div className="grid items-start gap-5 lg:grid-cols-12">
        <div className="gb-card rounded-2xl p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <Volume2 className="h-5 w-5 text-[var(--gb-accent)]" />
            <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
              {strings.voiceEngineTitle}
            </h2>
          </div>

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

        {/* Right Column: Theme + Languages */}
        <div className="space-y-5 lg:col-span-5">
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
                শুধু গল্পের প্রয়োজনে হাঁটার শব্দ, পানির উপর হাঁটা, রাতের ঝিঁঝিঁ পোকা, দরজায় ধাক্কা, হাসি ও বজ্রপাত বাজবে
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

      {/* Collapsed-by-default technical details ("বিস্তারিত তথ্য") */}
      <div className="gb-card overflow-hidden rounded-2xl">
        <button
          type="button"
          onClick={() => setDetailsOpen((prev) => !prev)}
          aria-expanded={detailsOpen}
          className="flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left hover:bg-[var(--gb-surface-alt)] sm:px-6"
        >
          <span className="font-serif text-base font-bold text-[var(--gb-text)]">
            বিস্তারিত তথ্য
          </span>
          <ChevronDown
            className={`h-5 w-5 shrink-0 text-[var(--gb-text-muted)] transition-transform duration-200 ${
              detailsOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {detailsOpen && (
          <div className="space-y-4 border-t border-[var(--gb-border)] p-5 text-xs leading-relaxed sm:p-6">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className={`mt-0.5 h-5 w-5 shrink-0 ${
                  autoReady
                    ? 'text-[var(--gb-success)]'
                    : 'text-[var(--gb-text-muted)]'
                }`}
              />
              <div className="space-y-1">
                <p className="text-sm font-bold text-[var(--gb-text)]">
                  ইঞ্জিন ক্রম ও ক্যাশ নীতি
                </p>
                <p className="text-[var(--gb-text-secondary)]">
                  স্বয়ংক্রিয় (auto) মোডে সক্রিয় ক্রম:{' '}
                  {[
                    serverGeminiAvailable ? 'Gemini TTS' : null,
                    serverCartesiaAvailable ? 'Cartesia Sonic' : null,
                  ]
                    .filter(Boolean)
                    .join(' → ') || 'কোনো সার্ভার ইঞ্জিন পাওয়া যায়নি'}
                  । Gemini, Cartesia ও ম্যানুয়াল Edge TTS অডিও তৈরি হলে ফোনে ও সার্ভারে স্থায়ীভাবে ক্যাশ থাকে এবং পরে অফলাইনে চলে। Edge TTS, Google Free ও ডিভাইস TTS স্বয়ংক্রিয় মোডে চলে না—শুধু সেটিংস থেকে ম্যানুয়ালি বেছে নিলে চলে।
                </p>
                <p className="text-[var(--gb-text-muted)]">
                  ম্যানুয়াল Edge TTS ({serverEdgeAvailable ? 'সচল' : 'বন্ধ'}): নারী <span className="font-mono">bn-BD-NabanitaNeural</span>, পুরুষ{' '}
                  <span className="font-mono">bn-BD-PradeepNeural</span> (MP3, কোনো API কী লাগে না)।
                </p>
              </div>
            </div>

            {freeApisStatus && (
              <div className="grid gap-4 border-t border-[var(--gb-border)] pt-4">
                {freeApisStatus.providers && freeApisStatus.providers.length > 0 && (
                  <div>
                    <p className="mb-2 font-bold text-[var(--gb-accent)]">
                      অডিও স্টুডিও প্রোভাইডার তালিকা ({freeApisStatus.providers.length}টি)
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
                                : 'যাচাইকৃত নয়'}
                            </span>
                            <span>
                              অনলাইন তৈরি:{' '}
                              {prov.onlineGeneration === 'available'
                                ? 'প্রস্তুত'
                                : prov.onlineGeneration === 'quota_limited'
                                  ? 'কোটা সীমিত (429)'
                                  : prov.onlineGeneration === 'session_only'
                                    ? 'সেশন প্রয়োজন'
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
        )}
      </div>
    </section>
  );
}
