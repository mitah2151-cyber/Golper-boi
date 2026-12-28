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
  title?: string;
  durationMs?: number;
  source?: string;
  /** Optional ambience/cue slot this SFX maps to (e.g. 'rain', 'thunder', 'door_knock'). */
  slot?: string;
  /** Optional specific cue ID inside the track where this SFX should fire. */
  cueId?: string;
}

export interface ScriptCue {
  id: string;
  episode: number;
  pdfPage: number;
  speaker: SpeakerId;
  isNarration: boolean;
  delivery: string;
  text: string;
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
