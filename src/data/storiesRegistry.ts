import {
  ALL_SCRIPT_CUES,
  EPISODES_META,
  VOICE_CAST,
} from './madamScript';
import type {
  AmbienceKind,
  AudioStory,
  PrebuiltVoiceName,
  ScriptCharacterDirection,
  ScriptCue,
  SpeakerGender,
  StoryTrack,
  VoiceCastProfile,
} from './madamTypes';
import {
  EK_MUTHO_BHALOBASHA_STORY,
  EK_MUTHO_BHALOBASHA_VOICE_CAST,
} from './ekMuthoBhalobashaStory';
import {
  NOKUL_STORY,
  NOKUL_VOICE_CAST,
} from './nokulStory';
import {
  OSHORIRI_STORY,
  OSHORIRI_VOICE_CAST,
} from './oshoririStory';
import {
  PETNIR_JAMAI_STORY,
  PETNIR_JAMAI_VOICE_CAST,
} from './petnirJamaiStory';
import {
  SOLAIMANER_PORA_STORY,
  SOLAIMANER_PORA_VOICE_CAST,
} from './solaimanerPoraStory';
import {
  HAWAI_MITHAI_STORIES,
  HAWAI_MITHAI_VOICE_CAST,
} from './hawaiMithaiStories';
import {
  HIMU_DHRUBOTARA_STORY,
  HIMU_DHRUBOTARA_VOICE_CAST,
} from './himuDhrubotaraStory';

function estimateTrackSeconds(cues: ScriptCue[]): number {
  const totalChars = cues.reduce((sum, c) => sum + c.text.length, 0);
  // Average Bengali TTS speaking pace ~13.5 chars/sec plus scene pauses
  return Math.max(25, Math.round(totalChars / 13.5 + cues.length * 0.4));
}

export const MADAM_STORY: AudioStory = {
  id: 'story-madam',
  title: 'ম্যাডাম',
  author: 'ইমরান হোসেন ইমু',
  subtitle: '১১ পর্বের অডিও ড্রামা',
  defaultVoice: 'Puck',
  isBuiltIn: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  tracks: EPISODES_META.map((ep) => {
    const epCues = ALL_SCRIPT_CUES.filter((c) => c.episode === ep.number);
    return {
      id: `madam-ep-${ep.number.toString().padStart(2, '0')}`,
      number: ep.number,
      title: ep.titleBn,
      subtitle: ep.setting,
      ambience: ep.ambience,
      estimatedSeconds: estimateTrackSeconds(epCues),
      cues: epCues,
    };
  }),
};

export const BUILTIN_STORIES: AudioStory[] = [
  MADAM_STORY,
  HIMU_DHRUBOTARA_STORY,
  PETNIR_JAMAI_STORY,
  EK_MUTHO_BHALOBASHA_STORY,
  OSHORIRI_STORY,
  NOKUL_STORY,
  SOLAIMANER_PORA_STORY,
  ...HAWAI_MITHAI_STORIES,
];

const ALL_KNOWN_VOICE_CAST = [
  ...VOICE_CAST,
  ...HIMU_DHRUBOTARA_VOICE_CAST,
  ...PETNIR_JAMAI_VOICE_CAST,
  ...EK_MUTHO_BHALOBASHA_VOICE_CAST,
  ...OSHORIRI_VOICE_CAST,
  ...NOKUL_VOICE_CAST,
  ...SOLAIMANER_PORA_VOICE_CAST,
  ...HAWAI_MITHAI_VOICE_CAST,
];

const STORY_VOICE_CAST_MAP: Record<string, VoiceCastProfile[]> = {
  [MADAM_STORY.id]: VOICE_CAST,
  [HIMU_DHRUBOTARA_STORY.id]: HIMU_DHRUBOTARA_VOICE_CAST,
  [PETNIR_JAMAI_STORY.id]: PETNIR_JAMAI_VOICE_CAST,
  [EK_MUTHO_BHALOBASHA_STORY.id]: EK_MUTHO_BHALOBASHA_VOICE_CAST,
  [OSHORIRI_STORY.id]: OSHORIRI_VOICE_CAST,
  [NOKUL_STORY.id]: NOKUL_VOICE_CAST,
  [SOLAIMANER_PORA_STORY.id]: SOLAIMANER_PORA_VOICE_CAST,
};
for (const hmStory of HAWAI_MITHAI_STORIES) {
  STORY_VOICE_CAST_MAP[hmStory.id] = HAWAI_MITHAI_VOICE_CAST;
}

/**
 * Generic role/narrator speaker labels that appear across multiple unrelated
 * stories with DIFFERENT genders (e.g. "বর্ণনা" is female in এক মুঠো ভালোবাসা
 * but male in সোলায়মানের পোড়া). Never resolve these from another story's cast.
 */
const GENERIC_SPEAKER_KEYS = new Set<string>(
  [
    'বর্ণনা',
    'বর্ণনাকারী',
    'প্রধান বর্ণনাকারী',
    'কথক',
    'কথক (নারী)',
    'কথক (পুরুষ)',
    'ন্যারেটর',
    'narrator',
    'নায়ক',
    'নায়ক',
    'নায়িকা',
    'নায়িকা',
    'মেসেজ',
    'স্ট্যাটাস',
    'বস',
    'ছেলে',
    'মেয়ে',
    'মেয়ে',
    'মেয়ে ১',
    'মেয়ে ১',
    'মেয়ে ২',
    'মেয়ে ২',
    'মেয়ে ৩',
    'মেয়ে ৩',
    'বন্ধু',
    'লোকটা',
    'লোকটি',
    'গ্রামের মানুষ',
    'জামাই',
    'শ্বশুর',
    'শাশুড়ি',
    'শাশুড়ি',
    'মা',
    'বাবা',
    'বোন',
    'ভাই',
    'বউ',
    'স্ত্রী',
    'স্বামী',
  ].map((s) => normalizeBengaliText(s).toLowerCase())
);

const ALL_UNIQUE_KNOWN_VOICE_CAST = ALL_KNOWN_VOICE_CAST.filter(
  (v) => !GENERIC_SPEAKER_KEYS.has(normalizeBengaliText(v.speaker).toLowerCase())
);

export function isFemaleVoiceName(voice: PrebuiltVoiceName): boolean {
  return voice === 'Kore' || voice === 'Zephyr';
}

const FEMALE_ROLE_SUFFIX_KEYWORDS = [
  'মা',
  'আম্মু',
  'আম্মা',
  'বোন',
  'ছোটবোন',
  'বড়বোন',
  'বড়বোন',
  'আপু',
  'আপা',
  'দিদি',
  'বৌদি',
  'স্ত্রী',
  'বউ',
  'বউমা',
  'পুত্রবধূ',
  'বধূ',
  'ভাবী',
  'ভাবি',
  'নানী',
  'নানি',
  'দাদী',
  'দাদি',
  'খালা',
  'খালাম্মা',
  'ফুফু',
  'মামী',
  'মামি',
  'কাকি',
  'কন্যা',
  'মেয়ে',
  'মেয়ে',
  'শাশুড়ি',
  'শাশুড়ি',
  'ননদ',
  'ভাগ্নি',
  'ভাইজি',
  'নাতনি',
  'ভাতিজি',
  'বান্ধবী',
  'প্রেমিকা',
  'ম্যাডাম',
  'মিস',
  'আন্টি',
  'বুয়া',
  'বুয়া',
  'mother',
  'mom',
  'sister',
  'wife',
  'daughter',
  'girlfriend',
  'madam',
  'aunt',
];

const MALE_ROLE_SUFFIX_KEYWORDS = [
  'বাবা',
  'আব্বু',
  'আব্বা',
  'পিতা',
  'শ্বশুর',
  'ভাই',
  'দাদা',
  'নানা',
  'চাচা',
  'মামা',
  'খালু',
  'ফুপা',
  'কাকা',
  'স্বামী',
  'বর',
  'জামাই',
  'পুত্র',
  'ছেলে',
  'মিয়া',
  'মিঞা',
  'প্রহরী',
  'স্যার',
  'পুরুষ',
  'নায়ক',
  'বন্ধু',
  'হোটেলবয়',
  'father',
  'dad',
  'brother',
  'husband',
  'son',
  'boy',
  'man',
  'male',
  'sir',
  'guard',
  'boyfriend',
];

const FEMALE_EXACT_TOKENS = new Set<string>(
  [
    'মা',
    'বউ',
    'বৌ',
    'মৌ',
    'জা',
    'ঝি',
    'ইরা',
    'তমা',
    'রমা',
    'দিয়া',
    'দিয়া',
    'রিয়া',
    'রিয়া',
    'পিউ',
    'ডলি',
    'পলি',
    'জলি',
    'ববি',
    'রুবি',
    'রোজ',
    'রোজি',
    'রোজী',
    'মিস',
    'রানি',
    'রানী',
    'পরি',
    'পরী',
    'কনে',
    'তুলি',
    'লিজা',
    'হৃদি',
    'নাবিলা',
    'কুলসুম',
    'আইনা',
    'সুমু',
    'জয়া',
    'জয়া',
    'লতা',
    'আশা',
    'আলো',
    'মিনা',
    'রিনা',
    'বিনা',
    'লিনা',
    'নীলা',
    'মিম',
    'রিমা',
    'রীমা',
    'রুমা',
    'শিমু',
    'নিপা',
    'শিলা',
    'সীমা',
    'লুনা',
    'মিলি',
    'সুমি',
    'পপি',
    'ঝুমা',
    'আপু',
    'আপা',
    'বোন',
    'দিদি',
    'মায়া',
    'মায়া',
    'ছায়া',
    'ছায়া',
    'রূপা',
    'রুপা',
    'মহিলা',
    'নারী',
    'মেয়ে',
    'মেয়ে',
    'খালা',
    'ফুফু',
    'মামি',
    'মামী',
    'কাকি',
    'দাদি',
    'দাদী',
    'নানি',
    'নানী',
    'ভাবি',
    'ভাবী',
    'বধূ',
    'ননদ',
    'শালী',
    'সালি',
    'বুড়ি',
    'বুড়ি',
    'বুয়া',
    'বুয়া',
    'মিসেস',
    'mom',
    'mum',
    'mama',
    'aunt',
    'girl',
    'lady',
    'miss',
    'mrs',
    'ms',
    'she',
    'her',
    'wife',
    'queen',
    'maid',
    'bride',
  ].map((s) => normalizeBengaliText(s).toLowerCase())
);

