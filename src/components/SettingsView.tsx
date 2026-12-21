import { CheckCircle2, Globe, Languages, Volume2 } from 'lucide-react';
import type { AppStrings } from '../data/i18n';
import {
  AUDIO_LANGUAGE_OPTIONS,
  type AudioLanguageCode,
  UI_LANGUAGE_OPTIONS,
  type UiLanguageCode,
} from '../data/languages';
import type { VoiceSourcePreference } from '../hooks/useAudioDramaPlayer';
import type { ServerFreeApiStatus } from '../services/geminiTtsClient';

interface SettingsViewProps {
  expressive: boolean;
  ambienceEnabled: boolean;
  autoAdvance: boolean;
  voiceSourcePreference: VoiceSourcePreference;
  audioLanguage: AudioLanguageCode;
  uiLanguage: UiLanguageCode;
  serverGeminiAvailable: boolean;
  serverCartesiaAvailable: boolean;
  freeApisStatus: ServerFreeApiStatus | null;
  strings: AppStrings;
  onChangeVoiceSourcePreference: (pref: VoiceSourcePreference) => void;
  onChangeAudioLanguage: (lang: AudioLanguageCode) => void;
  onChangeUiLanguage: (lang: UiLanguageCode) => void;
  onToggleExpressive: () => void;
  onToggleAmbience: () => void;
  onToggleAutoAdvance: () => void;
}

const VOICE_ENGINE_OPTIONS: Array<{
  value: VoiceSourcePreference;
  title: string;
  desc: string;
}> = [
  {
    value: 'auto',
    title: 'সব API অটো ক্যাসকেড (সুপারিশকৃত)',
    desc: 'আগে ফোনের স্থায়ী ক্যাশ (০ ক্রেডিট), এরপর Gemini 3.8 TTS → Cartesia Sonic TTS (কী থাকলে) → Google Free TTS → অফলাইনে ডিভাইস TTS',
  },
  {
    value: 'cartesia',
    title: 'শুধু Cartesia Sonic TTS (বাংলা ও ইংরেজি)',
    desc: 'দ্রুত ও স্পষ্ট বাংলা/ইংরেজি কণ্ঠ (.wav); একবার শোনা হলে ফোনে স্থায়ীভাবে সেভ থাকে — পরে শুনতে নতুন ক্রেডিট লাগে না (সার্ভার CARTESIA_API_KEY প্রয়োজন)',
  },
  {
    value: 'google_free',
    title: 'Google Free TTS (সীমাহীন · বাংলা ও ইংরেজি)',
    desc: 'বাংলা ও ইংরেজিতে কোনো দৈনিক কোটা ঝামেলা ছাড়াই দ্রুত অডিও ও অফলাইন সংরক্ষণ (ছেলে-মেয়ে আলাদা কণ্ঠসহ)',
  },
  {
    value: 'gemini',
    title: 'শুধু Gemini 3.8 ভয়েস (বাংলা ও ইংরেজি)',
    desc: 'শুধুমাত্র Gemini 3.8 মাল্টি-কণ্ঠ নাটকীয় অডিও (.wav); একবার শোনা হলে স্থায়ীভাবে সংরক্ষিত থাকে — পরে শুনতে নতুন ক্রেডিট লাগে না',
  },
  {
    value: 'device',
    title: 'ফ্রি ডিভাইস ভয়েস (অফলাইন TTS)',
    desc: 'কোনো API কল ছাড়াই ফোনের নিজস্ব Text-to-Speech ইঞ্জিনে শুনুন',
  },
];

