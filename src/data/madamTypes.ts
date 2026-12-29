export type SpeakerId =
  | 'ইমু'
  | 'ম্যাডাম'
  | 'তপু'
  | 'তুহিন'
  | 'আবীর'
  | 'আজহার ভাই'
  | 'আইনা'
  | 'হোটেলবয়'
  | 'বরগুনার ছেলে'
  | string;

export type PrebuiltVoiceName = 'Puck' | 'Kore' | 'Fenrir' | 'Charon' | 'Zephyr';
export type SpeakerGender = 'male' | 'female';

export type AmbienceKind =
  | 'classroom'
  | 'shore_dusk'
  | 'hotel_night'
  | 'midnight_sea';

export interface SfxReference {
  id: string;
  url: string;
  license: string;
  credit: string;
  creator?: string;
  title?: string;
  labelBn?: string;
  durationMs?: number;
  source?: string;
  /** Optional English search keyword used by the Director on Openverse. */
  keyword?: string;
  /** Optional ambience/cue slot this SFX maps to (e.g. 'rain', 'thunder', 'door_knock'). */
  slot?: string;
  /** Event category following Director rules. */
  category?: 'event' | 'transition' | 'ambience';
  /** Line-boundary placement only (never mid-word). */
  placement?: 'before' | 'after' | 'between';
  /** Optional specific cue ID inside the track where this SFX should fire. */
  cueId?: string;
  /** Whether this SFX cue is kept enabled (defaults to true). */
  enabled?: boolean;
}

export type EmotionIntensity = 'low' | 'medium' | 'high';
export type SpeechPace = 'slow' | 'normal' | 'fast';

export interface ScriptCue {
  id: string;
  episode: number;
  pdfPage: number;
  speaker: SpeakerId;
  isNarration: boolean;
  delivery: string;
  text: string;
  /** Optional Director-assigned emotion label (e.g. রাগ, ভয়, কান্না, হাসি, ফিসফিস, উত্তেজনা). */
  emotion?: string;
  /** Optional emotion intensity scaled by user Settings "আবেগের মাত্রা". */
  intensity?: EmotionIntensity;
  /** Optional speaking pace for TTS delivery. */
  pace?: SpeechPace;
  /** Optional safe inline vocal tags for Gemini 3.8 TTS (e.g. whispers, sighs, laughs, gasps). */
  inlineTags?: string[];
  /** Optional natural pause after this line in milliseconds (e.g. 200-1200). */
  pauseAfterMs?: number;
  reconciledNote?: string;
  sfxRef?: SfxReference;
}

export interface EpisodeMeta {
  number: number;
  titleBn: string;
  subtitleBn: string;
  pdfPages: string;
  setting: string;
  ambience: AmbienceKind;
  summary: string;
}

export interface VoiceCastProfile {
  speaker: SpeakerId;
  roleTitle: string;
  voiceDescription: string;
  prebuiltVoice: PrebuiltVoiceName;
  gender?: SpeakerGender;
  styleDirective: string;
}

export interface ReconciliationItem {
  id: string;
  episode: number;
  pdfPage: number;
  kind: 'restored_line' | 'restored_word' | 'speaker_fix' | 'typo_fix';
  summaryBn: string;
  detailBn: string;
}

export interface StoryTrack {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  ambience: AmbienceKind;
  estimatedSeconds: number;
  cues: ScriptCue[];
  /** Metadata-only references to external Openverse SFX (never embeds audio bytes). */
  sfxRefs?: SfxReference[];
}

export interface ScriptCharacterDirection {
  speaker: string;
  gender?: SpeakerGender;
  prebuiltVoice?: PrebuiltVoiceName;
  direction: string;
  /** Optional default acting style passed to Gemini speech_metadata.style for this character. */
  defaultStyle?: string;
}

export interface AudioStory {
  id: string;
  title: string;
  author: string;
  subtitle: string;
  category?: string;
  description?: string;
  coverImage?: string;
  defaultVoice: PrebuiltVoiceName;
  characterDirections?: ScriptCharacterDirection[];
  isBuiltIn: boolean;
  createdAt: string;
  tracks: StoryTrack[];
}