const MALE_EXACT_TOKENS = new Set<string>(
  [
    'বর',
    'ছেলে',
    'ভাই',
    'বাবা',
    'মামা',
    'চাচা',
    'কাকা',
    'নানা',
    'দাদা',
    'খালু',
    'ফুপা',
    'ইমু',
    'হিমু',
    'হিমালয়',
    'হিমালয়',
    'ওসি',
    'দারোগা',
    'সিপাই',
    'তপু',
    'তুহিন',
    'আবীর',
    'আবির',
    'বস',
    'বয়',
    'বয়',
    'স্যার',
    'রাজা',
    'রানা',
    'জামাই',
    'ইমাম',
    'রহমান',
    'সালমান',
    'ওসমান',
    'আমান',
    'জামান',
    'কামাল',
    'জামাল',
    'মানিক',
    'মামুন',
    'সুলাইমান',
    'সোলায়মান',
    'সোলায়মান',
    'রহিম',
    'করিম',
    'হাবিব',
    'বিষ্ণু',
    'নকুল',
    'তালহা',
    'জাবির',
    'ইয়াসির',
    'ইয়াসির',
    'নাসির',
    'হাসান',
    'হোসেন',
    'আরিফ',
    'সাকিব',
    'রাকিব',
    'তামিম',
    'সজীব',
    'রাজীব',
    'নাবিল',
    'তানভীর',
    'তানভির',
    'ফাহিম',
    'নাহিদ',
    'জাহিদ',
    'রাশেদ',
    'খালেদ',
    'মাসুদ',
    'শরিফ',
    'তারেক',
    'ফারুক',
    'কবির',
    'সজল',
    'সুমন',
    'রিমন',
    'ইমন',
    'শুভ',
    'অনিক',
    'তৌহিদ',
    'সাগর',
    'আকাশ',
    'সোহেল',
    'রুবেল',
    'জুয়েল',
    'জুয়েল',
    'রাসেল',
    'বাবু',
    'খোকা',
    'দাদু',
    'নানু',
    'কাকু',
    'মামু',
    'man',
    'men',
    'boy',
    'guy',
    'mr',
    'sir',
    'dad',
    'son',
    'he',
    'him',
    'his',
    'king',
    'hero',
    'boss',
    'uncle',
  ].map((s) => normalizeBengaliText(s).toLowerCase())
);

const FEMALE_SPEAKER_KEYWORDS = [
  'নারী',
  'মেয়েটি',
  'মেয়েটি',
  'মহিলা',
  'তরুণী',
  'যুবতী',
  'কিশোরী',
  'বৃদ্ধা',
  'বিধবা',
  'পেত্নী',
  'নায়িকা',
  'নায়িকা',
  'সুমাইয়া',
  'সুমাইয়া',
  'তাসনিম',
  'তাসনি',
  'রহিমা',
  'আম্মু',
  'আম্মা',
  'মাতা',
  'বৌদি',
  'বউমা',
  'পুত্রবধূ',
  'ম্যাডাম',
  'বান্ধবী',
  'বান্ধবি',
  'সহপাঠী মেয়ে',
  'প্রেমিকা',
  'গার্লফ্রেন্ড',
  'স্ত্রী',
  'শাশুড়ি',
  'শাশুড়ি',
  'ছাত্রী',
  'কন্যা',
  'প্রিয়া',
  'প্রিয়া',
  'প্রিয়াঙ্কা',
  'প্রিয়াঙ্কা',
  'ডাক্তারনি',
  'এয়ার হোস্টেস',
  'বিমানবালা',
  'সেবিকা',
  'নার্স',
  'খালাম্মা',
  'শ্যালিকা',
  'ভাগ্নি',
  'ভাইজি',
  'নাতনি',
  'ভাতিজি',
  'গৃহিণী',
  'সুন্দরী',
  'বেগম',
  'খাতুন',
  'আক্তার',
  'ইয়াসমিন',
  'ইয়াসমিন',
  'পারভীন',
  'পারভিন',
  'নাজমা',
  'সালমা',
  'রুবিনা',
  'সাবিনা',
  'হালিমা',
  'আমেনা',
  'রাবেয়া',
  'রাবেয়া',
  'শিরিন',
  'তানিয়া',
  'তানিয়া',
  'নুসরাত',
  'সাদিয়া',
  'সাদিয়া',
  'আফসানা',
  'ফারজানা',
  'মিথিলা',
  'লামিয়া',
  'লামিয়া',
  'তানজিলা',
  'প্রীতি',
  'শ্রাবণী',
  'বৃষ্টি',
  'নীলিমা',
  'অনন্যা',
  'অর্পিতা',
  'সুস্মিতা',
  'মেহজাবিন',
  'নওশীন',
  'আফরিন',
  'ইশরাত',
  'জান্নাত',
  'মরিয়ম',
  'মারিয়া',
  'ফাতিমা',
  'ফাতেমা',
  'আয়েশা',
  'আয়েশা',
  'শবনম',
  'টুম্পা',
  'শ্রুতি',
  'তিথি',
  'সুরাইয়া',
  'তাহমিনা',
  'শারমিন',
  'শায়লা',
  'ঝুমুর',
  'মুন্নি',
  'লাবণী',
  'লাবণ্য',
  'মৌসুমী',
  'সোনালী',
  'শান্তা',
  'মুক্তা',
  'স্বপ্না',
  'সাথী',
  'ডাইনি',
  'শাঁখচুন্নি',
  'সখী',
  'পাত্রী',
  'আন্টি',
  'টিচার',
  'female',
  'woman',
  'women',
  'girlfriend',
  'madam',
  'sister',
  'mother',
  'daughter',
  'princess',
  'actress',
  'waitress',
  'hostess',
  'nurse',
  'widow',
  'grandma',
  'grandmother',
];

const MALE_SPEAKER_KEYWORDS = [
  'পুরুষ',
  'বাবা',
  'আব্বু',
  'আব্বা',
  'পিতা',
  'শ্বশুর',
  'হোটেলবয়',
  'হোটেলবয়',
  'স্বামী',
  'পুত্র',
  'নায়ক',
  'নায়ক',
  'ভূত',
  'প্রহরী',
  'গফুর',
  'মিয়া',
  'মিয়া',
  'বন্ধু',
  'আজহার',
  'দাদাভাই',
  'শালাবাবু',
  'হুজুর',
  'মৌলভী',
  'ইমাম',
  'চেয়ারম্যান',
  'পুলিশ অফিসার',
  'ডাক্তার সাহেব',
  'সাহেব',
  'হেলপার',
  'ড্রাইভার',
  'দোকানদার',
  'মহাজন',
  'ছিনতাইকারী',
  'কনস্টেবল',
  'ছেলেটি',
  'যুবক',
  'বৃদ্ধ',
  'ভদ্রলোক',
  'চৌকিদার',
  'দারোয়ান',
  'দারোয়ান',
  'পাত্র',
  'ফুপা',
  'ছাত্র',
  'male',
  'brother',
  'father',
  'husband',
  'prince',
  'ghost',
  'guard',
  'friend',
  'boyfriend',
  'grandpa',
  'grandfather',
  'waiter',
  'driver',
  'helper',
];

/**
 * Normalizes Bengali nukta combinations (e.g. য+় ↔ য়, ড+় ↔ ড়, ঢ+় ↔ ঢ়)
 * so speaker names and keywords always match regardless of keyboard/OCR encoding.
 */
export function normalizeBengaliText(text: string): string {
  return String(text || '')
    .replace(/\u09AF\u09BC/g, '\u09DF') // য + ় -> য়
    .replace(/\u09A1\u09BC/g, '\u09DC') // ড + ় -> ড়
    .replace(/\u09A2\u09BC/g, '\u09DD') // ঢ + ় -> ঢ়
    .trim();
}

function splitSpeakerTokens(text: string): string[] {
  return normalizeBengaliText(text)
    .toLowerCase()
    .split(/[\s()\-—–/,:;._০-৯0-9]+/)
    .filter(Boolean);
}

function endsWithAnyToken(text: string, keywords: string[]): boolean {
  const words = splitSpeakerTokens(text);
  const lastWord = words[words.length - 1] ?? normalizeBengaliText(text).toLowerCase();
  return keywords.some((kw) => {
    const normKw = normalizeBengaliText(kw).toLowerCase();
    return lastWord === normKw;
  });
}

function matchesGenderKeywords(
  normalized: string,
  tokens: string[],
  exactTokens: Set<string>,
  substringKeywords: string[]
): boolean {
  if (tokens.some((tok) => exactTokens.has(tok))) return true;
  return substringKeywords.some((kw) =>
    normalized.includes(normalizeBengaliText(kw).toLowerCase())
  );
}

function isNarratorSpeakerLabel(speaker: string): boolean {
  const norm = normalizeBengaliText(speaker).toLowerCase();
  return (
    norm === 'বর্ণনা' ||
    norm === 'বর্ণনাকারী' ||
    norm === 'প্রধান বর্ণনাকারী' ||
    norm === 'কথক' ||
    norm === 'কথক (নারী)' ||
    norm === 'কথক (পুরুষ)' ||
    norm === 'ন্যারেটর' ||
    norm === 'narrator'
  );
}

