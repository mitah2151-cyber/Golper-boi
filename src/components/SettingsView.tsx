import { Capacitor } from '@capacitor/core';
import {
  Check,
  ChevronDown,
  FolderOpen,
  HardDriveUpload,
  Loader2,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Upload,
  Volume2,
} from 'lucide-react';
import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import type { AppStrings } from '../data/i18n';
import {
  AUDIO_LANGUAGE_OPTIONS,
  type AudioLanguageCode,
  UI_LANGUAGE_OPTIONS,
  type UiLanguageCode,
} from '../data/languages';
import type { AudioStory } from '../data/madamTypes';
import type { VoiceSourcePreference } from '../hooks/useAudioDramaPlayer';
import {
  type AutoBackupMetadata,
  disableAutoBackup,
  enableAutoBackupWithPicker,
  formatBackupTimestampBn,
  loadAutoBackupMeta,
  loadAutoBackupMetaAsync,
  pickAndSetAutoBackupFolder,
  restoreFromBackupFiles,
  restoreFromSafFolder,
  runIncrementalAutoBackup,
  subscribeAutoBackupMeta,
} from '../services/autoBackupService';
import { isAndroidSafAvailable } from '../services/safBackupBridge';
import type { ServerFreeApiStatus } from '../services/geminiTtsClient';
import {
  type AudioPolishPrefs,
  loadAudioPolishPrefs,
  type PauseLengthMode,
  saveAudioPolishPrefs,
  type SfxLevelMode,
  subscribeUserLibrary,
} from '../services/userLibraryService';
import {
  formatBengaliDigits,
  GEMINI_CHUNK_CHAR_PRESETS,
  PAUSE_LENGTH_PRESETS,
} from '../services/creditSaver';
import { collectSfxCreditsFromStories } from '../services/sfxDirector';
import { OpenverseSfxPicker } from './OpenverseSfxPicker';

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
  stories?: AudioStory[];
  onRestoreComplete?: () => Promise<void>;
}

const VOICE_ENGINE_OPTIONS: Array<{
  value: VoiceSourcePreference;
  title: string;
}> = [
  { value: 'auto', title: 'Gemini 3.8 → Cartesia → Gemini 2.5 (ডিফল্ট)' },
  { value: 'gemini', title: 'Gemini TTS' },
  { value: 'cartesia', title: 'Cartesia Sonic' },
  { value: 'gemini_25_flash', title: 'Gemini 2.5 Flash' },
  { value: 'gemini_25_pro', title: 'Gemini 2.5 Pro' },
  { value: 'google_free', title: 'Google Free' },
  { value: 'device', title: 'ডিভাইস TTS' },
];

type SettingsSection = 'voice' | 'appearance' | 'playback' | 'backup' | 'about';

