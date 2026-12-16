import {
  ALL_SCRIPT_CUES,
  EPISODES_META,
  VOICE_CAST,
} from './madamScript';
import type {
  AmbienceKind,
  AudioStory,
  PrebuiltVoiceName,
  ScriptCue,
  SpeakerGender,
  StoryTrack,
} from './madamTypes';
import {
  PETNIR_JAMAI_STORY,
  PETNIR_JAMAI_VOICE_CAST,
} from './petnirJamaiStory';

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

export const BUILTIN_STORIES: AudioStory[] = [MADAM_STORY, PETNIR_JAMAI_STORY];

const ALL_KNOWN_VOICE_CAST = [...VOICE_CAST, ...PETNIR_JAMAI_VOICE_CAST];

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
  'পেত্নী',
  'নায়িকা',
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

function endsWithAnyToken(text: string, keywords: string[]): boolean {
  const words = text.split(/[\s()\-—/]+/).filter(Boolean);
  const lastWord = words[words.length - 1] ?? text;
  return keywords.some((kw) => lastWord === kw || lastWord.endsWith(kw));
}

export function resolveVoiceForSpeaker(
  speaker: string,
  fallbackVoice: PrebuiltVoiceName = 'Puck'
): {
  prebuiltVoice: PrebuiltVoiceName;
  styleDirective: string;
  gender: SpeakerGender;
} {
  const cleanSpeaker = speaker.trim();
  const known = ALL_KNOWN_VOICE_CAST.find((v) => v.speaker === cleanSpeaker);
  if (known) {
    const gender: SpeakerGender =
      known.gender ?? (isFemaleVoiceName(known.prebuiltVoice) ? 'female' : 'male');
    return {
      prebuiltVoice: known.prebuiltVoice,
      styleDirective: known.styleDirective,
      gender,
    };
  }

  const normalized = cleanSpeaker.toLowerCase();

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
    FEMALE_SPEAKER_KEYWORDS.some((kw) => normalized.includes(kw))
  ) {
    const softFemale =
      normalized.includes('মেয়ে') ||
      normalized.includes('মেয়ে') ||
      normalized.includes('বোন') ||
      normalized.includes('ছোট') ||
      normalized.includes('পেত্নী') ||
      normalized.includes('girl') ||
      normalized.includes('sister') ||
      normalized.includes('আইনা') ||
      normalized.includes('জয়া');
    return {
      prebuiltVoice: softFemale && !explicitFemaleRole ? 'Zephyr' : 'Kore',
      styleDirective: 'Expressive dramatic female character voice',
      gender: 'female',
    };
  }

  if (MALE_SPEAKER_KEYWORDS.some((kw) => normalized.includes(kw))) {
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
      fallbackGender === 'female'
        ? 'Natural expressive female storytelling narrator voice'
        : 'Natural expressive male storytelling narrator voice',
    gender: fallbackGender,
  };
}

export interface ExtractedScriptInfo {
  title: string;
  author: string;
  bodyLines: string[];
  strippedInstructionsCount: number;
}

const DIVIDER_LINE_REGEX = /^[━─═\-_*•·=~\s]{3,}$/;
const SCRIPT_START_REGEX =
  /^(?:[━─═\[\(]*\s*)?(?:স্ক্রিপ্ট\s*শুরু|মূল\s*স্ক্রিপ্ট|গল্প\s*শুরু|SCRIPT\s*START|STORY\s*START|DIALOGUE\s*START)(?:\s*[━─═\]\)]*)?$/i;
const SCRIPT_END_REGEX =
  /^(?:[━─═\[\(]*\s*)?(?:স্ক্রিপ্ট\s*শেষ|সমাপ্ত|ইতি|SCRIPT\s*END|END\s*OF\s*SCRIPT|THE\s*END)(?:\s*[━─═\]\)]*)?$/i;