function inferGenderFromSpeakerName(speaker: string): {
  gender: SpeakerGender;
  prebuiltVoice: PrebuiltVoiceName;
} | null {
  const normalized = normalizeBengaliText(speaker).toLowerCase();
  const tokens = splitSpeakerTokens(speaker);

  // Check explicit possessive role suffixes first (e.g. "পেত্নীর বাবা" -> male, "নায়কের মা" -> female)
  const explicitMaleRole = endsWithAnyToken(normalized, MALE_ROLE_SUFFIX_KEYWORDS);
  const explicitFemaleRole = endsWithAnyToken(normalized, FEMALE_ROLE_SUFFIX_KEYWORDS);

  if (explicitMaleRole && !explicitFemaleRole) {
    const matureMale =
      normalized.includes('বাবা') ||
      normalized.includes('আব্বা') ||
      normalized.includes('পিতা') ||
      normalized.includes('শ্বশুর') ||
      normalized.includes('দাদা') ||
      normalized.includes('চাচা') ||
      normalized.includes('মিয়া') ||
      normalized.includes('স্যার') ||
      normalized.includes('father') ||
      normalized.includes('sir');
    const roughMale =
      normalized.includes('প্রহরী') ||
      normalized.includes('বন্ধু') ||
      normalized.includes('guard') ||
      normalized.includes('friend');
    return {
      gender: 'male',
      prebuiltVoice: matureMale ? 'Charon' : roughMale ? 'Fenrir' : 'Puck',
    };
  }

  if (explicitFemaleRole && !explicitMaleRole) {
    const softFemale =
      normalized.includes('মেয়ে') ||
      normalized.includes('বোন') ||
      normalized.includes('ছোট') ||
      normalized.includes('তরুণী') ||
      normalized.includes('কিশোরী') ||
      normalized.includes('girl') ||
      normalized.includes('sister') ||
      normalized.includes('বান্ধবী') ||
      normalized.includes('প্রেমিকা');
    return {
      gender: 'female',
      prebuiltVoice: softFemale ? 'Zephyr' : 'Kore',
    };
  }

  const hitsFemale = matchesGenderKeywords(
    normalized,
    tokens,
    FEMALE_EXACT_TOKENS,
    FEMALE_SPEAKER_KEYWORDS
  );
  const hitsMale = matchesGenderKeywords(
    normalized,
    tokens,
    MALE_EXACT_TOKENS,
    MALE_SPEAKER_KEYWORDS
  );

  // If female matches (and male doesn't override), pick female voice
  if (hitsFemale && !hitsMale) {
    const softFemale =
      normalized.includes('মেয়ে') ||
      normalized.includes('বোন') ||
      normalized.includes('ছোট') ||
      normalized.includes('তরুণী') ||
      normalized.includes('যুবতী') ||
      normalized.includes('কিশোরী') ||
      normalized.includes('পেত্নী') ||
      normalized.includes('girl') ||
      normalized.includes('sister') ||
      normalized.includes('আইনা') ||
      normalized.includes('নায়িকা') ||
      normalized.includes('সুমু') ||
      normalized.includes('সুমাইয়া') ||
      normalized.includes('জয়া') ||
      normalized.includes('লিজা') ||
      normalized.includes('হৃদি') ||
      normalized.includes('তুলি') ||
      normalized.includes('নাবিলা') ||
      normalized.includes('বান্ধবী');
    return {
      gender: 'female',
      prebuiltVoice: softFemale ? 'Zephyr' : 'Kore',
    };
  }

  if (hitsMale && !hitsFemale) {
    const matureMale =
      normalized.includes('বাবা') ||
      normalized.includes('দাদা') ||
      normalized.includes('চাচা') ||
      normalized.includes('স্যার') ||
      normalized.includes('ভাই') ||
      normalized.includes('মিয়া') ||
      normalized.includes('গফুর') ||
      normalized.includes('সাহেব') ||
      normalized.includes('শ্বশুর') ||
      normalized.includes('হাবিব') ||
      normalized.includes('আজহার') ||
      normalized.includes('ভূত ২') ||
      normalized.includes('father') ||
      normalized.includes('sir');
    const secondaryMale =
      normalized.includes('ভূত ১') ||
      normalized.includes('প্রহরী') ||
      normalized.includes('বন্ধু') ||
      normalized.includes('তপু') ||
      normalized.includes('আবীর') ||
      normalized.includes('friend');
    return {
      gender: 'male',
      prebuiltVoice: matureMale ? 'Charon' : secondaryMale ? 'Fenrir' : 'Puck',
    };
  }

  return null;
}

export interface CharacterVoiceOverrideLike {
  speaker: string;
  roleTitle?: string;
  gender: SpeakerGender;
  prebuiltVoice: PrebuiltVoiceName;
  styleDirective: string;
  pronunciationNotes?: string;
}

function findMatchingByAlias<T extends { speaker: string }>(
  list: T[] | undefined,
  speaker: string
): T | undefined {
  if (!list || list.length === 0) return undefined;
  const normClean = normalizeBengaliText(speaker).toLowerCase();
  const exact = list.find(
    (item) => normalizeBengaliText(item.speaker).toLowerCase() === normClean
  );
  if (exact) return exact;
  const aliases = normClean
    .split('/')
    .map((s) => s.trim())
    .filter((s) => s.length >= 2);
  if (aliases.length === 0) return undefined;
  return list.find((item) => {
    const itemNorm = normalizeBengaliText(item.speaker).toLowerCase();
    const itemAliases = itemNorm.split('/').map((s) => s.trim());
    return aliases.some((al) => itemAliases.includes(al));
  });
}

export function resolveVoiceForSpeaker(
  speaker: string,
  fallbackVoice: PrebuiltVoiceName = 'Puck',
  overrides?: CharacterVoiceOverrideLike[],
  storyDirections?: ScriptCharacterDirection[],
  storyId?: string
): {
  prebuiltVoice: PrebuiltVoiceName;
  styleDirective: string;
  gender: SpeakerGender;
  pronunciationNotes?: string;
} {
  const cleanSpeaker = speaker.trim();
  const normCleanSpeaker = normalizeBengaliText(cleanSpeaker).toLowerCase();

  const custom = findMatchingByAlias(overrides, cleanSpeaker);
  if (custom) {
    return {
      prebuiltVoice: custom.prebuiltVoice,
      styleDirective: custom.styleDirective,
      gender: custom.gender,
      pronunciationNotes: custom.pronunciationNotes,
    };
  }

  // Script-level character directions (extracted from header cast/direction notes)
  const storyDir = findMatchingByAlias(storyDirections, cleanSpeaker);

  // Story-scoped cast takes strict priority over cross-story cast
  const storyCast = storyId ? STORY_VOICE_CAST_MAP[storyId] : undefined;
  const storyKnown = findMatchingByAlias(storyCast, cleanSpeaker);
  if (storyKnown) {
    const gender: SpeakerGender =
      storyDir?.gender ??
      storyKnown.gender ??
      (isFemaleVoiceName(storyKnown.prebuiltVoice) ? 'female' : 'male');
    const dirVoiceValid =
      storyDir?.prebuiltVoice &&
      isFemaleVoiceName(storyDir.prebuiltVoice) === (gender === 'female');
    return {
      prebuiltVoice: dirVoiceValid
        ? storyDir!.prebuiltVoice!
        : storyKnown.prebuiltVoice,
      styleDirective: storyDir?.direction || storyKnown.styleDirective,
      gender,
    };
  }

  // For story-specific (non-generic) built-in names when storyId wasn't passed
  if (!GENERIC_SPEAKER_KEYS.has(normCleanSpeaker)) {
    const known = findMatchingByAlias(ALL_UNIQUE_KNOWN_VOICE_CAST, cleanSpeaker);
    if (known) {
      const gender: SpeakerGender =
        storyDir?.gender ??
        known.gender ??
        (isFemaleVoiceName(known.prebuiltVoice) ? 'female' : 'male');
      const dirVoiceValid =
        storyDir?.prebuiltVoice &&
        isFemaleVoiceName(storyDir.prebuiltVoice) === (gender === 'female');
      return {
        prebuiltVoice: dirVoiceValid
          ? storyDir!.prebuiltVoice!
          : known.prebuiltVoice,
        styleDirective: storyDir?.direction || known.styleDirective,
        gender,
      };
    }
  }

  if (storyDir?.prebuiltVoice) {
    const gender: SpeakerGender =
      storyDir.gender ??
      (isFemaleVoiceName(storyDir.prebuiltVoice) ? 'female' : 'male');
    return {
      prebuiltVoice: storyDir.prebuiltVoice,
      styleDirective:
        storyDir.direction ||
        (gender === 'female'
          ? 'Expressive dramatic female character voice'
          : 'Expressive dramatic male character voice'),
      gender,
    };
  }

  // Explicit gender in storyDir even without prebuiltVoice
  if (storyDir?.gender) {
    return {
      prebuiltVoice:
        storyDir.gender === 'female'
          ? isFemaleVoiceName(fallbackVoice)
            ? fallbackVoice
            : 'Kore'
          : !isFemaleVoiceName(fallbackVoice)
            ? fallbackVoice
            : 'Puck',
      styleDirective:
        storyDir.direction ||
        (storyDir.gender === 'female'
          ? 'Expressive dramatic female character voice'
          : 'Expressive dramatic male character voice'),
      gender: storyDir.gender,
    };
  }

  // Explicit gendered narrator tags
  if (normCleanSpeaker.includes('(নারী)') || normCleanSpeaker.includes('(female)')) {
    return {
      prebuiltVoice: isFemaleVoiceName(fallbackVoice) ? fallbackVoice : 'Kore',
      styleDirective:
        storyDir?.direction || 'Natural expressive female storytelling narrator voice',
      gender: 'female',
    };
  }
  if (normCleanSpeaker.includes('(পুরুষ)') || normCleanSpeaker.includes('(male)')) {
    return {
      prebuiltVoice: !isFemaleVoiceName(fallbackVoice) ? fallbackVoice : 'Puck',
      styleDirective:
        storyDir?.direction || 'Natural expressive male storytelling narrator voice',
      gender: 'male',
    };
  }

  // Generic narrator label without explicit story direction -> always follow this story's default voice
  if (isNarratorSpeakerLabel(cleanSpeaker)) {
    const fallbackGender: SpeakerGender = isFemaleVoiceName(fallbackVoice)
      ? 'female'
      : 'male';
    return {
      prebuiltVoice: fallbackVoice,
      styleDirective:
        storyDir?.direction ||
        (fallbackGender === 'female'
          ? 'Natural expressive female storytelling narrator voice'
          : 'Natural expressive male storytelling narrator voice'),
      gender: fallbackGender,
    };
  }

  // Infer from speaker name/role (check each slash-separated alias if present)
  const candidates = [
    cleanSpeaker,
    ...cleanSpeaker.split('/').map((s) => s.trim()).filter(Boolean),
  ];
  for (const cand of candidates) {
    const inferred = inferGenderFromSpeakerName(cand);
    if (inferred) {
      return {
        prebuiltVoice: inferred.prebuiltVoice,
        styleDirective:
          storyDir?.direction ||
          (inferred.gender === 'female'
            ? 'Expressive dramatic female character voice'
            : 'Expressive dramatic male character voice'),
        gender: inferred.gender,
      };
    }
  }

  const fallbackGender: SpeakerGender = isFemaleVoiceName(fallbackVoice)
    ? 'female'
    : 'male';
  return {
    prebuiltVoice: fallbackVoice,
    styleDirective:
      storyDir?.direction ||
      (fallbackGender === 'female'
        ? 'Natural expressive female storytelling narrator voice'
        : 'Natural expressive male storytelling narrator voice'),
    gender: fallbackGender,
  };
}

/**
 * Infers the effective default narrator voice for a story.
 * - Preserves built-in stories untouched.
 * - Preserves any story already set to a female voice (Kore / Zephyr).
 * - Honors narrator gender declared in `story.characterDirections`.
 * - Automatically detects custom female-narrated scripts (e.g. stories with নায়িকা
 *   protagonist or female first-person narration markers like আমার বর / নতুন বউ)
 *   even if imported earlier with default Puck.
 */