function AccordionSection({
  title,
  summary,
  open,
  onToggle,
  children,
}: {
  title: string;
  summary?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-[var(--gb-surface-alt)]/60"
      >
        <span className="gb-text-body font-semibold text-[var(--gb-text)]">
          {title}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {summary && (
            <span className="gb-text-meta text-[var(--gb-text-muted)]">
              {summary}
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-[var(--gb-text-muted)] transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>
      {open && (
        <div className="border-t border-[var(--gb-border)] px-5 py-4">
          {children}
        </div>
      )}
    </div>
  );
}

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
  stories = [],
  onRestoreComplete,
}: SettingsViewProps) {
  // All sections start collapsed by default
  const [openSection, setOpenSection] = useState<SettingsSection | null>(null);
  const [backupMeta, setBackupMeta] = useState<AutoBackupMetadata>(() =>
    loadAutoBackupMeta()
  );
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupStatusText, setBackupStatusText] = useState<string | null>(null);
  const [backupErrorText, setBackupErrorText] = useState<string | null>(null);
  const [restorePanelOpen, setRestorePanelOpen] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreProgressText, setRestoreProgressText] = useState<string | null>(
    null
  );
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreSummary, setRestoreSummary] = useState<string | null>(null);
  const [sfxLibraryOpen, setSfxLibraryOpen] = useState(false);
  const [sfxNoticeText, setSfxNoticeText] = useState<string | null>(null);
  const [polishPrefs, setPolishPrefs] = useState<AudioPolishPrefs>(() =>
    loadAudioPolishPrefs()
  );

  useEffect(() => {
    return subscribeUserLibrary(() => setPolishPrefs(loadAudioPolishPrefs()));
  }, []);

  const updatePolishPref = (patch: Partial<AudioPolishPrefs>) => {
    const next = { ...polishPrefs, ...patch };
    setPolishPrefs(next);
    saveAudioPolishPrefs(next);
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const isNative = Capacitor.isNativePlatform();
  const safAvailable = isAndroidSafAvailable();

  useEffect(() => {
    let active = true;
    void loadAutoBackupMetaAsync().then((meta) => {
      if (active) setBackupMeta(meta);
    });
    const unsub = subscribeAutoBackupMeta((meta) => {
      setBackupMeta(meta);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const toggle = (key: SettingsSection) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  const handleToggleAutoBackup = async () => {
    if (backupBusy) return;
    setBackupStatusText(null);
    setBackupErrorText(null);

    if (backupMeta.enabled) {
      const next = disableAutoBackup();
      setBackupMeta(next);
      return;
    }

    setBackupBusy(true);
    try {
      const res = await enableAutoBackupWithPicker();
      setBackupMeta(res.meta);
      if (res.ok) {
        setBackupStatusText(
          `অটো ব্যাকআপ চালু হয়েছে (${res.meta.folderName ?? 'GolperBoi'})`
        );
      } else {
        setBackupErrorText(
          res.error || 'ফোল্ডার বাছাই না করায় অটো ব্যাকআপ চালু হয়নি।'
        );
      }
    } finally {
      setBackupBusy(false);
    }
  };

  const handleChangeBackupFolder = async () => {
    if (backupBusy) return;
    setBackupStatusText(null);
    setBackupErrorText(null);
    setBackupBusy(true);
    try {
      const res = await pickAndSetAutoBackupFolder(true);
      setBackupMeta(res.meta);
      if (res.ok) {
        setBackupStatusText(
          `ব্যাকআপ ফোল্ডার সেট হয়েছে: ${res.meta.folderName ?? 'GolperBoi'}`
        );
      } else if (res.error) {
        setBackupErrorText(res.error);
      }
    } finally {
      setBackupBusy(false);
    }
  };

  const handleRunBackupNow = async () => {
    if (backupBusy) return;
    setBackupErrorText(null);
    if (!backupMeta.folderUri) {
      await handleChangeBackupFolder();
      return;
    }
    setBackupBusy(true);
    setBackupStatusText('ব্যাকআপ নেওয়া হচ্ছে...');
    try {
      const res = await runIncrementalAutoBackup({
        reason: 'manual_settings',
        forceEvenIfDisabled: true,
      });
      if (res.ok) {
        setBackupStatusText(
          res.addedAudioCount > 0
            ? `নতুন ${res.addedAudioCount}টি অডিওসহ মোট ${res.savedFileCount}টি ফাইল সেভ হয়েছে।`
            : `হালনাগাদ সম্পন্ন (মোট ${res.savedFileCount}টি ফাইল)।`
        );
      } else {
        setBackupStatusText(null);
        setBackupErrorText(res.error || 'ব্যাকআপ সংরক্ষণ করা যায়নি।');
      }
    } finally {
      setBackupBusy(false);
    }
  };

  const handleRestoreFileInput = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setRestoreError(null);
    setRestoreSummary(null);
    setRestoreBusy(true);
    setRestoreProgressText('ব্যাকআপ পড়া হচ্ছে...');
    try {
      const res = await restoreFromBackupFiles(files, (_pct, label) => {
        setRestoreProgressText(label);
      });
      await onRestoreComplete?.();
      setRestoreSummary(
        `${res.restoredStories}টি গল্প, ${res.restoredVoiceLockCharacters}টি গলা লক, ${res.restoredHistoryCount}টি অবস্থান ও ${res.restoredAudioCount}টি অডিও ফিরে এসেছে।`
      );
      setRestoreProgressText(null);
    } catch (err) {
      setRestoreError(
        err instanceof Error ? err.message : 'ব্যাকআপ থেকে ফেরত আনা যায়নি।'
      );
      setRestoreProgressText(null);
    } finally {
      e.target.value = '';
      setRestoreBusy(false);
    }
  };

  const handleRestoreFromSaf = async () => {
    if (restoreBusy) return;
    setRestoreError(null);
    setRestoreSummary(null);
    setRestoreBusy(true);
    setRestoreProgressText('ব্যাকআপ ফোল্ডার পড়া হচ্ছে...');
    try {
      const res = await restoreFromSafFolder({
        onProgress: (_pct, label) => {
          setRestoreProgressText(label);
        },
      });
      await onRestoreComplete?.();
      setRestoreSummary(
        `${res.restoredStories}টি গল্প, ${res.restoredVoiceLockCharacters}টি গলা লক, ${res.restoredHistoryCount}টি অবস্থান ও ${res.restoredAudioCount}টি অডিও ফিরে এসেছে।`
      );
      setRestoreProgressText(null);
    } catch (err) {
      setRestoreError(
        err instanceof Error ? err.message : 'ব্যাকআপ ফোল্ডার পড়া যায়নি।'
      );
      setRestoreProgressText(null);
    } finally {
      setRestoreBusy(false);
    }
  };

  const activeEngineLabel =
    VOICE_ENGINE_OPTIONS.find((o) => o.value === voiceSourcePreference)
      ?.title ?? 'Gemini → Cartesia (ডিফল্ট)';
  const activeAudioLangLabel =
    AUDIO_LANGUAGE_OPTIONS.find((o) => o.code === audioLanguage)?.nativeLabel ??
    'বাংলা';

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <h1 className="gb-text-title font-serif font-bold text-[var(--gb-text)]">
        {strings.settingsTitle}
      </h1>

      <div className="gb-card divide-y divide-[var(--gb-border)] overflow-hidden rounded-2xl">
        {/* 1. Voice Engine */}
        <AccordionSection
          title="ভয়েস ইঞ্জিন"
          summary={activeEngineLabel}
          open={openSection === 'voice'}
          onToggle={() => toggle('voice')}
        >
          <div className="divide-y divide-[var(--gb-border)]">
            {VOICE_ENGINE_OPTIONS.map((opt) => {
              const active = voiceSourcePreference === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeVoiceSourcePreference(opt.value)}
                  className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 py-2 text-left"
                >
                  <span
                    className={`gb-text-body ${
                      active
                        ? 'font-bold text-[var(--gb-accent)]'
                        : 'text-[var(--gb-text)]'
                    }`}
                  >
                    {opt.title}
                  </span>
                  {active && (
                    <Check className="h-4 w-4 shrink-0 text-[var(--gb-accent)]" />
                  )}
                </button>
              );
            })}
          </div>
        </AccordionSection>

        {/* 2. Theme & Language */}
        <AccordionSection
          title="থিম ও ভাষা"
          summary={`${theme === 'dark' ? 'ডার্ক' : 'লাইট'} · ${activeAudioLangLabel}`}
          open={openSection === 'appearance'}
          onToggle={() => toggle('appearance')}
        >
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                className={`gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border font-semibold ${
                  theme === 'dark'
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text)]'
                }`}
              >
                <Moon className="h-4 w-4" />
                <span>ডার্ক</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                className={`gb-text-body gb-btn-press inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl border font-semibold ${
                  theme === 'light'
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text)]'
                }`}
              >
                <Sun className="h-4 w-4" />
                <span>লাইট</span>
              </button>
            </div>

            <div className="space-y-2">
              <p className="gb-text-meta font-semibold text-[var(--gb-text-muted)]">
                {strings.uiLanguageTitle}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {UI_LANGUAGE_OPTIONS.map((opt) => {
                  const active = uiLanguage === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => onChangeUiLanguage(opt.code)}
                      className={`gb-text-body gb-btn-press min-h-[44px] cursor-pointer rounded-xl border font-semibold ${
                        active
                          ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                          : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="gb-text-meta font-semibold text-[var(--gb-text-muted)]">
                {strings.audioLanguageTitle}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {AUDIO_LANGUAGE_OPTIONS.map((opt) => {
                  const active = audioLanguage === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => onChangeAudioLanguage(opt.code)}
                      className={`gb-text-meta gb-btn-press min-h-[44px] cursor-pointer rounded-xl border px-2 font-semibold ${
                        active
                          ? 'border-[var(--gb-accent)] bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                          : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text)]'
                      }`}
                    >
                      {opt.nativeLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </AccordionSection>

        {/* 3. Playback & Sound */}
        <AccordionSection
          title="প্লেব্যাক ও সাউন্ড"
          summary={
            ambienceEnabled
              ? `SFX ${Math.round(ambienceVolume * 100)}%`
              : 'SFX বন্ধ'
          }
          open={openSection === 'playback'}
          onToggle={() => toggle('playback')}
        >
          <div className="divide-y divide-[var(--gb-border)]">
            <div className="flex items-center justify-between gap-3 py-3">
              <span className="gb-text-body text-[var(--gb-text)]">
                কণ্ঠ মোড
              </span>
              <button
                type="button"
                onClick={onToggleExpressive}
                className={`gb-text-meta gb-btn-press min-h-[40px] min-w-[76px] cursor-pointer rounded-xl border px-3 font-bold ${
                  expressive
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                }`}
              >
                {expressive ? 'Drama' : 'Lite'}
              </button>
            </div>

            <div className="space-y-3 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="gb-text-body text-[var(--gb-text)]">
                  সাউন্ড ইফেক্ট (SFX)
                </span>
                <button
                  type="button"
                  onClick={onToggleAmbience}
                  className={`gb-text-meta gb-btn-press min-h-[40px] min-w-[76px] cursor-pointer rounded-xl border px-3 font-bold ${
                    ambienceEnabled
                      ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                      : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                  }`}
                >
                  {ambienceEnabled ? strings.onText : strings.offText}
                </button>
              </div>

              <div className="flex items-center gap-3">
                <input
                  id="settings-ambience-volume"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(ambienceVolume * 100)}
                  disabled={!ambienceEnabled}
                  aria-label="সাউন্ড ইফেক্ট ভলিউম"
                  onChange={(e) =>
                    onChangeAmbienceVolume(Number(e.target.value) / 100)
                  }
                  style={{
                    background: `linear-gradient(to right, var(--gb-accent) ${Math.round(ambienceVolume * 100)}%, var(--gb-border-strong) ${Math.round(ambienceVolume * 100)}%)`,
                  }}
                  className="gb-slider min-w-0 flex-1 cursor-pointer disabled:opacity-40"
                />
                <span className="gb-text-meta w-10 shrink-0 text-right font-semibold text-[var(--gb-text)] tabular-nums">
                  {Math.round(ambienceVolume * 100)}%
                </span>
                <button
                  type="button"
                  onClick={onPreviewAmbience}
                  className="gb-text-meta inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-accent)]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>টেস্ট</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="gb-text-body text-[var(--gb-text)]">
                  SFX মাত্রা
                </p>
                <p className="gb-text-meta text-[var(--gb-text-muted)]">
                  {polishPrefs.sfxLevel === 'off'
                    ? 'কোনো সাউন্ড ইফেক্ট বাজবে না'
                    : polishPrefs.sfxLevel === 'medium'
                      ? 'মাঝারি: প্রতি মিনিটে সর্বোচ্চ ২টি'
                      : 'কম (ডিফল্ট): প্রতি পর্বে সর্বোচ্চ ৫–৮টি'}
                </p>
              </div>
              <div
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-1"
                aria-label="SFX মাত্রা"
              >
                {(
                  [
                    { id: 'off', label: 'বন্ধ' },
                    { id: 'low', label: 'কম' },
                    { id: 'medium', label: 'মাঝারি' },
                  ] as Array<{ id: SfxLevelMode; label: string }>
                ).map((opt) => {
                  const active = polishPrefs.sfxLevel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updatePolishPref({ sfxLevel: opt.id })}
                      className={`gb-text-meta gb-btn-press min-h-[36px] min-w-[52px] cursor-pointer rounded-lg px-2.5 font-bold transition-colors ${
                        active
                          ? 'bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                          : 'text-[var(--gb-text-secondary)] hover:bg-[var(--gb-surface)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="gb-text-body text-[var(--gb-text)]">
                  বিরতির দৈর্ঘ্য
                </p>
                <p className="gb-text-meta text-[var(--gb-text-muted)]">
                  {PAUSE_LENGTH_PRESETS[polishPrefs.pauseLength].summaryBn} (অ্যাপ নিজে নীরবতা বসায়—কোনো ক্রেডিট খরচ হয় না)
                </p>
              </div>
              <div
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-1"
                aria-label="বিরতির দৈর্ঘ্য"
              >
                {(['short', 'normal', 'large'] as PauseLengthMode[]).map((id) => {
                  const preset = PAUSE_LENGTH_PRESETS[id];
                  const active = polishPrefs.pauseLength === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updatePolishPref({ pauseLength: id })}
                      className={`gb-text-meta gb-btn-press min-h-[36px] min-w-[58px] cursor-pointer rounded-lg px-2.5 font-bold transition-colors ${
                        active
                          ? 'bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                          : 'text-[var(--gb-text-secondary)] hover:bg-[var(--gb-surface)]'
                      }`}
                    >
                      {preset.labelBn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="gb-text-body text-[var(--gb-text)]">
                  Gemini মার্জ মোড
                </p>
                <p className="gb-text-meta text-[var(--gb-text-muted)]">
                  {polishPrefs.geminiMergeEnabled
                    ? 'চালু: পাশাপাশি লাইনগুলো মার্জ করে কম রিকোয়েস্টে পাঠাবে (প্রতি লাইনের আবেগ আলাদা থাকবে)'
                    : 'বন্ধ: আগের মতো প্রতিটি লাইন আলাদা রিকোয়েস্টে তৈরি হবে'}
                </p>
              </div>
              <button
                type="button"
                aria-pressed={polishPrefs.geminiMergeEnabled}
                onClick={() =>
                  updatePolishPref({
                    geminiMergeEnabled: !polishPrefs.geminiMergeEnabled,
                  })
                }
                className={`gb-text-meta gb-btn-press min-h-[40px] min-w-[76px] shrink-0 cursor-pointer rounded-xl border px-3 font-bold ${
                  polishPrefs.geminiMergeEnabled
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                }`}
              >
                {polishPrefs.geminiMergeEnabled ? strings.onText : strings.offText}
              </button>
            </div>

            <div
              className={`flex flex-wrap items-center justify-between gap-3 py-3 transition-opacity ${
                polishPrefs.geminiMergeEnabled ? '' : 'opacity-50'
              }`}
            >
              <div className="min-w-0">
                <p className="gb-text-body text-[var(--gb-text)]">
                  Gemini চাঙ্ক আকার (সর্বোচ্চ অক্ষর)
                </p>
                <p className="gb-text-meta text-[var(--gb-text-muted)]">
                  সর্বোচ্চ ২ স্পিকার · ~{formatBengaliDigits(polishPrefs.geminiChunkMaxChars)} অক্ষর (ডিফল্ট ১৫০০; তীব্র আবেগের লাইন নতুন চাঙ্কের শুরুতে থাকবে)
                </p>
              </div>
              <div
                className="inline-flex shrink-0 flex-wrap items-center gap-1 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-1"
                aria-label="Gemini চাঙ্ক আকার"
              >
                {GEMINI_CHUNK_CHAR_PRESETS.map((size) => {
                  const active = polishPrefs.geminiChunkMaxChars === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!polishPrefs.geminiMergeEnabled}
                      aria-pressed={active}
                      onClick={() => updatePolishPref({ geminiChunkMaxChars: size })}
                      className={`gb-text-meta gb-btn-press min-h-[34px] cursor-pointer rounded-lg px-2 font-bold tabular-nums transition-colors disabled:cursor-not-allowed ${
                        active
                          ? 'bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                          : 'text-[var(--gb-text-secondary)] hover:bg-[var(--gb-surface)]'
                      }`}
                    >
                      {formatBengaliDigits(size)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="gb-text-body text-[var(--gb-text)]">
                  Openverse SFX লাইব্রেরি
                </span>
                <button
                  type="button"
                  onClick={() => setSfxLibraryOpen((v) => !v)}
                  className="gb-text-meta gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3 font-semibold text-[var(--gb-accent)]"
                >
                  <span>{sfxLibraryOpen ? 'বন্ধ করুন' : 'সার্চ ও সেট করুন'}</span>
                </button>
              </div>
              {sfxNoticeText && (
                <p className="gb-text-meta text-[var(--gb-success)]">
                  {sfxNoticeText}
                </p>
              )}
              {sfxLibraryOpen && (
                <div className="pt-1">
                  <OpenverseSfxPicker
                    mode="global"
                    onNotice={(msg) => setSfxNoticeText(msg)}
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 py-3">
              <span className="gb-text-body text-[var(--gb-text)]">
                পরের পর্ব অটো-প্লে
              </span>
              <button
                type="button"
                onClick={onToggleAutoAdvance}
                className={`gb-text-meta gb-btn-press min-h-[40px] min-w-[76px] cursor-pointer rounded-xl border px-3 font-bold ${
                  autoAdvance
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                }`}
              >
                {autoAdvance ? strings.onText : strings.offText}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="gb-text-body text-[var(--gb-text)]">
                  ভলিউম সমতা (Gemini ও Cartesia)
                </p>
                <p className="gb-text-meta text-[var(--gb-text-muted)]">
                  নতুন অডিওর আওয়াজ একরকম রাখে
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updatePolishPref({ normalizeVolume: !polishPrefs.normalizeVolume })
                }
                className={`gb-text-meta gb-btn-press min-h-[40px] min-w-[76px] shrink-0 cursor-pointer rounded-xl border px-3 font-bold ${
                  polishPrefs.normalizeVolume
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                }`}
              >
                {polishPrefs.normalizeVolume ? strings.onText : strings.offText}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="gb-text-body text-[var(--gb-text)]">
                  অতিরিক্ত নীরবতা কমানো
                </p>
                <p className="gb-text-meta text-[var(--gb-text-muted)]">
                  দুটি অংশের মাঝের বাড়তি ফাঁকা সময় ছাঁটে
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updatePolishPref({ trimSilence: !polishPrefs.trimSilence })
                }
                className={`gb-text-meta gb-btn-press min-h-[40px] min-w-[76px] shrink-0 cursor-pointer rounded-xl border px-3 font-bold ${
                  polishPrefs.trimSilence
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                }`}
              >
                {polishPrefs.trimSilence ? strings.onText : strings.offText}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="gb-text-body text-[var(--gb-text)]">
                  শুধু Wi-Fi-তে অডিও তৈরি
                </p>
                <p className="gb-text-meta text-[var(--gb-text-muted)]">
                  বন্ধ থাকলে মোবাইল ডাটাতেও অটো তৈরি হবে; চালু করলেও চাইলে ১ ট্যাপে মোবাইল ডাটা দিয়ে চালাতে পারবেন
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updatePolishPref({ wifiOnlyBuild: !polishPrefs.wifiOnlyBuild })
                }
                className={`gb-text-meta gb-btn-press min-h-[40px] min-w-[76px] shrink-0 cursor-pointer rounded-xl border px-3 font-bold ${
                  polishPrefs.wifiOnlyBuild
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                }`}
              >
                {polishPrefs.wifiOnlyBuild ? strings.onText : strings.offText}
              </button>
            </div>
          </div>
        </AccordionSection>

        {/* 4. Automatic Backup & Restore */}
        <AccordionSection
          title="স্বয়ংক্রিয় ব্যাকআপ"
          summary={backupMeta.enabled ? 'চালু' : 'বন্ধ'}
          open={openSection === 'backup'}
          onToggle={() => toggle('backup')}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="gb-text-body text-[var(--gb-text)]">
                অটো ব্যাকআপ (GolperBoi ফোল্ডার)
              </span>
              <button
                type="button"
                disabled={backupBusy}
                onClick={() => void handleToggleAutoBackup()}
                className={`gb-text-meta gb-btn-press min-h-[40px] min-w-[76px] cursor-pointer rounded-xl border px-3 font-bold disabled:opacity-50 ${
                  backupMeta.enabled
                    ? 'border-[var(--gb-accent)] bg-[var(--gb-accent)] text-[var(--gb-accent-fg)]'
                    : 'border-[var(--gb-border)] bg-[var(--gb-surface-alt)] text-[var(--gb-text-secondary)]'
                }`}
              >
                {backupMeta.enabled ? strings.onText : strings.offText}
              </button>
            </div>

            <div className="space-y-1 border-t border-[var(--gb-border)] pt-3">
              <p className="gb-text-meta text-[var(--gb-text-secondary)]">
                শেষ ব্যাকআপ: {formatBackupTimestampBn(backupMeta.lastBackupAt)}
              </p>
              <p className="gb-text-meta break-words text-[var(--gb-text-secondary)]">
                ফোল্ডার: {backupMeta.folderName ?? 'এখনো বাছাই করা হয়নি'}
              </p>
              <p className="gb-text-meta text-[var(--gb-text-secondary)]">
                সেভ হওয়া ফাইল: {backupMeta.lastSavedFileCount}টি
              </p>
              {(backupErrorText || backupMeta.lastError) && (
                <p className="gb-text-meta text-[var(--gb-danger)]">
                  ব্যর্থ: {backupErrorText || backupMeta.lastError}
                </p>
              )}
              {backupStatusText && !backupErrorText && (
                <p className="gb-text-meta text-[var(--gb-success)]">
                  {backupStatusText}
                </p>
              )}
              {!isNative && (
                <p className="gb-text-meta text-[var(--gb-text-muted)]">
                  ফোল্ডার অটো ব্যাকআপ (SAF) Android অ্যাপে চলে। ওয়েবে স্টোরেজ ট্যাব থেকে ZIP ব্যাকআপ নিন।
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={backupBusy || restoreBusy}
                onClick={() => void handleRunBackupNow()}
                className="gb-text-meta gb-btn-press inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3.5 font-semibold text-[var(--gb-text)] disabled:opacity-50"
              >
                {backupBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <HardDriveUpload className="h-4 w-4" />
                )}
                <span>এখনই ব্যাকআপ</span>
              </button>

              <button
                type="button"
                disabled={backupBusy || restoreBusy}
                onClick={() => void handleChangeBackupFolder()}
                className="gb-text-meta gb-btn-press inline-flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-3.5 font-semibold text-[var(--gb-text)] disabled:opacity-50"
              >
                <FolderOpen className="h-4 w-4 text-[var(--gb-accent)]" />
                <span>{backupMeta.folderUri ? 'ফোল্ডার বদলান' : 'ফোল্ডার বাছুন'}</span>
              </button>

              <button
                type="button"
                disabled={restoreBusy}
                onClick={() => {
                  setRestorePanelOpen((v) => !v);
                  setRestoreError(null);
                }}
                className="gb-text-meta gb-btn-press inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-3.5 font-bold text-[var(--gb-accent-fg)] disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
                <span>ব্যাকআপ থেকে ফেরত আনো</span>
              </button>
            </div>

            {restorePanelOpen && (
              <div className="space-y-2.5 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-3.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.zip,application/json,application/zip"
                  onChange={(e) => void handleRestoreFileInput(e)}
                  className="hidden"
                />
                <input
                  ref={folderInputRef}
                  type="file"
                  multiple
                  {...({
                    webkitdirectory: '',
                    directory: '',
                  } as Record<string, string>)}
                  onChange={(e) => void handleRestoreFileInput(e)}
                  className="hidden"
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={restoreBusy}
                    onClick={() => fileInputRef.current?.click()}
                    className="gb-text-meta gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-3 font-semibold text-[var(--gb-text)] disabled:opacity-50"
                  >
                    <Upload className="h-4 w-4 text-[var(--gb-accent)]" />
                    <span>ফাইল বাছুন</span>
                  </button>
                  <button
                    type="button"
                    disabled={restoreBusy}
                    onClick={() => folderInputRef.current?.click()}
                    className="gb-text-meta gb-btn-press inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-3 font-semibold text-[var(--gb-text)] disabled:opacity-50"
                  >
                    <FolderOpen className="h-4 w-4 text-[var(--gb-accent)]" />
                    <span>ফোল্ডার বাছুন</span>
                  </button>
                </div>

                {safAvailable && (
                  <button
                    type="button"
                    disabled={restoreBusy}
                    onClick={() => void handleRestoreFromSaf()}
                    className="gb-text-meta gb-btn-press inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-3 font-semibold text-[var(--gb-text-secondary)] disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>ফোল্ডার থেকে রিস্টোর (SAF)</span>
                  </button>
                )}
              </div>
            )}

            {restoreProgressText && (
              <p className="gb-text-meta flex items-center gap-2 text-[var(--gb-text-secondary)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--gb-accent)]" />
                <span>{restoreProgressText}</span>
              </p>
            )}
            {restoreError && (
              <p className="gb-text-meta text-[var(--gb-danger)]">
                {restoreError}
              </p>
            )}
            {restoreSummary && (
              <p className="gb-text-meta text-[var(--gb-success)]">
                {restoreSummary}
              </p>
            )}
          </div>
        </AccordionSection>

        {/* 5. About the App — ALL technical/engine/model/API/cache details */}
        <AccordionSection
          title="অ্যাপ সম্পর্কে"
          open={openSection === 'about'}
          onToggle={() => toggle('about')}
        >
          <div className="space-y-4">
            <div className="space-y-1.5">
              <p className="gb-text-body font-semibold text-[var(--gb-text)]">
                ইঞ্জিন ক্রম ও ক্যাশ নীতি
              </p>
              <p className="gb-text-meta text-[var(--gb-text-secondary)]">
                ডিফল্ট ক্রম:{' '}
                {[
                  serverGeminiAvailable ? 'Gemini 3.8' : null,
                  serverCartesiaAvailable ? 'Cartesia Sonic' : null,
                  serverGeminiAvailable ? 'Gemini 2.5' : null,
                ]
                  .filter(Boolean)
                  .join(' → ') || 'কোনো সার্ভার ইঞ্জিন পাওয়া যায়নি'}
                । শুধু Gemini 3.8, Cartesia Sonic এবং Gemini 2.5 অডিও সংরক্ষিত হয় এবং
                অফলাইনে চলে।
              </p>
            </div>

            {freeApisStatus && (
              <div className="space-y-4 border-t border-[var(--gb-border)] pt-4">
                {freeApisStatus.providers &&
                  freeApisStatus.providers.length > 0 && (
                    <div className="space-y-2">
                      <p className="gb-text-meta font-semibold text-[var(--gb-accent)]">
                        প্রোভাইডার ({freeApisStatus.providers.length})
                      </p>
                      <div className="divide-y divide-[var(--gb-border)] overflow-hidden rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]">
                        {freeApisStatus.providers.map((prov) => (
                          <div key={prov.id} className="px-3 py-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="gb-text-meta font-bold text-[var(--gb-text)]">
                                {prov.name}
                              </span>
                              <span className="gb-text-meta text-[var(--gb-text-muted)]">
                                {prov.offlineStorage ? 'অফলাইন' : 'অনলাইন'}
                              </span>
                            </div>
                            <p className="gb-text-meta mt-0.5 font-mono text-[var(--gb-text-muted)]">
                              {prov.model} · {prov.language}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                <div className="space-y-2">
                  <p className="gb-text-meta font-semibold text-[var(--gb-accent)]">
                    TTS API ({freeApisStatus.freeApis.tts.length})
                  </p>
                  <ul className="divide-y divide-[var(--gb-border)] overflow-hidden rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]">
                    {freeApisStatus.freeApis.tts.map((item) => (
                      <li
                        key={item.id}
                        className="gb-text-meta flex items-center justify-between gap-2 px-3 py-2"
                      >
                        <span className="text-[var(--gb-text)]">
                          {item.name}
                        </span>
                        <span className="font-mono text-[var(--gb-success)]">
                          {item.tier}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <p className="gb-text-meta font-semibold text-[var(--gb-accent)]">
                    অনুবাদ API ({freeApisStatus.freeApis.translation.length})
                  </p>
                  <ul className="divide-y divide-[var(--gb-border)] overflow-hidden rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]">
                    {freeApisStatus.freeApis.translation.map((item) => (
                      <li
                        key={item.id}
                        className="gb-text-meta flex items-center justify-between gap-2 px-3 py-2"
                      >
                        <span className="text-[var(--gb-text)]">
                          {item.name}
                        </span>
                        <span className="font-mono text-[var(--gb-success)]">
                          {item.tier}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
            {/* SFX Creator Credits */}
            <div className="space-y-2 border-t border-[var(--gb-border)] pt-4">
              <p className="gb-text-body font-semibold text-[var(--gb-text)]">
                ব্যবহৃত SFX ক্রেডিট (Openverse)
              </p>
              {(() => {
                const credits = collectSfxCreditsFromStories(stories);
                if (credits.length === 0) {
                  return (
                    <p className="gb-text-meta text-[var(--gb-text-muted)]">
                      এখনো কোনো গল্পে Openverse SFX যুক্ত করা হয়নি। যুক্ত করলে এখানে স্রষ্টার নাম ও লাইসেন্স দেখাবে।
                    </p>
                  );
                }
                return (
                  <ul className="divide-y divide-[var(--gb-border)] overflow-hidden rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]">
                    {credits.map((entry) => (
                      <li key={entry.id} className="space-y-0.5 px-3 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="gb-text-meta truncate font-bold text-[var(--gb-text)]">
                            {entry.title}
                          </span>
                          <span className="gb-text-meta shrink-0 font-mono text-[var(--gb-accent)]">
                            {entry.license}
                          </span>
                        </div>
                        <p className="gb-text-meta text-[var(--gb-text-secondary)]">
                          স্রষ্টা: {entry.creator}
                        </p>
                        <p className="gb-text-meta truncate text-[var(--gb-text-muted)]">
                          গল্প: {entry.storyTitles.join(', ')}
                        </p>
                      </li>
                    ))}
                  </ul>
                );
              })()}
            </div>
          </div>
        </AccordionSection>
      </div>
    </section>
  );
}