const INSTRUCTION_SECTION_HEADER_REGEX =
  /^(?:[━─═\[\(#*]*\s*)?(?:প্রোডাকশন\s*নির্দেশনা|নির্দেশনা|ভয়েস\s*কাস্ট|ভয়েস\s*কাস্ট|কণ্ঠ\s*তালিকা|চরিত্র\s*পরিচিতি|অভিনয়\s*নির্দেশনা|সাউন্ড\s*নির্দেশনা|PRODUCTION\s*(?:NOTES?|INSTRUCTIONS?|GUIDELINES?)|VOICE\s*CAST|CAST\s*LIST|CHARACTER\s*(?:LIST|NOTES?)|PERFORMANCE\s*(?:NOTES?|RULES?)|AUDIO\s*DIRECTIONS?)(?:\s*[:：\-—]*\s*[━─═\]\)]*)?$/i;
const METADATA_SUBTITLE_REGEX =
  /^(?:অডিওবুকের\s*জন্য\s*সাজানো\s*স্ক্রিপ্ট|অডিও\s*ড্রামা\s*স্ক্রিপ্ট|অডিওবুক\s*স্ক্রিপ্ট|AUDIOBOOK\s*SCRIPT|AUDIO\s*DRAMA\s*SCRIPT)$/i;
const STAGE_OR_SFX_LINE_REGEX =
  /^[\[(]\s*(?:SFX|BGM|MUSIC|SOUND|PAUSE|SILENCE|AMBIENCE|FX|NOTE|DIRECTION|SCENE|FADE|CUT|মিউজিক|আবহ|সাউন্ড|বিরতি|নীরবতা|নির্দেশনা|দৃশ্য\s*পরিবর্তন|ব্যাকগ্রাউন্ড)[^\]\)]*[\])]$/i;
const INLINE_STAGE_REGEX =
  /\[\s*(?:SFX|BGM|MUSIC|SOUND|PAUSE|SILENCE|AMBIENCE|FX|মিউজিক|আবহ|সাউন্ড|বিরতি|নির্দেশনা)\s*[:：\-—]?[^\]]*\]/gi;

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

    const authorMatch = t.match(/^(?:লেখক|লেখা|রচনা|Author|Written\s*by|By)\s*[:：]\s*(.+)$/i);
    if (authorMatch && !author) {
      author = authorMatch[1].trim();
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

    // Skip standalone SFX / BGM / stage direction lines
    if (STAGE_OR_SFX_LINE_REGEX.test(trimmed)) {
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

  return {
    title,
    author,
    bodyLines,
    strippedInstructionsCount,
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
  /^(?:\[?\s*(?:পর্ব|অধ্যায়|অধ্যায়|Episode|Part|Chapter)\s*[-—:\s]*[০-৯0-9]+[^\n]*\]?)$/i;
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
      currentSectionTitle = line.replace(/^\[|\]$/g, '').trim();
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
        currentCues.push({
          speaker: speakerName,
          isNarration,
          delivery: isNarration ? 'বর্ণনাকারী/স্বাভাবিক' : 'স্বাভাবিক সংলাপ',
          text: spokenText,
        });
      }
      continue;
    }

    // 4. Bracket format `[স্পিকার - ভাব]: সংলাপ`
    const bracketMatch = line.match(BRACKET_TAG_REGEX);
    if (bracketMatch) {
      const speaker = bracketMatch[1].trim();
      const delivery = (bracketMatch[2] ?? 'স্বাভাবিক').trim();
      const text = bracketMatch[3].trim();
      activeHeader = null;
      if (text) {
        currentCues.push({
          speaker,
          isNarration:
            delivery.includes('ন্যারেটর') ||
            delivery.includes('বর্ণনা') ||
            delivery.toLowerCase().includes('narrat'),
          delivery,
          text,
        });
      }
      continue;
    }

    // 5. If preceded by a multiline `[বক্তা: ...]` or `[বর্ণনাকারী: ...]` header, attach spoken line to it
    if (activeHeader) {
      currentCues.push({
        speaker: activeHeader.speaker,
        isNarration: activeHeader.isNarration,
        delivery: activeHeader.delivery,
        text: line,
      });
      activeHeader = null;
      continue;
    }

    // 6. Plain `স্পিকার: সংলাপ` format
    const plainMatch = line.match(PLAIN_SPEAKER_REGEX);
    const candidateSpeaker = (plainMatch?.[1] ?? '').trim();
    const validPlainSpeaker =
      Boolean(plainMatch) &&
      candidateSpeaker.split(/\s+/).length <= 3 &&
      !/^(?:https?|শিরোনাম|লেখক|লেখা|রচনা|Title|Author|Note|SFX|BGM)$/i.test(
        candidateSpeaker
      );

    if (plainMatch && validPlainSpeaker) {
      const speaker = plainMatch[1].trim();
      const delivery = (plainMatch[2] ?? 'স্বাভাবিক').trim();
      const text = plainMatch[3].trim();
      if (text) {
        currentCues.push({
          speaker,
          isNarration:
            delivery.includes('ন্যারেটর') ||
            delivery.includes('বর্ণনা') ||
            speaker === 'কথক' ||
            speaker.toLowerCase() === 'narrator',
          delivery,
          text,
        });
      }
      continue;
    }

    // 7. Plain narrative paragraph
    currentCues.push({
      speaker: defaultNarratorSpeaker,
      isNarration: true,
      delivery: 'কথক/স্বাভাবিক',
      text: line,
    });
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
