import { createContext, useContext } from 'react';
import type { UiLanguageCode } from './languages';

export const UiLanguageContext = createContext<UiLanguageCode>('bn');

export function useUiLanguage(): UiLanguageCode {
  return useContext(UiLanguageContext);
}

export function useUiText() {
  const uiLanguage = useContext(UiLanguageContext);
  const isEn = uiLanguage === 'en';
  const t = (bn: string, en: string): string => (isEn ? en : bn);
  const fmtNum = (n: number): string => {
    const s = String(n);
    if (isEn) return s;
    const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    return s.replace(/[0-9]/g, (d) => bnDigits[Number(d)] ?? d);
  };
  return {
    uiLanguage,
    isEn,
    t,
    fmtNum,
    strings: getAppStrings(uiLanguage),
  };
}

export interface AppStrings {
  appName: string;
  navPlayer: string;
  navLibrary: string;
  navBackup: string;
  navSettings: string;
  serverApiReady: string;
  userKeyActive: string;
  defaultKeyActive: string;
  deviceVoiceActive: string;
  offlineLabel: string;
  loadingLibrary: string;
  storiesHeader: string;
  addStory: string;
  episodesUnit: string;
  episodeWord: string;
  partWord: string;
  offlineSaved: string;
  deviceVoiceBadge: string;
  serverGeminiBadge: string;
  voiceLanguageLabel: string;
  dubbingNoticePrefix: string;
  playlistTitle: string;
  tracksUnit: string;
  speedLabel: string;
  ambienceLabel: string;
  nextEpisodeLabel: string;
  voiceModeLabel: string;
  onText: string;
  offText: string;
  autoNextOn: string;
  singleEpisode: string;
  playWithDeviceTts: string;
  openSettingsKey: string;
  prevPart: string;
  nextPart: string;
  settingsTitle: string;
  settingsSubtitle: string;
  uiLanguageTitle: string;
  uiLanguageDesc: string;
  audioLanguageTitle: string;
  audioLanguageDesc: string;
  voiceEngineTitle: string;
  serverStatusTitle: string;
  serverStatusDescReady: string;
  serverStatusDescOffline: string;
  libraryTitle: string;
  listenBtn: string;
  scriptBtn: string;
  copyHtmlBtn: string;
  copiedBtn: string;
  editBtn: string;
  deleteBtn: string;
  backupTitle: string;
  backupSubtitle: string;
}

const BN_STRINGS: AppStrings = {
  appName: 'Golper Boi',
  navPlayer: 'প্লেয়ার',
  navLibrary: 'গল্পসমূহ',
  navBackup: 'স্টোরেজ',
  navSettings: 'সেটিংস',
  serverApiReady: 'Gemini API সক্রিয়',
  userKeyActive: 'ব্যক্তিগত Key',
  defaultKeyActive: 'ডিফল্ট ফ্রি Key',
  deviceVoiceActive: 'ফ্রি ডিভাইস ভয়েস',
  offlineLabel: 'ফোন স্টোরেজ',
  loadingLibrary: 'ফোনের লোকাল লাইব্রেরি চালু হচ্ছে...',
  storiesHeader: 'চলমান গল্প',
  addStory: 'গল্প যোগ করুন',
  episodesUnit: 'পর্ব',
  episodeWord: 'পর্ব',
  partWord: 'অংশ',
  offlineSaved: 'অফলাইনে সংরক্ষিত',
  deviceVoiceBadge: 'ফ্রি ডিভাইস ভয়েস',
  serverGeminiBadge: 'Gemini ভয়েস',
  voiceLanguageLabel: 'অডিও ভাষা',
  dubbingNoticePrefix: 'অনুবাদিত ভয়েস:',
  playlistTitle: 'পর্ব তালিকা',
  tracksUnit: 'টি ট্র্যাক',
  speedLabel: 'গতি',
  ambienceLabel: 'সাউন্ড ইফেক্ট',
  nextEpisodeLabel: 'পরের পর্ব',
  voiceModeLabel: 'ভয়েস মোড',
  onText: 'চালু',
  offText: 'বন্ধ',
  autoNextOn: 'অটো চালু',
  singleEpisode: 'একটি পর্ব',
  playWithDeviceTts: 'ফ্রি ডিভাইস ভয়েসে শুনুন',
  openSettingsKey: 'সেটিংস / ভয়েস',
  prevPart: 'আগের অংশ',
  nextPart: 'পরের অংশ',
  settingsTitle: 'সেটিংস ও ভাষা (বাংলা / English)',
  settingsSubtitle:
    'সার্ভার Gemini API, বাংলা ও ইংরেজি অডিও ভাষা এবং অফলাইন স্টোরেজ নিয়ন্ত্রণ করুন',
  uiLanguageTitle: 'অ্যাপের ভাষা (Interface Language)',
  uiLanguageDesc: 'বাংলা অথবা English — তাৎক্ষণিক পরিবর্তন করুন',
  audioLanguageTitle: 'অডিও ভাষা (বাংলা / English)',
  audioLanguageDesc:
    'অটো থাকলে গল্পের মূল ভাষায় শোনা যায়; বাংলা বা English বেছে নিলে স্বয়ংক্রিয়ভাবে অনুবাদ ও ডাবিং হয়ে সংরক্ষণ হয়',
  voiceEngineTitle: 'ভয়েস ইঞ্জিন নির্বাচন',
  serverStatusTitle: 'সার্ভার Gemini TTS ও অনুবাদ API',
  serverStatusDescReady:
    'শুরুর পূর্ণাঙ্গ সার্ভার Gemini API (/api/tts-scene ও /api/translate-scene) সক্রিয় আছে — আলাদা কোনো API Key লাগবে না।',
  serverStatusDescOffline:
    'সার্ভার সংযোগ এই মুহূর্তে পাওয়া যাচ্ছে না; আগে থেকে সংরক্ষিত অফলাইন অডিও বা ফ্রি ডিভাইস ভয়েস ব্যবহার করা যাবে।',
  libraryTitle: 'গল্প লাইব্রেরি',
  listenBtn: 'শুনুন',
  scriptBtn: 'স্ক্রিপ্ট',
  copyHtmlBtn: 'HTML কপি',
  copiedBtn: 'কপি হয়েছে',
  editBtn: 'সম্পাদনা',
  deleteBtn: 'মুছুন',
  backupTitle: 'ফোন স্টোরেজ, ডাউনলোড ও ব্যাকআপ',
  backupSubtitle:
    'ফোনের স্টোরেজই আপনার অডিও সার্ভার — একবার শোনা বা ডাউনলোড করা প্রতিটি .wav/.mp3 অডিও স্থায়ীভাবে ফোনেই সংরক্ষিত থাকে (কোনো PC লাগে না)',
};