export function inferStoryDefaultVoice(story: AudioStory): PrebuiltVoiceName {
  if (story.isBuiltIn) return story.defaultVoice;
  if (isFemaleVoiceName(story.defaultVoice)) return story.defaultVoice;

  // Check narrator entries in characterDirections first
  if (story.characterDirections && story.characterDirections.length > 0) {
    const narrDir = story.characterDirections.find(
      (d) =>
        isNarratorSpeakerLabel(d.speaker) ||
        normalizeBengaliText(d.speaker).toLowerCase().includes('বর্ণনা') ||
        normalizeBengaliText(d.speaker).toLowerCase().includes('কথক')
    );
    if (narrDir) {
      if (narrDir.gender === 'female') {
        return narrDir.prebuiltVoice && isFemaleVoiceName(narrDir.prebuiltVoice)
          ? narrDir.prebuiltVoice
          : 'Kore';
      }
      if (narrDir.prebuiltVoice && isFemaleVoiceName(narrDir.prebuiltVoice)) {
        return narrDir.prebuiltVoice;
      }
    }
  }

  const speakerSet = new Set<string>();
  let sampleNarration = '';
  for (const track of story.tracks) {
    for (const cue of track.cues) {
      speakerSet.add(normalizeBengaliText(cue.speaker));
      if (sampleNarration.length < 2500 && cue.isNarration) {
        sampleNarration += ' ' + cue.text;
      }
    }
  }

  const hasHeroine = speakerSet.has(normalizeBengaliText('নায়িকা'));
  const hasHero =
    speakerSet.has(normalizeBengaliText('নায়ক')) ||
    speakerSet.has(normalizeBengaliText('ইমু'));

  if (hasHeroine && !hasHero) {
    return 'Kore';
  }

  const normSample = normalizeBengaliText(sampleNarration);
  const femaleFirstPersonHits = [
    /আমার\s+বর/,
    /আমার\s+হাজবেন্ড/,
    /আমার\s+স্বামী/,
    /শ্বশুরবাড়ি/,
    /নতুন\s+বউ/,
    /শাশুড়ি/,
  ].filter((re) => re.test(normSample)).length;

  if (!hasHero && femaleFirstPersonHits >= 2) {
    return 'Kore';
  }

  return story.defaultVoice;
}

