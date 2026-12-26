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
  PETNIR_JAMAI_STORY,
  EK_MUTHO_BHALOBASHA_STORY,
  OSHORIRI_STORY,
  NOKUL_STORY,
  SOLAIMANER_PORA_STORY,
  ...HAWAI_MITHAI_STORIES,
];

const ALL_KNOWN_VOICE_CAST = [
  ...VOICE_CAST,
  ...PETNIR_JAMAI_VOICE_CAST,
  ...EK_MUTHO_BHALOBASHA_VOICE_CAST,
  ...OSHORIRI_VOICE_CAST,
  ...NOKUL_VOICE_CAST,
  ...SOLAIMANER_PORA_VOICE_CAST,
  ...HAWAI_MITHAI_VOICE_CAST,
];

export function isFemaleVoiceName(voice: PrebuiltVoiceName): boolean {
  return voice === 'Kore' || voice === 'Zephyr';
}

const FEMALE_ROLE_SUFFIX_KEYWORDS = [
  'মা',
  'আম্মু',
  'আম্মা',
  'বোন',
  'ছোটবোন',
  'আপু',
  'আপা',
  'দিদি',
  'বৌদি',
  'স্ত্রী',
  'বউ',
  'ভাবী',
  'নানী',
  'দাদী',
  'খালা',
  'ফুফু',
  'মামী',
  'কাকি',
  'কন্যা',
  'মেয়ে',
  'মেয়ে',
  'শাশুড়ি',
  'mother',
  'mom',
  'sister',
  'wife',
  'daughter',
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
  'পুত্র',
  'ছেলে',
  'মিয়া',
  'মিঞা',
  'প্রহরী',
  'স্যার',
  'পুরুষ',
  'নায়ক',
  'বন্ধু',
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
];

const FEMALE_SPEAKER_KEYWORDS = [
  'নারী',
  'মেয়ে',
  'মেয়ে',
  'মহিলা',
  'তরুণী',
  'পেত্নী',
  'নায়িকা',
  'নায়িকা',
  'সুমু',
  'তাসনি',
  'রহিমা',
  'জয়া',
  'মা',
  'আম্মু',
  'আম্মা',
  'আপু',
  'আপা',
  'বোন',
  'ছোটবোন',
  'দিদি',
  'বৌদি',
  'ম্যাডাম',
  'আইনা',
  'তুলি',
  'স্ত্রী',
  'বউ',
  'ভাবী',
  'নানী',
  'দাদী',
  'খালা',
  'ফুফু',
  'মামী',
  'কাকি',
  'ছাত্রী',
  'রাণী',
  'কন্যা',
  'প্রিয়া',
  'শাশুড়ি',
  'female',
  'woman',
  'girl',
  'lady',
  'madam',
  'sister',
  'mother',
  'mom',
  'wife',
  'daughter',
  'queen',
  'princess',
  'mrs',
  'miss',
];