const EN_STRINGS: AppStrings = {
  appName: 'Golper Boi',
  navPlayer: 'Player',
  navLibrary: 'Stories',
  navBackup: 'Storage',
  navSettings: 'Settings',
  serverApiReady: 'Gemini API Active',
  userKeyActive: 'Personal Key',
  defaultKeyActive: 'Default Free Key',
  deviceVoiceActive: 'Free Device Voice',
  offlineLabel: 'Phone Storage',
  loadingLibrary: 'Loading phone library...',
  storiesHeader: 'Stories',
  addStory: 'Add Story',
  episodesUnit: 'episodes',
  episodeWord: 'Ep',
  partWord: 'Part',
  offlineSaved: 'Saved offline',
  deviceVoiceBadge: 'Free Device Voice',
  serverGeminiBadge: 'Gemini Voice',
  voiceLanguageLabel: 'Audio Language',
  dubbingNoticePrefix: 'Dubbed voice:',
  playlistTitle: 'Episode Playlist',
  tracksUnit: ' tracks',
  speedLabel: 'Speed',
  ambienceLabel: 'Sound Effects',
  nextEpisodeLabel: 'Auto Next',
  voiceModeLabel: 'Voice Mode',
  onText: 'On',
  offText: 'Off',
  autoNextOn: 'Auto On',
  singleEpisode: 'Single Ep',
  playWithDeviceTts: 'Play with Device Voice',
  openSettingsKey: 'Settings / Voice',
  prevPart: 'Prev Part',
  nextPart: 'Next Part',
  settingsTitle: 'Settings & Language',
  settingsSubtitle:
    'Control built-in Gemini API, Bengali & English audio dubbing, and offline storage',
  uiLanguageTitle: 'Interface Language',
  uiLanguageDesc: 'Switch between বাংলা and English immediately',
  audioLanguageTitle: 'Audio Language',
  audioLanguageDesc:
    'Auto keeps the original story language; selecting Bengali or English translates, dubs, and saves offline automatically',
  voiceEngineTitle: 'Voice Engine Mode',
  serverStatusTitle: 'Server Gemini TTS & Translation API',
  serverStatusDescReady:
    'Built-in server Gemini API (/api/tts-scene & /api/translate-scene) is active with persistent audio caching — once played, replays use 0 credits.',
  serverStatusDescOffline:
    'Server connection is unavailable right now; saved offline audio and built-in Device TTS remain available.',
  libraryTitle: 'Story Library',
  listenBtn: 'Listen',
  scriptBtn: 'Script',
  copyHtmlBtn: 'Copy HTML',
  copiedBtn: 'Copied',
  editBtn: 'Edit',
  deleteBtn: 'Delete',
  backupTitle: 'Phone Storage, Downloads & Backup',
  backupSubtitle:
    'Your phone storage is the audio server — every played or downloaded clip stays permanently on-device with no PC required',
};

const DICTIONARIES: Record<UiLanguageCode, AppStrings> = {
  bn: BN_STRINGS,
  en: EN_STRINGS,
};

export function getAppStrings(lang: UiLanguageCode): AppStrings {
  return DICTIONARIES[lang] ?? BN_STRINGS;
}
