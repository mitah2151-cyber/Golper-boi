export type UiLanguageCode = 'bn' | 'en';

export type AudioLanguageCode = 'auto' | 'bn-BD' | 'en-US';

export interface AudioLanguageOption {
  code: AudioLanguageCode;
  nativeLabel: string;
  englishName: string;
  shortLabel: string;
  iso2: string;
}

export const AUDIO_LANGUAGE_OPTIONS: AudioLanguageOption[] = [
  {
    code: 'auto',
    nativeLabel: 'অটো (মূল ভাষা)',
    englishName: 'Original Story Language',
    shortLabel: 'Auto',
    iso2: 'auto',
  },
  {
    code: 'bn-BD',
    nativeLabel: 'বাংলা (Bengali)',
    englishName: 'Bengali (Bangladesh)',
    shortLabel: 'বাংলা',
    iso2: 'bn',
  },
  {
    code: 'en-US',
    nativeLabel: 'English',
    englishName: 'English',
    shortLabel: 'EN',
    iso2: 'en',
  },
];

export const UI_LANGUAGE_OPTIONS: Array<{
  code: UiLanguageCode;
  label: string;
}> = [
  { code: 'bn', label: 'বাংলা' },
  { code: 'en', label: 'English' },
];

export function detectTextLanguageCode(
  sampleText: string
): Exclude<AudioLanguageCode, 'auto'> {
  const text = sampleText.slice(0, 600);
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-BD';
  return 'en-US';
}

export function getAudioLanguageOption(
  code: AudioLanguageCode
): AudioLanguageOption {
  return (
    AUDIO_LANGUAGE_OPTIONS.find((opt) => opt.code === code) ??
    AUDIO_LANGUAGE_OPTIONS[0]
  );
}