const MALE_SPEAKER_KEYWORDS = [
  'পুরুষ',
  'ছেলে',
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
  'স্যার',
  'ছাত্র',
  'হোটেলবয়',
  'বয়',
  'কাকা',
  'স্বামী',
  'পুত্র',
  'রাজা',
  'নায়ক',
  'ভূত',
  'প্রহরী',
  'গফুর',
  'মিয়া',
  'বন্ধু',
  'ইমু',
  'তপু',
  'তুহিন',
  'আবীর',
  'আজহার',
  'ইয়াসির',
  'ইয়াসির',
  'জাবির',
  'তালহা',
  'দাদাভাই',
  'শালাবাবু',
  'হুজুর',
  'male',
  'man',
  'boy',
  'guy',
  'sir',
  'mr',
  'brother',
  'father',
  'dad',
  'husband',
  'son',
  'king',
  'prince',
  'hero',
  'ghost',
  'guard',
  'friend',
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

function endsWithAnyToken(text: string, keywords: string[]): boolean {
  const normText = normalizeBengaliText(text);
  const words = normText.split(/[\s()\-—/]+/).filter(Boolean);
  const lastWord = words[words.length - 1] ?? normText;
  return keywords.some((kw) => {
    const normKw = normalizeBengaliText(kw);
    return lastWord === normKw || lastWord.endsWith(normKw);
  });
}

export interface CharacterVoiceOverrideLike {
  speaker: string;
  roleTitle?: string;
  gender: SpeakerGender;
  prebuiltVoice: PrebuiltVoiceName;
  styleDirective: string;
  pronunciationNotes?: string;
}

export function resolveVoiceForSpeaker(
  speaker: string,
  fallbackVoice: PrebuiltVoiceName = 'Puck',
  overrides?: CharacterVoiceOverrideLike[],
  storyDirections?: ScriptCharacterDirection[]
): {
  prebuiltVoice: PrebuiltVoiceName;
  styleDirective: string;
  gender: SpeakerGender;
  pronunciationNotes?: string;
} {
  const cleanSpeaker = speaker.trim();
  const normCleanSpeaker = normalizeBengaliText(cleanSpeaker);
  if (overrides && overrides.length > 0) {
    const custom = overrides.find(
      (v) => normalizeBengaliText(v.speaker) === normCleanSpeaker
    );
    if (custom) {
      return {
        prebuiltVoice: custom.prebuiltVoice,
        styleDirective: custom.styleDirective,
        gender: custom.gender,
        pronunciationNotes: custom.pronunciationNotes,
      };
    }
  }

  // Script-level character directions (extracted from header cast/direction notes)
  const storyDir =
    storyDirections && storyDirections.length > 0
      ? storyDirections.find(
          (d) => normalizeBengaliText(d.speaker) === normCleanSpeaker
        )
      : undefined;

  const known = ALL_KNOWN_VOICE_CAST.find(
    (v) => normalizeBengaliText(v.speaker) === normCleanSpeaker
  );
  if (known) {
    const gender: SpeakerGender =
      storyDir?.gender ??
      known.gender ??
      (isFemaleVoiceName(known.prebuiltVoice) ? 'female' : 'male');
    return {
      prebuiltVoice: storyDir?.prebuiltVoice ?? known.prebuiltVoice,
      styleDirective: storyDir?.direction || known.styleDirective,
      gender,
    };
  }

  if (storyDir?.prebuiltVoice) {
    const gender: SpeakerGender =
      storyDir.gender ?? (isFemaleVoiceName(storyDir.prebuiltVoice) ? 'female' : 'male');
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

  const normalized = normCleanSpeaker.toLowerCase();

  // Check explicit possessive role suffixes first (e.g. "পেত্নীর বাবা" -> male, "নায়কের মা" -> female)
  const explicitMaleRole = endsWithAnyToken(normalized, MALE_ROLE_SUFFIX_KEYWORDS);
  const explicitFemaleRole = endsWithAnyToken(
    normalized,
    FEMALE_ROLE_SUFFIX_KEYWORDS
  );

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
      prebuiltVoice: matureMale ? 'Charon' : roughMale ? 'Fenrir' : 'Puck',
      styleDirective: 'Expressive dramatic male character voice',
      gender: 'male',
    };
  }

  if (
    explicitFemaleRole ||
    FEMALE_SPEAKER_KEYWORDS.some((kw) =>
      normalized.includes(normalizeBengaliText(kw).toLowerCase())
    )
  ) {
    const softFemale =
      normalized.includes('মেয়ে') ||
      normalized.includes('বোন') ||
      normalized.includes('ছোট') ||
      normalized.includes('তরুণী') ||
      normalized.includes('পেত্নী') ||
      normalized.includes('girl') ||
      normalized.includes('sister') ||
      normalized.includes('আইনা') ||
      normalized.includes('নায়িকা') ||
      normalized.includes('সুমু') ||
      normalized.includes('জয়া');
    return {
      prebuiltVoice: softFemale && !explicitFemaleRole ? 'Zephyr' : 'Kore',
      styleDirective: 'Expressive dramatic female character voice',
      gender: 'female',
    };
  }

  if (
    MALE_SPEAKER_KEYWORDS.some((kw) =>
      normalized.includes(normalizeBengaliText(kw).toLowerCase())
    )
  ) {
    const matureMale =
      normalized.includes('বাবা') ||
      normalized.includes('দাদা') ||
      normalized.includes('চাচা') ||
      normalized.includes('স্যার') ||
      normalized.includes('ভাই') ||
      normalized.includes('মিয়া') ||
      normalized.includes('গফুর') ||
      normalized.includes('ভূত ২') ||
      normalized.includes('father') ||
      normalized.includes('sir');
    const secondaryMale =
      normalized.includes('ভূত ১') ||
      normalized.includes('প্রহরী') ||
      normalized.includes('বন্ধু') ||
      normalized.includes('friend');
    return {
      prebuiltVoice: matureMale ? 'Charon' : secondaryMale ? 'Fenrir' : 'Puck',
      styleDirective: 'Expressive dramatic male character voice',
      gender: 'male',
    };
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
 * - Automatically detects custom female-narrated scripts (e.g. stories with নায়িকা
 *   protagonist or female first-person narration markers like আমার বর / নতুন বউ)
 *   even if imported earlier with default Puck.
 */
export function inferStoryDefaultVoice(story: AudioStory): PrebuiltVoiceName {
  if (story.isBuiltIn) return story.defaultVoice;
  if (isFemaleVoiceName(story.defaultVoice)) return story.defaultVoice;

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
      const known = ALL_KNOWN_VOICE_CAST.find(
        (v) => normalizeBengaliText(v.speaker) === normalizeBengaliText(speaker)
      );
      const custom = overrides?.find(
        (v) => normalizeBengaliText(v.speaker) === normalizeBengaliText(speaker)
      );
      const resolved = resolveVoiceForSpeaker(
        speaker,
        effectiveDefaultVoice,
        overrides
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
  /^(?:[━─═=\[\(]*\s*)?(?:স্ক্রিপ্ট\s*শুরু|মূল\s*স্ক্রিপ্ট|গল্প\s*শুরু|SCRIPT\s*START|STORY\s*START|DIALOGUE\s*START)(?:\s*[━─═=\]\)]*)?$/i;
const SCRIPT_END_REGEX =
  /^(?:[━─═=\[\(]*\s*)?(?:স্ক্রিপ্ট\s*শেষ|সমাপ্ত|ইতি|SCRIPT\s*END|END\s*OF\s*SCRIPT|THE\s*END)(?:\s*[━─═=\]\)]*)?$/i;
const INSTRUCTION_SECTION_HEADER_REGEX =
  /^(?:[━─═=\[\(#*]*\s*)?(?:চরিত্র\s*ও\s*ভ[য়েয়]স\s*নির্দেশনা|সম্পাদনা[\s\-–—]*নীতি|প্রোডাকশন\s*নির্দেশনা|নির্দেশনা|ভ[য়েয়]স\s*কাস্ট|কণ্ঠ\s*তালিকা|চরিত্র\s*পরিচিতি|অভিন[য়েয়]\s*নির্দেশনা|সাউন্ড\s*নির্দেশনা|PRODUCTION\s*(?:NOTES?|INSTRUCTIONS?|GUIDELINES?)|VOICE\s*CAST|CAST\s*LIST|CHARACTER\s*(?:LIST|NOTES?)|PERFORMANCE\s*(?:NOTES?|RULES?)|AUDIO\s*DIRECTIONS?)(?:\s*[:：\-—]*\s*[━─═=\]\)]*)?$/i;
const METADATA_SUBTITLE_REGEX =
  /^(?:অডিওবুকের\s*জন্য\s*সাজানো\s*স্ক্রিপ্ট|অডিও\s*ড্রামা\s*স্ক্রিপ্ট|অডিওবুক\s*স্ক্রিপ্ট(?:\s*[—\-–]\s*সম্পাদিত\s*খস[ড়াড়])?|AUDIOBOOK\s*SCRIPT|AUDIO\s*DRAMA\s*SCRIPT)$/i;
const STAGE_OR_SFX_LINE_REGEX =
  /^[\[(]\s*(?:SFX|BGM|MUSIC|SOUND|PAUSE|SILENCE|AMBIENCE|FX|NOTE|DIRECTION|SCENE|FADE|CUT|মিউজিক|আবহ|সাউন্ড|বিরতি|নীরবতা|নির্দেশনা|দৃশ্য\s*পরিবর্তন|ব্যাকগ্রাউন্ড)[^\]\)]*[\])]$/i;
const INLINE_STAGE_REGEX =
  /\[\s*(?:SFX|BGM|MUSIC|SOUND|PAUSE|SILENCE|AMBIENCE|FX|মিউজিক|আবহ|সাউন্ড|বিরতি|নির্দেশনা|দৃশ্য\s*পরিবর্তন|ব্যাকগ্রাউন্ড)\s*[:：\-—]?[^\]]*\]/gi;

const INLINE_ACTING_CUE_KEYWORD_REGEX =
  /(?:ফিসফিস|রাগী|রাগান্বিত|রাগে|শান্ত|নরম|কোমল|কঠোর|গম্ভীর|উত্তেজিত|ভীতু|ভয়ে|ভয়ে|আতঙ্কিত|অবাক|বিস্মিত|দুঃখী|দুঃখে|বেদনা|কাতর|কান্না|কাঁদতে|কাঁদা|হেসে|হাসতে|হাসি|মুচকি|দীর্ঘশ্বাস|চিৎকার|চেঁচিয়ে|চেঁচিয়ে|ধীরে|আস্তে|দ্রুত|জোরে|নিচু|উঁচু|নীরবতা|নিরবতা|বিরতি|থেমে|আবেগ|স্বাভাবিক|প্রাণবন্ত|কণ্ঠে|স্বরে|ভঙ্গিতে|সুরে|টানে|হাস্যরস|ব্যঙ্গ|ঠাট্টা|কৌতুক|ভদ্র|সংযত|অস্পষ্ট|হাঁপাতে|কাঁপতে|whisper|angry|angrily|sad|sadly|laugh|giggle|chuckle|cry|crying|sob|sigh|softly|quietly|calmly|loudly|shout|scream|nervous|scared|shocked|surprised|excited|serious|sarcastic|pause|beat|silence|music|sfx|bgm|tone|voice)/i;

const EMBEDDED_CREDIT_LINE_REGEX =
  /^(?:মূল\s*লেখা|লেখা|রচনা|কপিরাইট|সম্পাদনা|কণ্ঠ|ভয়েস\s*নির্দেশনা|অভিনয়\s*নির্দেশনা|সাউন্ড\s*নির্দেশনা|নির্দেশনা|বক্তা\s*অনির্ধারিত|Author|Written\s*by|Credit|Stage\s*direction|Voice\s*note|Audio\s*cue|SFX|BGM)\s*[:：ঃ]/i;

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
  if (/OCR-এ\s*অস্পষ্ট|রেকর্ডিংয়ের\s*আগে|বানান\s*যাচাই\s*প্রয়োজন|গল্পের\s*ঘটনা\s*বা\s*সংলাপ\s*বাদ/i.test(t)) {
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
  text = text.replace(/\[([^\[\]]{1,60})\]/g, (full, inner: string) => {
    const trimmed = inner.trim();
    if (!trimmed) return ' ';
    // Preserve legitimate religious/source citations like [সুরা শুরা :আয়াত ৪৯-৫০]? Strip bracket chars only.
    if (/^(?:সুরা|সূরা|আয়াত|আয়াত|হাদিস)/i.test(trimmed)) {
      return ' ';
    }
    if (INLINE_ACTING_CUE_KEYWORD_REGEX.test(trimmed)) {
      extractedDirections.push(trimmed);
      return ' ';
    }
    // Any short bracketed tag inside dialogue is likely a stage direction / OCR artifact — remove it
    if (trimmed.split(/\s+/).length <= 5) {
      return ' ';
    }
    return trimmed;
  });

  // Extract & strip parenthetical acting/emotion directions like (ফিসফিস করে), (হেসে), (whispers)
  text = text.replace(/\(([^()]{1,60})\)/g, (full, inner: string) => {
    const trimmed = inner.trim();
    if (!trimmed) return ' ';
    if (/^(?:চলবে|সমাপ্ত|OCR)/i.test(trimmed)) {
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
      dirLower.includes('নারী') ||
      dirLower.includes('মহিলা') ||
      dirLower.includes('মেয়ে') ||
      dirLower.includes('মেয়ে') ||
      dirLower.includes('নায়িকা') ||
      dirLower.includes('female') ||
      dirLower.includes('woman') ||
      dirLower.includes('girl');
    const asksMale =
      dirLower.includes('পুরুষ') ||
      dirLower.includes('ছেলে') ||
      dirLower.includes('তরুণ ') ||
      dirLower.includes('যুবক') ||
      dirLower.includes('male') ||
      dirLower.includes('man') ||
      dirLower.includes('boy');

    let gender: SpeakerGender | undefined;
    let prebuiltVoice: PrebuiltVoiceName | undefined;

    if (asksFemale && (!asksMale || dirLower.includes('তরুণী'))) {
      gender = 'female';
      const youngOrSoft =
        dirLower.includes('তরুণী') ||
        dirLower.includes('কোমল') ||
        dirLower.includes('মিষ্টি') ||
        dirLower.includes('মেয়ে') ||
        dirLower.includes('girl') ||
        dirLower.includes('young');
      prebuiltVoice = youngOrSoft ? 'Zephyr' : 'Kore';
    } else if (asksMale) {
      gender = 'male';
      const deepOrOlder =
        dirLower.includes('মাঝবয়সী') ||
        dirLower.includes('মধ্যবয়স্ক') ||
        dirLower.includes('গম্ভীর') ||
        dirLower.includes('বৃদ্ধ') ||
        dirLower.includes('কর্তৃত্বপূর্ণ') ||
        dirLower.includes('deep') ||
        dirLower.includes('mature') ||
        dirLower.includes('older');
      const roughOrSecondary =
        dirLower.includes('রুক্ষ') ||
        dirLower.includes('রাগী') ||
        dirLower.includes('rough') ||
        dirLower.includes('gruff');
      prebuiltVoice = deepOrOlder
        ? 'Charon'
        : roughOrSecondary
          ? 'Fenrir'
          : 'Puck';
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
        /^\[(?:বক্তা|বর্ণনাকারী|চরিত্র|সংলাপ|Speaker|Narrator)\s*[:：]/i.test(
          trimmed
        );
      if (isSpeakerCueStart) {
        inInstructionBlock = false;
      } else if (isBulletOrNumberedRule) {
        strippedInstructionsCount++;
        continue;
      } else {
        // Non-bulleted paragraph ends the instruction block
        inInstructionBlock = false;
      }
    }

    // Skip standalone SFX / BGM / stage direction / metadata lines
    if (
      STAGE_OR_SFX_LINE_REGEX.test(trimmed) ||
      EMBEDDED_CREDIT_LINE_REGEX.test(trimmed) ||
      CONTINUED_OR_END_REGEX.test(trimmed) ||
      DIVIDER_LINE_REGEX.test(trimmed)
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
const BRACKET_TAG_REGEX = /^\[([^\]]+?)(?:\s*-\s*([^\]]+))?\]\s*[:：]\s*(.+)$/;
const PLAIN_SPEAKER_REGEX =
  /^([^:\n।?!0-9"“”'‘’\[][^\n:।?!]{0,26}?)(?:\s*(?:-|—|\()\s*([^:\n)]+)\)?)?\s*[:：]\s+(.+)$/;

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
      !/^(?:https?|শিরোনাম|লেখক|লেখা|মূল\s*লেখা|রচনা|Title|Author|Note|SFX|BGM|নির্দেশনা)$/i.test(
        candidateSpeaker
      );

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