export function extractCharactersFromStory(
  story: AudioStory,
  overrides?: CharacterVoiceOverrideLike[]
): Array<{
  speaker: string;
  roleTitle: string;
  gender: SpeakerGender;
  prebuiltVoice: PrebuiltVoiceName;
  styleDirective: string;
  pronunciationNotes: string;
  lineCount: number;
}> {
  const effectiveDefaultVoice = inferStoryDefaultVoice(story);
  const counts = new Map<string, number>();
  for (const track of story.tracks) {
    for (const cue of track.cues) {
      const sp = (cue.speaker || 'কথক').trim();
      counts.set(sp, (counts.get(sp) ?? 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([speaker, lineCount]) => {
      const storyCast = STORY_VOICE_CAST_MAP[story.id];
      const known =
        findMatchingByAlias(storyCast, speaker) ??
        (!GENERIC_SPEAKER_KEYS.has(normalizeBengaliText(speaker).toLowerCase())
          ? findMatchingByAlias(ALL_UNIQUE_KNOWN_VOICE_CAST, speaker)
          : undefined);
      const custom = overrides?.find(
        (v) => normalizeBengaliText(v.speaker) === normalizeBengaliText(speaker)
      );
      const resolved = resolveVoiceForSpeaker(
        speaker,
        effectiveDefaultVoice,
        overrides,
        story.characterDirections,
        story.id
      );
      return {
        speaker,
        roleTitle:
          custom?.roleTitle ||
          known?.roleTitle ||
          (resolved.gender === 'female' ? 'নারী চরিত্র' : 'পুরুষ চরিত্র'),
        gender: resolved.gender,
        prebuiltVoice: resolved.prebuiltVoice,
        styleDirective: resolved.styleDirective,
        pronunciationNotes: custom?.pronunciationNotes || '',
        lineCount,
      };
    });
}

export interface ExtractedScriptInfo {
  title: string;
  author: string;
  bodyLines: string[];
  strippedInstructionsCount: number;
  suggestedDefaultVoice?: PrebuiltVoiceName;
  voiceDirectionReason?: string;
  characterDirections: ScriptCharacterDirection[];
}

const DIVIDER_LINE_REGEX = /^[\[\]\(\){}<>━─═\-_*•·=~£:;,.|!?\s]{2,}$/;
const SCRIPT_START_REGEX =
  /^(?:[━─═=\[\(#*\s]*)(?:স্ক্রিপ্ট\s*শুরু|মূল\s*স্ক্রিপ্ট|গল্প\s*শুরু|মূল\s*গল্প(?:\s*শুরু)?|SCRIPT\s*START|STORY\s*START|DIALOGUE\s*START)(?:\s*[:：\-—–]*\s*[━─═=\]\)*\s]*)$/i;
const SCRIPT_END_REGEX =
  /^(?:[━─═=\[\(#*\s]*)(?:স্ক্রিপ্ট\s*শেষ|গল্প\s*শেষ|সমাপ্ত|ইতি|SCRIPT\s*END|END\s*OF\s*SCRIPT|END\s*OF\s*STORY|THE\s*END)(?:\s*[:：\-—–]*\s*[━─═=\]\)*\s]*)$/i;
const INSTRUCTION_SECTION_HEADER_REGEX =
  /^(?:[━─═=\[\(#*\s]*)(?:চরিত্র\s*ও\s*ভ[য়েয়]স\s*নির্দেশনা|সম্পাদনা[\s\-–—]*নীতি|প্রোডাকশন\s*নির্দেশনা|অডিও\s*ড্রামা\s*[/\-–—]\s*.*|ভ[য়েয়]স\s*নির্দেশনা|সংলাপের\s*নি[য়য]ম|উচ্চারণ\s*নির্দেশনা|পর্বের\s*নির্দেশনা|সাউন্ড\s*এফেক্ট|সাউন্ড\s*ইফেক্ট|মিউজিক\s*কিউ|আবহ\s*সংগীত|নির্দেশনা|ভ[য়েয়]স\s*কাস্ট|কণ্ঠ\s*তালিকা|কণ্ঠ\s*পরিচিতি|চরিত্র\s*পরিচিতি|চরিত্র\s*তালিকা|অভিন[য়েয়]\s*নির্দেশনা|সাউন্ড\s*নির্দেশনা|বিঃ\s*দ্রঃ?|বি\.\s*দ্র\.?|AUDIO\s*DRAMA\s*[/\-–—].*|PRODUCTION\s*(?:NOTES?|INSTRUCTIONS?|GUIDELINES?|PROMPT).*|NARRATION\s*(?:RULES?|NOTES?|GUIDE).*|PRONUNCIATION\s*(?:NOTES?|GUIDE).*|VOICE\s*CAST.*|CAST\s*LIST.*|CHARACTER\s*(?:LIST|NOTES?|VOICES?).*|PERFORMANCE\s*(?:NOTES?|RULES?).*|AUDIO\s*DIRECTIONS?.*|SOUND\s*(?:NOTES?|EFFECTS?|DESIGN|CUES?).*|SFX\s*(?:LIST|NOTES?|CUES?).*|BGM\s*(?:LIST|NOTES?|CUES?).*)(?:\s*[:：\-—–]*\s*[━─═=\]\)*\s]*)$/i;
const METADATA_SUBTITLE_REGEX =
  /^(?:অডিওবুকের\s*জন্য\s*সাজানো\s*স্ক্রিপ্ট|অডিও\s*ড্রামা\s*স্ক্রিপ্ট|অডিওবুক\s*স্ক্রিপ্ট(?:\s*[—\-–]\s*সম্পাদিত\s*খস[ড়াড়])?|AUDIOBOOK\s*SCRIPT|AUDIO\s*DRAMA\s*SCRIPT)$/i;
const NON_SPEAKER_META_TAG_REGEX =
  /^(?:নির্দেশনা|ভ[য়েয়]স\s*নির্দেশনা|অভিন[য়েয়]\s*নির্দেশনা|সাউন্ড\s*নির্দেশনা|উচ্চারণ\s*নির্দেশনা|সাউন্ড\s*ইফেক্ট|সাউন্ড\s*এফেক্ট|আবহ\s*সংগীত|আবহ|ব্যাকগ্রাউন্ড(?:\s*মিউজিক)?|মিউজিক|সাউন্ড|দৃশ্য(?:\s*[০-৯0-9]+)?|দৃশ্যপট|স্থান|সম[য়েয়]|পটভূমি|নোট|টীকা|বিঃ\s*দ্রঃ?|বি\.\s*দ্র\.?|মুড|টোন|আবেগ|ইমোশন|গতি|বিরতি|নীরবতা|কাস্ট|স্ক্রিপ্ট|প্রম্পট|নি[য়য]ম|সতর্কতা|অ্যাকশন|ক্যামেরা|উৎস|সংগ্রহ|প্রকাশনা|পর্বের\s*নাম|মোট\s*অক্ষর|মোট\s*সম[য়েয়]|পৃষ্ঠা|শিরোনাম|লেখক|লেখা|মূল\s*লেখা|রচনা|সম্পাদনা|কপিরাইট|বক্তা\s*অনির্ধারিত|https?|SFX|BGM|FX|MUSIC|SOUND|AMBIENCE|PAUSE|SILENCE|BREAK|NOTE|NOTES|DIRECTION|DIRECTIONS|STAGE|STAGE\s*DIRECTION|SCENE|SETTING|LOCATION|TIME|AUDIO|VOICE|VOICE\s*NOTE|TONE|MOOD|EMOTION|PACE|ACTION|CAMERA|PROMPT|RULE|RULES|CAST|SCRIPT|EFFECT|TRANSITION|FADE|CUT|TITLE|AUTHOR|WRITTEN\s*BY|CREDIT|SOURCE)$/i;
const STAGE_OR_SFX_LINE_REGEX =
  /^[\[(]\s*(?:SFX|BGM|MUSIC|SOUND|PAUSE|BREAK|SILENCE|AMBIENCE|FX|NOTE|NOTES|DIRECTION|DIRECTIONS|STAGE|SCENE|SETTING|LOCATION|TIME|FADE|CUT|ACTION|PROMPT|RULE|RULES|CAST|SCRIPT|VOICE\s*CAST|AUDIO\s*DRAMA|PERFORMANCE|PRODUCTION|মিউজিক|আবহ|সাউন্ড|বিরতি|নীরবতা|নিরবতা|নির্দেশনা|দৃশ্য(?:\s*পরিবর্তন|\s*[০-৯0-9]+)?|দৃশ্যপট|স্থান|সম[য়েয়]|ব্যাকগ্রাউন্ড|একটু\s*থেমে|দীর্ঘশ্বাস|দরজা|বৃষ্টি|বজ্রপাত|ফোন|ঘণ্টা|পদধ্বনি|হাসির\s*শব্দ|কান্নার\s*শব্দ|বিঃ\s*দ্রঃ?|নোট|টীকা)[^\]\)]*[\])]$/i;
const INLINE_STAGE_REGEX =
  /(?:\[\s*(?:SFX|BGM|MUSIC|SOUND|PAUSE|BREAK|SILENCE|AMBIENCE|FX|NOTE|DIRECTION|SCENE|FADE|CUT|মিউজিক|আবহ|সাউন্ড|বিরতি|নীরবতা|নিরবতা|নির্দেশনা|দৃশ্য\s*পরিবর্তন|দৃশ্যপট|ব্যাকগ্রাউন্ড|পজ)\s*[:：\-—]?[^\]]*\]|\(\s*(?:SFX|BGM|MUSIC|SOUND|PAUSE|BREAK|SILENCE|AMBIENCE|FX|NOTE|DIRECTION|SCENE|FADE|CUT|মিউজিক|আবহ|সাউন্ড|বিরতি|নীরবতা|নিরবতা|নির্দেশনা|দৃশ্য\s*পরিবর্তন|ব্যাকগ্রাউন্ড|পজ)\s*[:：\-—]?[^)]*\))/gi;

const INLINE_ACTING_CUE_KEYWORD_REGEX =
  /(?:ফিসফিস|রাগী|রাগান্বিত|রাগে|রাগ|ক্ষোভ|শান্ত|নরম|কোমল|কঠোর|কড়া|কড়া|দৃঢ়|দৃঢ়|তীক্ষ্ণ|গম্ভীর|উত্তেজিত|ভীতু|ভয়ে|ভয়ে|আতঙ্কিত|অবাক|বিস্মিত|বিস্ময়|বিস্ময়|আশ্চর্য|দুঃখী|দুঃখে|বেদনা|কাতর|কান্না|কাঁদতে|কাঁদা|কাঁপতে|হাঁপাতে|হেসে|হাসতে|হাসি|হাসিহাসি|মুচকি|দীর্ঘশ্বাস|চিৎকার|চেঁচিয়ে|চেঁচিয়ে|বিড়বিড়|বিড়বিড়|ধীরে|আস্তে|দ্রুত|জোরে|নিচু|উঁচু|মৃদু|হালকা|ভারী|ভাঙা|ভেজা|চাপা|শীতল|উত্তপ্ত|নীরবতা|নিরবতা|বিরতি|থেমে|থামবে|পজ|আবেগ|স্বাভাবিক|প্রাণবন্ত|কণ্ঠে|স্বরে|গলায়|গলায়|ভঙ্গিতে|সুরে|টানে|হাস্যরস|রসিক|ব্যঙ্গ|ঠাট্টা|কৌতুক|ভদ্র|বিনীত|বিনয়ী|বিনয়ী|নম্র|সংযত|অস্পষ্ট|বিরক্ত|থতমত|হতভম্ব|অবিশ্বাস|নির্ভার|আত্মবিশ্বাসী|স্মৃতিকাতর|বিষণ্ণ|বিষণ্ন|স্নেহ|আন্তরিক|অভিমান|ক্লান্ত|লজ্জা|লজ্জিত|বিব্রত|অস্বস্তি|হতাশ|সন্দেহ|উদ্বিগ্ন|ব্যাকুল|রহস্য|সতর্ক|চ্যালেঞ্জ|অনুরোধ|আদেশ|হুমকি|অসহায়|অসহায়|কৌতূহল|প্রশ্নবোধক|অপমান|কষ্ট|মনে\s*মনে|স্বগতোক্তি|ওপাশ\s*থেকে|ফোনের\s*ওপাশ|দূরে\s*থেকে|ব্যাকগ্রাউন্ডে|শব্দ|আওয়াজ|আওয়াজ|দরজা|বৃষ্টি|বজ্রপাত|ফোন\s*বেজে|ঘণ্টা|পদধ্বনি|মিউজিক|আবহ|সাউন্ড|এফেক্ট|ইফেক্ট|সিনেমাটিক|ড্রামাটিক|ফেইড|ভয়েস|ভয়েস|ডিরেকশন|অ্যাক্টিং|নির্দেশনা|ন্যারেটর|দৃশ্য\s*পরিবর্তন|whisper|angry|angrily|fury|rage|sad|sadly|sorrow|grief|melanchol|nostalg|laugh|giggle|chuckle|smile|smirk|cry|crying|sob|sigh|softly|quietly|calmly|gentle|tender|sweet|loudly|shout|scream|yell|murmur|mutter|gasp|pant|groan|nervous|scared|fear|terror|panic|shocked|surprised|disbelief|confused|hesitant|awkward|embarrass|asham|shy|excited|serious|firm|stern|strict|sharp|cold|warm|dry|sarcastic|ironic|teasing|playful|amused|humor|confident|proud|reliev|tired|exhaust|lonely|regret|guilt|plead|warn|threat|command|curious|suspens|mysteri|dramatic|pause|beat|silence|fade|cut|music|sfx|bgm|sound|door|rain|thunder|footsteps|phone|tone|voice|pace|slow|fast|low|high|offscreen|voiceover|v\.o\.|o\.s\.)/i;

const EMBEDDED_CREDIT_LINE_REGEX =
  /^(?:মূল\s*লেখা|লেখা|রচনা|কপিরাইট|সম্পাদনা|কণ্ঠ|ভ[য়েয়]স(?:\s*নির্দেশনা|\s*কাস্ট|\s*নোট)?|অভিন[য়েয়]\s*নির্দেশনা|সাউন্ড(?:\s*নির্দেশনা|\s*ইফেক্ট|\s*এফেক্ট)?|আবহ(?:\s*সংগীত)?|ব্যাকগ্রাউন্ড(?:\s*মিউজিক)?|মিউজিক|উচ্চারণ(?:\s*নির্দেশনা)?|নির্দেশনা|দৃশ্যপট|দৃশ্য(?:\s*[০-৯0-9]+)?|স্থান|সম[য়েয়]|পটভূমি|নোট|টীকা|বিঃ\s*দ্রঃ?|বি\.\s*দ্র\.?|সতর্কতা|প্রম্পট|নি[য়য]ম|মুড|টোন|ইমোশন|উৎস|সংগ্রহ|প্রকাশনা|পর্বের\s*নাম|মোট\s*অক্ষর|মোট\s*সম[য়েয়]|পৃষ্ঠা|বক্তা\s*অনির্ধারিত|Author|Written\s*by|Credit|Stage\s*direction|Voice\s*(?:note|cast|direction)?|Audio\s*(?:cue|direction|note)|Sound\s*(?:effect|note)?|Music|Scene|Setting|Location|Time|Background|Mood|Tone|Emotion|Pace|Pause|Note|Prompt|Rule|Rules|Direction|SFX|BGM)\s*[:：ঃ]/i;

const CONTINUED_OR_END_REGEX =
  /^(?:[\(\[]?\s*(?:চলবে|সমাপ্ত|ইতি|পরবর্তী\s+পর্ব.*|to\s+be\s+continued|the\s+end)\s*[\)\]]?)[,।.!\s]*$/i;

const INLINE_EPISODE_MARKER_REGEX =
  /^(?:[━─═=\[\(£#*\s]*)(?:(?:পর্ব|অধ্যায়|অধ্যায়|Episode|Part|Chapter)\s*[-—_:\s]*[০-৯0-9]+(?:\s*[-—–:]\s*[^\n]{0,40})?|[০-৯0-9]+(?:ম|য়|য়|ষ্ট|র্থ|ষ্ঠ|th|st|nd|rd)?[\s\-_—]*(?:ও[\s\-_—]*শেষ[\s\-_—]*)?(?:পর্ব|অধ্যায়|অধ্যায়))(?:\s*[━─═=\]\):.,!\s]*)$/i;

/**
 * Returns true if a line (after stripping any `[speaker]:` prefix) is strictly
 * production metadata, author credit, episode divider, continuation note,
 * or stray punctuation/brackets that must NEVER be spoken aloud.
 */
export function isNonStoryMetaOrInstructionLine(text: string): boolean {
  const t = normalizeBengaliText(String(text || '')).trim();
  if (!t) return true;
  if (DIVIDER_LINE_REGEX.test(t)) return true;
  if (SCRIPT_START_REGEX.test(t) || SCRIPT_END_REGEX.test(t)) return true;
  if (INSTRUCTION_SECTION_HEADER_REGEX.test(t)) return true;
  if (METADATA_SUBTITLE_REGEX.test(t)) return true;
  if (STAGE_OR_SFX_LINE_REGEX.test(t)) return true;
  if (CONTINUED_OR_END_REGEX.test(t)) return true;
  if (EMBEDDED_CREDIT_LINE_REGEX.test(t)) return true;
  if (INLINE_EPISODE_MARKER_REGEX.test(t) && t.length <= 65) return true;
  if (
    /OCR-এ\s*অস্পষ্ট|রেকর্ডিং[য়েয়]র\s*আগে|বানান\s*যাচাই\s*প্র[য়য]োজন|গল্পের\s*ঘটনা\s*বা\s*সংলাপ\s*বাদ|গল্পের\s*কোনো\s*বাক্য|আবহসংগীত\s*ও\s*সাউন্ড\s*এফেক্ট|আলাদা\s*ভ[য়েয়]স\s*তৈরি|সরাসরি\s*সংলাপের\s*সম[য়েয়]\s*ব্যবহার|বাংলাদেশি\s*বাংলা\s*উচ্চারণ|সংলাপ\s*ঢেকে\s*দেওয়া\s*যাবে\s*না|ছোট\s*বিরতি\s*রাখবে/i.test(
      t
    )
  ) {
    return true;
  }
  return false;
}

/**
 * Strips inline stage/SFX/acting cues (e.g. `(ফিসফিস করে)`, `[রাগী কণ্ঠে]`,
 * `[SFX: door slam]`, `(চলবে)`, stray unbalanced brackets) from spoken text,
 * returning the pure story text plus any extracted acting direction so TTS can
 * perform the emotion without speaking the instruction aloud.
 */
export function extractInlineActingDirection(rawText: string): {
  cleanText: string;
  direction: string;
} {
  const extractedDirections: string[] = [];
  let text = String(rawText || '')
    .replace(/\(\s*চলবে\s*\)/gi, '')
    .replace(/\[\s*পরবর্তী\s+পর্বই\s+শেষ\s+পর্ব\s*\]\.?/gi, '')
    .replace(INLINE_STAGE_REGEX, ' ');

  // Extract & strip bracketed acting directions like [ফিসফিস করে], [রাগী কণ্ঠে], [whispering]
  text = text.replace(/\[([^\[\]]{1,80})\]/g, (_full, inner: string) => {
    const trimmed = inner.trim();
    if (!trimmed) return ' ';
    if (/^(?:সুরা|সূরা|আয়াত|আয়াত|হাদিস)/i.test(trimmed)) {
      return ' ';
    }
    if (INLINE_ACTING_CUE_KEYWORD_REGEX.test(trimmed)) {
      extractedDirections.push(trimmed);
      return ' ';
    }
    // Any short bracketed tag inside dialogue is likely a stage direction / OCR artifact — remove it
    if (trimmed.split(/\s+/).length <= 6) {
      return ' ';
    }
    return trimmed;
  });

  // Extract & strip parenthetical acting/SFX/emotion directions like (ফিসফিস করে), (হেসে), (দরজা খোলার শব্দ), (whispers)
  text = text.replace(/\(([^()]{1,80})\)/g, (full, inner: string) => {
    const trimmed = inner.trim();
    if (!trimmed) return ' ';
    if (/^(?:চলবে|সমাপ্ত|ইতি|OCR|SFX|BGM|NOTE|বিরতি|পজ)/i.test(trimmed)) {
      return ' ';
    }
    if (INLINE_ACTING_CUE_KEYWORD_REGEX.test(trimmed)) {
      extractedDirections.push(trimmed);
      return ' ';
    }
    return full;
  });

  // Clean stray unbalanced brackets left by OCR or stripped cues
  text = text
    .replace(/[\[\]]/g, '')
    .replace(/\s+([।,.!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip trailing leftover citation dashes like `---.-`
  text = text.replace(/[-–—._]{4,}$/g, '').trim();

  return {
    cleanText: text,
    direction: extractedDirections.join(', '),
  };
}

/**
 * Parses character voice/acting direction lines from the script header
 * (e.g. `১. নায়িকা / প্রধান বর্ণনাকারী — তরুণী কণ্ঠ; স্বাভাবিক, প্রাণবন্ত ও আবেগ-নিয়ন্ত্রিত।`)
 * so characters are performed according to those instructions without reading them aloud.
 */
export function parseCharacterDirectionsFromHeader(
  headerLines: string[]
): ScriptCharacterDirection[] {
  const result: ScriptCharacterDirection[] = [];
  const seen = new Set<string>();

  for (const rawLine of headerLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    // Strip list prefix like "১. ", "2) ", "• "
    const unprefixed = trimmed
      .replace(/^(?:[•●▪▫\-–—*]|\d+[.)]|[০-৯]+[.)])\s*/, '')
      .trim();

    const match = unprefixed.match(/^([^—–:\-]{2,55}?)\s*(?:—|–|:|：|\s-\s)\s*(.+)$/);
    if (!match) continue;

    const rawRolePart = normalizeBengaliText(match[1]).trim();
    const rawDirection = normalizeBengaliText(match[2]).trim();
    if (!rawRolePart || !rawDirection) continue;

    // Skip meta/generic rules (e.g. "অন্যান্য পার্শ্বচরিত্র", "লেখা", "মূল লেখা", "অডিওবুক স্ক্রিপ্ট")
    if (
      /^(?:অন্যান্য|পার্শ্বচরিত্র|মূল\s*লেখা|লেখক|লেখা|শিরোনাম|অডিওবুক|অডিও\s*ড্রামা|স্ক্রিপ্ট|audiobook|audio\s*drama|title|author|note|rule)/i.test(
        rawRolePart
      )
    ) {
      continue;
    }

    const dirLower = rawDirection.toLowerCase();
    const asksFemale =
      dirLower.includes('তরুণী') ||
      dirLower.includes('যুবতী') ||
      dirLower.includes('কিশোরী') ||
      dirLower.includes('নারী') ||
      dirLower.includes('নারীকণ্ঠ') ||
      dirLower.includes('মহিলা') ||
      dirLower.includes('মেয়ে') ||
      dirLower.includes('মেয়ে') ||
      dirLower.includes('বৃদ্ধা') ||
      dirLower.includes('গৃহিণী') ||
      dirLower.includes('নায়িকা') ||
      dirLower.includes('নায়িকা') ||
      dirLower.includes('মমতাময়ী') ||
      dirLower.includes('স্ত্রী') ||
      dirLower.includes('বধূ') ||
      dirLower.includes('female') ||
      dirLower.includes('woman') ||
      dirLower.includes('girl');
    const asksMale =
      dirLower.includes('পুরুষ') ||
      dirLower.includes('ছেলে') ||
      dirLower.includes('তরুণ ') ||
      dirLower.includes('যুবক') ||
      dirLower.includes('বৃদ্ধ ') ||
      dirLower.includes('male') ||
      /\bman\b/.test(dirLower) ||
      /\bboy\b/.test(dirLower);

    let gender: SpeakerGender | undefined;
    let prebuiltVoice: PrebuiltVoiceName | undefined;

    if (asksFemale && (!asksMale || dirLower.includes('তরুণী') || dirLower.includes('নারী'))) {
      gender = 'female';
      const youngOrSoft =
        dirLower.includes('তরুণী') ||
        dirLower.includes('কিশোরী') ||
        dirLower.includes('কোমল') ||
        dirLower.includes('মিষ্টি') ||
        dirLower.includes('মেয়ে') ||
        dirLower.includes('মেয়ে') ||
        dirLower.includes('girl') ||
        dirLower.includes('young');
      prebuiltVoice = youngOrSoft ? 'Zephyr' : 'Kore';
    } else if (asksMale) {
      gender = 'male';
      const deepOrOlder =
        dirLower.includes('মাঝবয়সী') ||
        dirLower.includes('মধ্যবয়স্ক') ||
        dirLower.includes('গম্ভীর') ||
        dirLower.includes('পরিণত') ||
        dirLower.includes('বৃদ্ধ') ||
        dirLower.includes('কর্তৃত্বপূর্ণ') ||
        dirLower.includes('deep') ||
        dirLower.includes('mature') ||
        dirLower.includes('older');
      const roughOrSecondary =
        dirLower.includes('রুক্ষ') ||
        dirLower.includes('রাগী') ||
        dirLower.includes('বন্ধুসুলভ') ||
        dirLower.includes('rough') ||
        dirLower.includes('gruff');
      prebuiltVoice = deepOrOlder
        ? 'Charon'
        : roughOrSecondary
          ? 'Fenrir'
          : 'Puck';
    } else {
      // Fallback: infer gender directly from the role/name even when direction omits "নারী/পুরুষ"
      const roleAliases = rawRolePart
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean);
      for (const al of roleAliases) {
        const inferred = inferGenderFromSpeakerName(al);
        if (inferred) {
          gender = inferred.gender;
          prebuiltVoice = inferred.prebuiltVoice;
          break;
        }
      }
    }

    const aliases = rawRolePart
      .split('/')
      .map((s) => normalizeBengaliText(s).trim())
      .filter(Boolean);

    // If labeled as narrator ("প্রধান বর্ণনাকারী", "বর্ণনাকারী", "কথক"), also bind to "বর্ণনা" & "কথক"
    const expanded = new Set<string>(aliases);
    for (const al of aliases) {
      if (
        al.includes('বর্ণনাকারী') ||
        al.includes('বর্ণনা') ||
        al.includes('কথক') ||
        al.toLowerCase().includes('narrator')
      ) {
        expanded.add('বর্ণনা');
        expanded.add('বর্ণনাকারী');
        expanded.add('কথক');
        expanded.add('কথক (নারী)');
      }
    }

    for (const speaker of expanded) {
      if (seen.has(speaker)) continue;
      seen.add(speaker);
      result.push({
        speaker,
        gender,
        prebuiltVoice,
        direction: rawDirection.replace(/[।.]+$/, '').trim(),
      });
    }
  }

  return result;
}

function detectNarratorVoiceFromHeaderAndBody(
  headerLines: string[],
  rawBodyLines: string[]
): { voice?: PrebuiltVoiceName; reason?: string } {
  // 1. Explicit voice cast / direction lines (e.g. "১. নায়িকা / প্রধান বর্ণনাকারী — তরুণী কণ্ঠ")
  for (const rawLine of headerLines) {
    const line = normalizeBengaliText(rawLine).toLowerCase();
    const isNarratorLine =
      line.includes('প্রধান বর্ণনাকারী') ||
      line.includes('বর্ণনাকারী') ||
      line.includes('বর্ণনা') ||
      line.includes('কথক') ||
      line.includes('narrator');
    if (!isNarratorLine) continue;

    const asksFemale =
      line.includes('তরুণী') ||
      line.includes('নারী') ||
      line.includes('মহিলা') ||
      line.includes('মেয়ে') ||
      line.includes('নায়িকা') ||
      line.includes('female') ||
      line.includes('woman') ||
      line.includes('girl');

    const asksMale =
      line.includes('পুরুষ') ||
      line.includes('ছেলে') ||
      line.includes('তরুণ ') ||
      line.includes('যুবক') ||
      line.includes('male');

    if (asksFemale) {
      const young =
        line.includes('তরুণী') ||
        line.includes('কোমল') ||
        line.includes('মেয়ে') ||
        line.includes('girl') ||
        line.includes('young');
      return {
        voice: young ? 'Zephyr' : 'Kore',
        reason: rawLine.trim(),
      };
    }
    if (asksMale && !line.includes('তরুণী')) {
      return { voice: 'Puck', reason: rawLine.trim() };
    }
  }

  // 2. Fallback check from body speaker tags & first-person markers
  const joinedBody = normalizeBengaliText(rawBodyLines.slice(0, 120).join('\n'));
  const hasHeroineTag = /\[\s*নায়িকা\s*\]/.test(joinedBody);
  const hasHeroTag =
    /\[\s*নায়ক\s*\]/.test(joinedBody) || /\[\s*ইমু\s*\]/.test(joinedBody);
  if (hasHeroineTag && !hasHeroTag) {
    return { voice: 'Kore', reason: 'Detected female protagonist (নায়িকা)' };
  }

  const femaleMarkers = [
    /আমার\s+বর/,
    /আমার\s+হাজবেন্ড/,
    /আমার\s+স্বামী/,
    /শ্বশুরবাড়ি/,
    /নতুন\s+বউ/,
  ].filter((re) => re.test(joinedBody)).length;
  if (!hasHeroTag && femaleMarkers >= 2) {
    return { voice: 'Kore', reason: 'Detected female first-person narrator' };
  }

  return {};
}

/**
 * Strips production instructions, voice-cast tables, dividers, title/author headers,
 * and SFX/BGM directives from formatted audiobook scripts so ONLY spoken dialogue
 * and narration remain.
 */
export function extractScriptMetadataAndBody(rawText: string): ExtractedScriptInfo {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\uFEFF/g, '');
  const allLines = normalized.split('\n');

  let title = '';
  let titleLineIndex = -1;
  let author = '';
  let hasHeaderMetadata = false;
  let strippedInstructionsCount = 0;

  // Scan top header & metadata lines for title / author before slicing body
  for (let i = 0; i < Math.min(allLines.length, 45); i++) {
    const t = allLines[i].trim();
    if (!t || DIVIDER_LINE_REGEX.test(t)) continue;

    if (
      INSTRUCTION_SECTION_HEADER_REGEX.test(t) ||
      METADATA_SUBTITLE_REGEX.test(t) ||
      SCRIPT_START_REGEX.test(t)
    ) {
      hasHeaderMetadata = true;
      continue;
    }

    const titleMatch = t.match(/^(?:শিরোনাম|গল্পের\s*নাম|Title)\s*[:：]\s*(.+)$/i);
    if (titleMatch && !title) {
      title = titleMatch[1].trim();
      titleLineIndex = i;
      hasHeaderMetadata = true;
      continue;
    }

    const authorMatch = t.match(/^(?:মূল\s*লেখা|লেখক|লেখা|রচনা|Author|Written\s*by|By)\s*[:：]\s*(.+)$/i);
    if (authorMatch && !author) {
      author = authorMatch[1].replace(/\s*\(OCR[^)]*\)/gi, '').trim();
      hasHeaderMetadata = true;
      continue;
    }

    if (!title && i <= 2 && t.length <= 60 && !t.startsWith('[')) {
      title = t;
      titleLineIndex = i;
    }
  }

  // Locate explicit SCRIPT START / SCRIPT END markers when present
  let startIdx = 0;
  let endIdx = allLines.length;

  const foundStart = allLines.findIndex((l) => SCRIPT_START_REGEX.test(l.trim()));
  if (foundStart >= 0) {
    strippedInstructionsCount += foundStart + 1;
    startIdx = foundStart + 1;
  }

  for (let i = allLines.length - 1; i >= startIdx; i--) {
    if (SCRIPT_END_REGEX.test(allLines[i].trim())) {
      endIdx = i;
      strippedInstructionsCount += allLines.length - i;
      break;
    }
  }

  const bodyLines: string[] = [];
  let inInstructionBlock = false;

  for (let i = startIdx; i < endIdx; i++) {
    const trimmed = allLines[i].trim();
    if (!trimmed) {
      // Blank line does not automatically end an explicit voice-cast/instruction block
      // unless the next non-empty line is clearly dialogue/narration.
      continue;
    }

    if (hasHeaderMetadata && i === titleLineIndex) {
      strippedInstructionsCount++;
      continue;
    }

    if (DIVIDER_LINE_REGEX.test(trimmed)) {
      strippedInstructionsCount++;
      continue;
    }

    if (SCRIPT_START_REGEX.test(trimmed) || SCRIPT_END_REGEX.test(trimmed)) {
      strippedInstructionsCount++;
      inInstructionBlock = false;
      continue;
    }

    if (INSTRUCTION_SECTION_HEADER_REGEX.test(trimmed)) {
      inInstructionBlock = true;
      strippedInstructionsCount++;
      continue;
    }

    if (METADATA_SUBTITLE_REGEX.test(trimmed)) {
      strippedInstructionsCount++;
      continue;
    }

    // Header metadata lines inside the script start region
    const titleMeta = trimmed.match(/^(?:শিরোনাম|গল্পের\s*নাম|Title)\s*[:：]\s*(.+)$/i);
    if (titleMeta) {
      if (!title) title = titleMeta[1].trim();
      strippedInstructionsCount++;
      continue;
    }
    const authorMeta = trimmed.match(
      /^(?:লেখক|লেখা|রচনা|Author|Written\s*by|By)\s*[:：]\s*(.+)$/i
    );
    if (authorMeta) {
      if (!author) author = authorMeta[1].trim();
      strippedInstructionsCount++;
      continue;
    }

    // If we are inside an instruction/voice-cast block (for scripts without an explicit "স্ক্রিপ্ট শুরু" marker):
    if (inInstructionBlock) {
      const isBulletOrNumberedRule =
        /^(?:[•●▪▫\-–—*]|\d+[.)]|[০-৯]+[.)])\s+/.test(trimmed);
      const isSpeakerCueStart =
        /^\[(?:বক্তা|বর্ণনাকারী|কথক|চরিত্র|সংলাপ|Speaker|Narrator|Voice|Character)\s*[:：]/i.test(
          trimmed
        ) ||
        /^\[[^\]]{1,50}\]\s*[:：]\s*\S+/.test(trimmed) ||
        EPISODE_HEADER_REGEX.test(trimmed);
      const looksLikeInstructionProse =
        /নির্দেশনা|ভ[য়েয়]স|কণ্ঠ|সংলাপের\s*সম[য়েয়]|ন্যারেটর|আবহসংগীত|সাউন্ড\s*এফেক্ট|উচ্চারণ|বিরতি\s*রাখবে|voice\s*cast|audio\s*drama|narrator/i.test(
          trimmed
        );
      if (isSpeakerCueStart) {
        inInstructionBlock = false;
      } else if (isBulletOrNumberedRule || looksLikeInstructionProse) {
        strippedInstructionsCount++;
        continue;
      } else {
        // Clear dialogue/story prose ends the instruction block
        inInstructionBlock = false;
      }
    }

    // Skip standalone SFX / BGM / stage direction / metadata lines
    if (
      STAGE_OR_SFX_LINE_REGEX.test(trimmed) ||
      EMBEDDED_CREDIT_LINE_REGEX.test(trimmed) ||
      CONTINUED_OR_END_REGEX.test(trimmed) ||
      DIVIDER_LINE_REGEX.test(trimmed) ||
      isNonStoryMetaOrInstructionLine(trimmed)
    ) {
      strippedInstructionsCount++;
      continue;
    }

    // Strip inline [SFX: ...] / [BGM: ...] cues without touching [বক্তা: ...] headers
    const cleanedLine = trimmed.replace(INLINE_STAGE_REGEX, '').replace(/\s+/g, ' ').trim();
    if (!cleanedLine) {
      strippedInstructionsCount++;
      continue;
    }

    bodyLines.push(cleanedLine);
  }

  const headerLines =
    startIdx > 0 ? allLines.slice(0, startIdx) : allLines.slice(0, 45);
  const characterDirections = parseCharacterDirectionsFromHeader(headerLines);
  const voiceDetection = detectNarratorVoiceFromHeaderAndBody(
    headerLines,
    bodyLines
  );

  return {
    title,
    author,
    bodyLines,
    strippedInstructionsCount,
    suggestedDefaultVoice: voiceDetection.voice,
    voiceDirectionReason: voiceDetection.reason,
    characterDirections,
  };
}

interface ParsedRawCue {
  speaker: string;
  isNarration: boolean;
  delivery: string;
  text: string;
  sectionTitle?: string;
}

const EPISODE_HEADER_REGEX =
  /^(?:[━─═=\[\(£]*\s*)(?:(?:পর্ব|অধ্যায়|অধ্যায়|Episode|Part|Chapter)\s*[-—_:\s]*[০-৯0-9]+[^\n]*|[০-৯0-9]+(?:ম|য়|য়|ষ্ট|র্থ|ষ্ঠ|th|st|nd|rd)?[\s\-_—]*(?:ও[\s\-_—]*শেষ[\s\-_—]*)?(?:পর্ব|অধ্যায়|অধ্যায়))(?:\s*[━─═=\]\)]*)?$/i;
const MULTILINE_ROLE_HEADER_REGEX =
  /^\[(বক্তা|বর্ণনাকারী|কথক|সংলাপ|চরিত্র|Speaker|Narrator|Voice|Character)\s*[:：]\s*([^\]]+)\]$/i;
const INLINE_ROLE_TAG_REGEX =
  /^\[(বক্তা|বর্ণনাকারী|কথক|সংলাপ|চরিত্র|Speaker|Narrator|Voice|Character)\s*[:：]\s*([^\]]+)\]\s*[:：]?\s*(.+)$/i;
const BRACKET_TAG_REGEX = /^\[([^\]]+?)(?:\s*[-–—]\s*([^\]]+))?\]\s*[:：]\s*(.+)$/;
const PLAIN_SPEAKER_REGEX =
  /^([^:\n।?!0-9"“”'‘’\[][^\n:।?!]{0,26}?)(?:\s*(?:-|–|—|\()\s*([^:\n)]+)\)?)?\s*[:：]\s+(.+)$/;

/**
 * Converts pasted or uploaded Bengali/English story scripts into playable AudioStory tracks.
 * Automatically strips production instructions, voice-cast headers, SFX/BGM markers, and dividers,
 * and parses both multiline `[বক্তা: ...]` / `[বর্ণনাকারী: ...]` blocks and single-line dialogue formats.
 */
export function parseRawTextToTracks(
  storyId: string,
  rawText: string,
  defaultVoice: PrebuiltVoiceName,
  ambience: AmbienceKind = 'hotel_night',
  startingEpisodeNumber = 1
): StoryTrack[] {
  const { bodyLines } = extractScriptMetadataAndBody(rawText);
  if (bodyLines.length === 0) return [];

  const defaultNarratorSpeaker =
    defaultVoice === 'Kore' || defaultVoice === 'Zephyr' ? 'কথক (নারী)' : 'কথক';

  const sections: Array<{ title: string; cues: ParsedRawCue[] }> = [];
  let currentSectionTitle = `পর্ব ${startingEpisodeNumber.toString().padStart(2, '0')}`;
  let currentCues: ParsedRawCue[] = [];
  let activeHeader: { speaker: string; isNarration: boolean; delivery: string } | null =
    null;
  let hasExplicitEpisodes = false;

  const pushSection = () => {
    if (currentCues.length > 0) {
      sections.push({ title: currentSectionTitle, cues: currentCues });
      currentCues = [];
    }
  };

  for (const line of bodyLines) {
    // 1. Explicit episode heading
    if (EPISODE_HEADER_REGEX.test(line) && line.length <= 80) {
      hasExplicitEpisodes = true;
      activeHeader = null;
      pushSection();
      currentSectionTitle = line
        .replace(/^[━─═=\[\(£\s]+|[━─═=\]\)\s]+$/g, '')
        .replace(/_/g, ' ')
        .trim();
      continue;
    }

    // 2. Multiline role header like `[বক্তা: নায়ক]` or `[বর্ণনাকারী: নায়ক]` or `[Speaker: Hero]`
    const multiRoleMatch = line.match(MULTILINE_ROLE_HEADER_REGEX);
    if (multiRoleMatch) {
      const roleKind = multiRoleMatch[1].trim().toLowerCase();
      const speakerName = multiRoleMatch[2].trim();
      const isNarration =
        roleKind === 'বর্ণনাকারী' ||
        roleKind === 'কথক' ||
        roleKind === 'narrator';
      activeHeader = {
        speaker: speakerName,
        isNarration,
        delivery: isNarration ? 'বর্ণনাকারী/স্বাভাবিক' : 'স্বাভাবিক সংলাপ',
      };
      continue;
    }

    // Helper to push a pure-story cue after stripping any embedded metadata or inline acting instructions
    const pushStoryCue = (
      speaker: string,
      isNarration: boolean,
      baseDelivery: string,
      rawLineText: string
    ) => {
      if (isNonStoryMetaOrInstructionLine(rawLineText)) {
        return;
      }
      const { cleanText, direction } = extractInlineActingDirection(rawLineText);
      if (!cleanText || isNonStoryMetaOrInstructionLine(cleanText)) {
        return;
      }
      const mergedDelivery = direction
        ? baseDelivery && baseDelivery !== 'স্বাভাবিক' && baseDelivery !== 'স্বাভাবিক সংলাপ'
          ? `${baseDelivery}, ${direction}`
          : direction
        : baseDelivery;
      currentCues.push({
        speaker: speaker.trim(),
        isNarration,
        delivery: mergedDelivery,
        text: cleanText,
      });
    };

    // 3. Inline role tag like `[বক্তা: নায়ক] আমি বিয়ে করবো না!`
    const inlineRoleMatch = line.match(INLINE_ROLE_TAG_REGEX);
    if (inlineRoleMatch) {
      const roleKind = inlineRoleMatch[1].trim().toLowerCase();
      const speakerName = inlineRoleMatch[2].trim();
      const spokenText = inlineRoleMatch[3].trim();
      const isNarration =
        roleKind === 'বর্ণনাকারী' ||
        roleKind === 'কথক' ||
        roleKind === 'narrator';
      activeHeader = null;
      if (spokenText) {
        pushStoryCue(
          speakerName,
          isNarration,
          isNarration ? 'বর্ণনাকারী/স্বাভাবিক' : 'স্বাভাবিক সংলাপ',
          spokenText
        );
      }
      continue;
    }

    // 4. Bracket format `[স্পিকার - ভাব]: সংলাপ` or `[স্পিকার (ভাব)]: সংলাপ`
    const bracketMatch = line.match(BRACKET_TAG_REGEX);
    if (bracketMatch) {
      const rawSpeakerPart = bracketMatch[1].trim();
      const parenInSpeaker = rawSpeakerPart.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
      const speaker = (parenInSpeaker ? parenInSpeaker[1] : rawSpeakerPart).trim();
      const delivery = (
        bracketMatch[2] ??
        parenInSpeaker?.[2] ??
        'স্বাভাবিক'
      ).trim();
      const text = bracketMatch[3].trim();
      activeHeader = null;
      // Never treat metadata/SFX/instruction tags like `[নির্দেশনা]: ...` or `[SFX]: ...` as a spoken character
      if (NON_SPEAKER_META_TAG_REGEX.test(normalizeBengaliText(speaker))) {
        continue;
      }
      if (text) {
        pushStoryCue(
          speaker,
          speaker === 'বর্ণনা' ||
            speaker === 'বর্ণনাকারী' ||
            delivery.includes('ন্যারেটর') ||
            delivery.includes('বর্ণনা') ||
            delivery.toLowerCase().includes('narrat'),
          delivery,
          text
        );
      }
      continue;
    }

    // 5. If preceded by a multiline `[বক্তা: ...]` or `[বর্ণনাকারী: ...]` header, attach spoken line to it
    if (activeHeader) {
      pushStoryCue(
        activeHeader.speaker,
        activeHeader.isNarration,
        activeHeader.delivery,
        line
      );
      activeHeader = null;
      continue;
    }

    // 6. Plain `স্পিকার: সংলাপ` or `স্পিকার (ভাব): সংলাপ` format
    const plainMatch = line.match(PLAIN_SPEAKER_REGEX);
    const candidateSpeaker = (plainMatch?.[1] ?? '').trim();
    const validPlainSpeaker =
      Boolean(plainMatch) &&
      candidateSpeaker.split(/\s+/).length <= 3 &&
      !NON_SPEAKER_META_TAG_REGEX.test(normalizeBengaliText(candidateSpeaker));

    if (plainMatch && validPlainSpeaker) {
      const speaker = plainMatch[1].trim();
      const delivery = (plainMatch[2] ?? 'স্বাভাবিক').trim();
      const text = plainMatch[3].trim();
      if (text) {
        pushStoryCue(
          speaker,
          delivery.includes('ন্যারেটর') ||
            delivery.includes('বর্ণনা') ||
            speaker === 'কথক' ||
            speaker === 'বর্ণনা' ||
            speaker === 'বর্ণনাকারী' ||
            speaker.toLowerCase() === 'narrator',
          delivery,
          text
        );
      }
      continue;
    }

    // 7. Plain narrative paragraph
    pushStoryCue(defaultNarratorSpeaker, true, 'কথক/স্বাভাবিক', line);
  }

  pushSection();

  // If no explicit episode headers and story is long (> 7500 chars), split cleanly on cue boundaries (~6000 chars each)
  const finalSections: Array<{ title: string; cues: ParsedRawCue[] }> = [];
  if (!hasExplicitEpisodes && sections.length === 1) {
    const allCues = sections[0].cues;
    const totalChars = allCues.reduce((sum, c) => sum + c.text.length, 0);
    if (totalChars > 7500) {
      let chunk: ParsedRawCue[] = [];
      let chunkLen = 0;
      let partIdx = startingEpisodeNumber;
      for (const cue of allCues) {
        if (chunk.length > 0 && chunkLen + cue.text.length > 6000) {
          finalSections.push({
            title: `পর্ব ${partIdx.toString().padStart(2, '0')}`,
            cues: chunk,
          });
          partIdx++;
          chunk = [];
          chunkLen = 0;
        }
        chunk.push(cue);
        chunkLen += cue.text.length;
      }
      if (chunk.length > 0) {
        finalSections.push({
          title: `পর্ব ${partIdx.toString().padStart(2, '0')}`,
          cues: chunk,
        });
      }
    } else {
      finalSections.push(sections[0]);
    }
  } else {
    finalSections.push(...sections);
  }

  return finalSections.map((section, idx) => {
    const epNum = startingEpisodeNumber + idx;
    const cues: ScriptCue[] = section.cues.map((c, cIdx) => ({
      id: `${storyId}-ep${epNum}-c${cIdx + 1}`,
      episode: epNum,
      pdfPage: 1,
      speaker: c.speaker,
      isNarration: c.isNarration,
      delivery: c.delivery,
      text: c.text,
    }));

    return {
      id: `${storyId}-ep-${epNum.toString().padStart(2, '0')}`,
      number: epNum,
      title: section.title,
      subtitle: 'অডিও গল্প',
      ambience,
      estimatedSeconds: estimateTrackSeconds(cues),
      cues,
    };
  });
}

/**
 * Cleans an already-saved custom story so ONLY the main story remains in cues
 * (moving any inline acting directions into `cue.delivery` and stripping metadata,
 * credits, dividers, episode tags, and stray brackets). Built-in stories are untouched.
 */
export function sanitizeStoryForStoryOnly(story: AudioStory): {
  story: AudioStory;
  changedTrackIds: string[];
} {
  if (story.isBuiltIn) {
    return { story, changedTrackIds: [] };
  }

  const changedTrackIds: string[] = [];
  const extractedDirections: ScriptCharacterDirection[] = [
    ...(story.characterDirections ?? []),
  ];

  const nextTracks = story.tracks.map((track) => {
    let trackChanged = false;
    const cleanedCues: ScriptCue[] = [];

    for (const cue of track.cues) {
      const rawText = String(cue.text || '');

      // If an already-saved cue holds a header character direction line (e.g. `১. নায়িকা — তরুণী কণ্ঠ...`),
      // absorb it into characterDirections instead of speaking it aloud.
      if (
        /^(?:[•●▪▫\-–—*]|\d+[.)]|[০-৯]+[.)])\s+/.test(rawText.trim()) &&
        /(?:কণ্ঠ|স্বরে|আবেগ|সংলাপ|বর্ণনা|ভয়েস|ভয়েস)/.test(rawText)
      ) {
        const parsedDirs = parseCharacterDirectionsFromHeader([rawText]);
        for (const d of parsedDirs) {
          if (
            !extractedDirections.some(
              (existing) =>
                normalizeBengaliText(existing.speaker) ===
                normalizeBengaliText(d.speaker)
            )
          ) {
            extractedDirections.push(d);
          }
        }
        trackChanged = true;
        continue;
      }

      if (isNonStoryMetaOrInstructionLine(rawText)) {
        trackChanged = true;
        continue;
      }

      const { cleanText, direction } = extractInlineActingDirection(rawText);
      if (!cleanText || isNonStoryMetaOrInstructionLine(cleanText)) {
        trackChanged = true;
        continue;
      }

      if (cleanText !== rawText.trim() || direction) {
        trackChanged = true;
      }

      const mergedDelivery = direction
        ? cue.delivery &&
          cue.delivery !== 'স্বাভাবিক' &&
          cue.delivery !== 'স্বাভাবিক সংলাপ' &&
          !cue.delivery.includes(direction)
          ? `${cue.delivery}, ${direction}`
          : direction || cue.delivery
        : cue.delivery;

      cleanedCues.push({
        ...cue,
        text: cleanText,
        delivery: mergedDelivery,
      });
    }

    if (trackChanged && cleanedCues.length > 0) {
      changedTrackIds.push(track.id);
      return {
        ...track,
        estimatedSeconds: estimateTrackSeconds(cleanedCues),
        cues: cleanedCues,
      };
    }

    return track;
  });

  if (changedTrackIds.length === 0) {
    return { story, changedTrackIds: [] };
  }

  return {
    story: {
      ...story,
      characterDirections:
        extractedDirections.length > 0 ? extractedDirections : story.characterDirections,
      tracks: nextTracks,
    },
    changedTrackIds,
  };
}