export function SettingsView({
  expressive,
  ambienceEnabled,
  autoAdvance,
  voiceSourcePreference,
  audioLanguage,
  uiLanguage,
  serverGeminiAvailable,
  serverCartesiaAvailable,
  freeApisStatus,
  strings,
  onChangeVoiceSourcePreference,
  onChangeAudioLanguage,
  onChangeUiLanguage,
  onToggleExpressive,
  onToggleAmbience,
  onToggleAutoAdvance,
}: SettingsViewProps) {
  return (
    <section className="space-y-8">
      <div className="border-b border-[#262320] pb-5">
        <h1 className="font-serif text-2xl font-bold text-[#F4F1EA]">
          {strings.settingsTitle}
        </h1>
        <p className="mt-1 text-xs text-[#A8A29E]">{strings.settingsSubtitle}</p>
      </div>

      {/* Active Free Multi-Language APIs Status & Catalog */}
      <div className="border border-[#262320] bg-[#161412] p-5 space-y-4">
        <div className="flex items-start gap-3 text-xs leading-relaxed">
          <CheckCircle2
            className={`mt-0.5 h-5 w-5 shrink-0 ${
              serverGeminiAvailable ||
              serverCartesiaAvailable ||
              (freeApisStatus?.freeApis.tts.length ?? 0) > 1
                ? 'text-[#74C69D]'
                : 'text-[#A8A29E]'
            }`}
          />
          <div className="space-y-1">
            <p className="font-bold text-[#F4F1EA]">
              ফোন স্টোরেজই সার্ভার · ভয়েস API (বাংলা ও ইংরেজি)
            </p>
            <p className="text-[#D6CFC4]">
              {serverGeminiAvailable || serverCartesiaAvailable
                ? `সক্রিয় ইঞ্জিন: ${[
                    serverGeminiAvailable ? 'Gemini 3.8' : null,
                    serverCartesiaAvailable ? 'Cartesia Sonic' : null,
                  ]
                    .filter(Boolean)
                    .join(' + ')}। যে অংশ একবার শোনা হবে তা ফোনের স্থায়ী স্টোরেজে সেভ থাকবে, পরে অফলাইনে শুনতে কোনো ক্রেডিট লাগবে না।`
                : strings.serverStatusDescOffline}
            </p>
            {!serverCartesiaAvailable && (
              <p className="text-[#A8A29E]">
                Cartesia চালু করতে Settings → Secrets-এ{' '}
                <span className="font-mono text-[#F4F1EA]">CARTESIA_API_KEY</span>{' '}
                যুক্ত করুন (কী সম্পূর্ণ সার্ভারে নিরাপদ থাকে)।
              </p>
            )}
          </div>
        </div>

        {freeApisStatus && (
          <div className="grid gap-4 border-t border-[#262320] pt-4 text-xs">
            <div>
              <p className="mb-2 font-semibold text-[#D95D39]">
                ভয়েস / TTS API ({freeApisStatus.freeApis.tts.length}টি সক্রিয়)
              </p>
              <ul className="divide-y divide-[#221F1D] border border-[#262320] bg-[#11100F]">
                {freeApisStatus.freeApis.tts.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-3 py-2"
                  >
                    <span className="font-medium text-[#F4F1EA]">{item.name}</span>
                    <span className="font-mono text-[11px] text-[#74C69D]">
                      {item.tier}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="mb-2 font-semibold text-[#D95D39]">
                অনুবাদ / ডাবিং API ({freeApisStatus.freeApis.translation.length}টি সক্রিয়)
              </p>
              <ul className="divide-y divide-[#221F1D] border border-[#262320] bg-[#11100F]">
                {freeApisStatus.freeApis.translation.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 px-3 py-2"
                  >
                    <span className="font-medium text-[#F4F1EA]">{item.name}</span>
                    <span className="font-mono text-[11px] text-[#74C69D]">
                      {item.tier}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* UI Interface Language Selector */}
      <div className="border border-[#262320] bg-[#161412] p-5">
        <div className="flex items-center gap-2">
          <Languages className="h-4 w-4 text-[#D95D39]" />
          <h2 className="font-serif text-lg font-bold text-[#F4F1EA]">
            {strings.uiLanguageTitle}
          </h2>
        </div>
        <p className="mt-1 text-xs text-[#A8A29E]">{strings.uiLanguageDesc}</p>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {UI_LANGUAGE_OPTIONS.map((opt) => {
            const active = uiLanguage === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => onChangeUiLanguage(opt.code)}
                className={`min-h-[44px] cursor-pointer border px-3 py-2 text-xs font-bold transition-colors ${
                  active
                    ? 'border-[#D95D39] bg-[#D95D39] text-[#11100F]'
                    : 'border-[#262320] bg-[#121110] text-[#F4F1EA] hover:border-[#3E3935]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Multi-Language Audio & Dubbing Selector */}
      <div className="border border-[#262320] bg-[#161412] p-5">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-[#D95D39]" />
          <h2 className="font-serif text-lg font-bold text-[#F4F1EA]">
            {strings.audioLanguageTitle}
          </h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#A8A29E]">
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
                className={`min-h-[48px] cursor-pointer border px-3 py-2 text-left transition-colors ${
                  active
                    ? 'border-[#D95D39] bg-[#221A17]'
                    : 'border-[#262320] bg-[#121110] hover:border-[#3E3935]'
                }`}
              >
                <span
                  className={`block text-xs font-bold ${
                    active ? 'text-[#D95D39]' : 'text-[#F4F1EA]'
                  }`}
                >
                  {opt.nativeLabel}
                </span>
                <span className="block text-[11px] text-[#78716C]">
                  {opt.englishName}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Voice Engine Mode Selector */}
      <div className="border border-[#262320] bg-[#161412] p-5">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-[#D95D39]" />
          <h2 className="font-serif text-lg font-bold text-[#F4F1EA]">
            {strings.voiceEngineTitle}
          </h2>
        </div>

        <div className="mt-4 grid gap-2.5">
          {VOICE_ENGINE_OPTIONS.map((opt) => {
            const active = voiceSourcePreference === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChangeVoiceSourcePreference(opt.value)}
                className={`min-h-[56px] w-full cursor-pointer border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-[#D95D39] bg-[#221A17]'
                    : 'border-[#262320] bg-[#121110] hover:border-[#3E3935]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm font-bold ${
                      active ? 'text-[#D95D39]' : 'text-[#F4F1EA]'
                    }`}
                  >
                    {opt.title}
                  </span>
                  {active && (
                    <span className="text-xs font-semibold text-[#D95D39]">
                      সক্রিয়
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#A8A29E]">
                  {opt.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Audio & Device Preferences */}
      <div className="divide-y divide-[#262320] border border-[#262320] bg-[#161412] px-5">
        <div className="flex items-center justify-between gap-4 py-4">
          <div>
            <p className="text-sm font-semibold text-[#F4F1EA]">
              অডিও নাটক কণ্ঠ মোড (Drama)
            </p>
            <p className="text-xs text-[#A8A29E]">
              চালু থাকলে প্রতিটি চরিত্রে আলাদা কণ্ঠ ও আবেগ ব্যবহৃত হয়
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleExpressive}
            className={`min-h-[40px] cursor-pointer border px-3.5 py-1.5 text-xs font-bold ${
              expressive
                ? 'border-[#D95D39] bg-[#D95D39] text-[#11100F]'
                : 'border-[#2F2B28] text-[#A8A29E]'
            }`}
          >
            {expressive ? 'Drama চালু' : 'Lite'}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-4">
          <div>
            <p className="text-sm font-semibold text-[#F4F1EA]">
              পরিবেশভিত্তিক মিউজিক ও প্রাসঙ্গিক SFX
            </p>
            <p className="text-xs text-[#A8A29E]">
              সাধারণ বর্ণনায় শান্ত আবহ থাকে; প্রয়োজন অনুযায়ী হাঁটার শব্দ, পানির উপর হাঁটা, রাতের ঝিঁঝিঁ পোকা, দরজায় ধাক্কা, পালানোর সময় পেছনে ভয়ংকর হাসি ও বজ্রপাত বাজে
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleAmbience}
            className={`min-h-[40px] cursor-pointer border px-3.5 py-1.5 text-xs font-bold ${
              ambienceEnabled
                ? 'border-[#D95D39] bg-[#D95D39] text-[#11100F]'
                : 'border-[#2F2B28] text-[#A8A29E]'
            }`}
          >
            {ambienceEnabled ? strings.onText : strings.offText}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 py-4">
          <div>
            <p className="text-sm font-semibold text-[#F4F1EA]">
              স্বয়ংক্রিয় পরবর্তী পর্ব
            </p>
            <p className="text-xs text-[#A8A29E]">
              একটি পর্ব শেষ হলে স্বয়ংক্রিয়ভাবে পরের পর্ব চালু হবে
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleAutoAdvance}
            className={`min-h-[40px] cursor-pointer border px-3.5 py-1.5 text-xs font-bold ${
              autoAdvance
                ? 'border-[#D95D39] bg-[#D95D39] text-[#11100F]'
                : 'border-[#2F2B28] text-[#A8A29E]'
            }`}
          >
            {autoAdvance ? strings.onText : strings.offText}
          </button>
        </div>
      </div>
    </section>
  );
}
