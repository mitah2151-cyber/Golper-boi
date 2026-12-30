import type { EpisodeMeta, ScriptCue, SfxReference } from '../data/madamTypes';
import {
  ensureSfxCachedAndGetUrl,
  getSlotBinding,
} from '../services/sfxCacheService';
import type { SfxLevelMode } from '../services/userLibraryService';

export type AmbienceKind = EpisodeMeta['ambience'];

export type AtmosphereMood =
  | 'horror_river'
  | 'horror_storm'
  | 'horror_forest'
  | 'morning_calm'
  | 'romantic_dusk'
  | 'classroom'
  | 'shore_dusk'
  | 'hotel_night';

export type LoopBedKind = 'rain' | 'night' | 'sea' | 'morning' | 'crowd';

export type SceneSfxKind =
  | 'footsteps'
  | 'water_footsteps'
  | 'night_crickets'
  | 'eerie_laugh'
  | 'crowd_laugh'
  | 'door_knock'
  | 'message_ding'
  | 'breathing_pant'
  | 'thunder'
  | 'thunder_loud'
  | 'rain_gust'
  | 'heartbeat'
  | 'water_splash'
  | 'match_fire'
  | 'fall_thud'
  | 'morning_birds'
  | 'paper_turn'
  | 'applause'
  | 'scream'
  | 'halloween'
  | 'beast'
  | 'zombie'
  | 'gunshot'
  | 'vomit'
  | 'tense'
  | 'swoosh'
  | 'transition'
  | 'bell'
  | 'tabla';

export interface AtmosphereSnapshot {
  mood: AtmosphereMood;
  moodLabelBn: string;
  moodLabelEn: string;
  activeLoopBed: LoopBedKind | null;
  activeLoopLabelBn: string | null;
  activeLoopLabelEn: string | null;
  activeSfxLabelBn: string | null;
  activeSfxLabelEn: string | null;
}

const DEFAULT_AMBIENCE_VOLUME = 0.25; // 25% relative to voice volume (audible on phone speakers)

export const SFX_SLOT_OPTIONS: Array<{
  slot: string;
  labelBn: string;
  kind: 'loop' | 'oneshot';
  defaultQuery: string;
}> = [
  { slot: 'rain', labelBn: 'বৃষ্টি (লুপ)', kind: 'loop', defaultQuery: 'rain' },
  { slot: 'night', labelBn: 'রাতের আবহ (লুপ)', kind: 'loop', defaultQuery: 'night crickets' },
  { slot: 'sea', labelBn: 'সমুদ্রের ঢেউ (লুপ)', kind: 'loop', defaultQuery: 'ocean waves' },
  { slot: 'morning', labelBn: 'সকালের পাখি (লুপ)', kind: 'loop', defaultQuery: 'morning birds' },
  { slot: 'crowd', labelBn: 'ভিড়ের কোলাহল (লুপ)', kind: 'loop', defaultQuery: 'crowd ambience' },
  { slot: 'door_knock', labelBn: 'দরজায় ধাক্কা', kind: 'oneshot', defaultQuery: 'door knock' },
  { slot: 'message_ding', labelBn: 'মেসেজ/নোটিফিকেশন', kind: 'oneshot', defaultQuery: 'notification ding' },
  { slot: 'bell', labelBn: 'ঘণ্টা', kind: 'oneshot', defaultQuery: 'bell' },
  { slot: 'thunder', labelBn: 'বজ্রপাত', kind: 'oneshot', defaultQuery: 'thunder' },
  { slot: 'thunder_loud', labelBn: 'তীব্র বজ্রপাত', kind: 'oneshot', defaultQuery: 'loud thunder' },
  { slot: 'footsteps', labelBn: 'হাঁটার শব্দ', kind: 'oneshot', defaultQuery: 'footsteps' },
  { slot: 'heartbeat', labelBn: 'হৃদস্পন্দন', kind: 'oneshot', defaultQuery: 'heartbeat' },
  { slot: 'breathing_pant', labelBn: 'ভারী শ্বাস', kind: 'oneshot', defaultQuery: 'heavy breathing' },
  { slot: 'eerie_laugh', labelBn: 'ভয়ংকর হাসি', kind: 'oneshot', defaultQuery: 'evil laugh' },
  { slot: 'crowd_laugh', labelBn: 'হাসির রোল', kind: 'oneshot', defaultQuery: 'crowd laugh' },
  { slot: 'paper_turn', labelBn: 'কাগজ / পাতা উল্টানো', kind: 'oneshot', defaultQuery: 'paper page turn' },
  { slot: 'applause', labelBn: 'হাততালি', kind: 'oneshot', defaultQuery: 'applause' },
  { slot: 'scream', labelBn: 'চিৎকার', kind: 'oneshot', defaultQuery: 'scream' },
  { slot: 'halloween', labelBn: 'ভৌতিক আবহ', kind: 'oneshot', defaultQuery: 'creepy horror' },
  { slot: 'beast', labelBn: 'গর্জন', kind: 'oneshot', defaultQuery: 'monster growl' },
  { slot: 'zombie', labelBn: 'অশরীরী শব্দ', kind: 'oneshot', defaultQuery: 'zombie' },
  { slot: 'gunshot', labelBn: 'গুলি', kind: 'oneshot', defaultQuery: 'gunshot' },
  { slot: 'vomit', labelBn: 'বমির শব্দ', kind: 'oneshot', defaultQuery: 'cough gag' },
  { slot: 'tense', labelBn: 'রহস্যময় মুহূর্ত', kind: 'oneshot', defaultQuery: 'suspense hit' },
  { slot: 'swoosh', labelBn: 'হঠাৎ বাতাস', kind: 'oneshot', defaultQuery: 'whoosh wind' },
  { slot: 'transition', labelBn: 'দৃশ্য বদল', kind: 'oneshot', defaultQuery: 'cinematic transition' },
  { slot: 'tabla', labelBn: 'তবলা', kind: 'oneshot', defaultQuery: 'tabla' },
];

const LOOP_BED_LABELS: Record<LoopBedKind, { bn: string; en: string }> = {
  rain: { bn: 'বৃষ্টি', en: 'Rain' },
  night: { bn: 'রাতের আবহ', en: 'Night Ambience' },
  sea: { bn: 'সমুদ্রের ঢেউ', en: 'Sea Waves' },
  morning: { bn: 'সকালের পাখি', en: 'Morning Birds' },
  crowd: { bn: 'ভিড়ের কোলাহল', en: 'Crowd' },
};

const MOOD_LABELS: Record<AtmosphereMood, { bn: string; en: string }> = {
  horror_river: { bn: 'রাতের নদী', en: 'Night River' },
  horror_storm: { bn: 'ঝড়ের রাত', en: 'Stormy Night' },
  horror_forest: { bn: 'নিস্তব্ধ গ্রাম', en: 'Village Night' },
  morning_calm: { bn: 'সকালের দৃশ্য', en: 'Morning' },
  romantic_dusk: { bn: 'শান্ত সন্ধ্যা', en: 'Calm Dusk' },
  classroom: { bn: 'ক্লাসরুম', en: 'Classroom' },
  shore_dusk: { bn: 'সমুদ্রসৈকত', en: 'Sea Shore' },
  hotel_night: { bn: 'রাতের ঘর', en: 'Quiet Night' },
};

const SFX_LABELS: Record<SceneSfxKind, { bn: string; en: string }> = {
  footsteps: { bn: 'হাঁটার শব্দ', en: 'Footsteps' },
  water_footsteps: { bn: 'পানির উপর হাঁটা', en: 'Water Steps' },
  night_crickets: { bn: 'রাতের আবহ', en: 'Night Crickets' },
  eerie_laugh: { bn: 'ভয়ংকর হাসি', en: 'Eerie Laugh' },
  crowd_laugh: { bn: 'হাসির রোল', en: 'Crowd Laugh' },
  door_knock: { bn: 'দরজায় ধাক্কা', en: 'Door Knock' },
  message_ding: { bn: 'মেসেজ/বেল', en: 'Message Ding' },
  breathing_pant: { bn: 'ভারী শ্বাস', en: 'Heavy Breathing' },
  thunder: { bn: 'বজ্রপাত', en: 'Thunder' },
  thunder_loud: { bn: 'তীব্র বজ্রপাত', en: 'Loud Thunder' },
  rain_gust: { bn: 'বৃষ্টি ও বাতাস', en: 'Rain & Wind' },
  heartbeat: { bn: 'হৃদস্পন্দন', en: 'Heartbeat' },
  water_splash: { bn: 'পানির স্রোত / ডুব', en: 'Water Splash' },
  match_fire: { bn: 'ম্যাচ ও মশাল', en: 'Match & Torch' },
  fall_thud: { bn: 'পতন / হোঁচট', en: 'Fall Thud' },
  morning_birds: { bn: 'পাখির ডাক', en: 'Morning Birds' },
  paper_turn: { bn: 'কাগজ / পাতা উল্টানো', en: 'Paper Turn' },
  applause: { bn: 'হাততালি', en: 'Applause' },
  scream: { bn: 'চিৎকার', en: 'Scream' },
  halloween: { bn: 'ভৌতিক আবহ', en: 'Creepy SFX' },
  beast: { bn: 'গর্জন', en: 'Beast Growl' },
  zombie: { bn: 'অশরীরী শব্দ', en: 'Zombie SFX' },
  gunshot: { bn: 'গুলি', en: 'Gunshot' },
  vomit: { bn: 'বমির শব্দ', en: 'Vomit SFX' },
  tense: { bn: 'রহস্যময় মুহূর্ত', en: 'Tense Cue' },
  swoosh: { bn: 'হঠাৎ বাতাস', en: 'Swoosh' },
  transition: { bn: 'দৃশ্য বদল', en: 'Transition' },
  bell: { bn: 'ঘণ্টা', en: 'Bell' },
  tabla: { bn: 'তবলা', en: 'Tabla' },
};

export function detectAtmosphereMood(params: {
  fallbackAmbience: AmbienceKind;
  storyId?: string;
  storyTitle?: string;
  cueText?: string;
  cueDelivery?: string;
}): AtmosphereMood {
  const storyKey = `${params.storyId ?? ''} ${params.storyTitle ?? ''}`.toLowerCase();
  const cueFull = `${params.cueText ?? ''} ${params.cueDelivery ?? ''}`;

  if (/(পরদিন সকাল|সকালবেলা|ভোরের আলো|ভোরবেলা|পাখির ডাক|morning)/i.test(cueFull)) {
    return 'morning_calm';
  }

  if (storyKey.includes('story-madam') || storyKey.includes('ম্যাডাম')) {
    if (params.fallbackAmbience === 'classroom') return 'classroom';
    if (params.fallbackAmbience === 'shore_dusk') return 'shore_dusk';
    if (params.fallbackAmbience === 'midnight_sea') return 'shore_dusk';
    return 'hotel_night';
  }

  if (storyKey.includes('ek-mutho') || storyKey.includes('ভালোবাসা')) {
    if (params.fallbackAmbience === 'shore_dusk' || params.fallbackAmbience === 'midnight_sea') {
      return 'shore_dusk';
    }
    return 'romantic_dusk';
  }

  if (
    storyKey.includes('oshoriri') ||
    storyKey.includes('অশরীরী') ||
    /(বজ্রপাত|মুষলধারে বৃষ্টি|বিদ্যুৎ চমকা|কবরস্থান|রামদা|ঝড়ের রাত|ঝড়ের রাত)/i.test(cueFull)
  ) {
    return 'horror_storm';
  }

  if (
    storyKey.includes('nokul') ||
    storyKey.includes('নকুল') ||
    /(নদীর বাঁক|বুক পানি|নদীর স্রোত|শ্মশান|তাড়ি|মশাল|কাপালিক)/i.test(cueFull)
  ) {
    return 'horror_river';
  }

  if (
    storyKey.includes('petnir') ||
    storyKey.includes('পেত্নী') ||
    /(পেত্নী|ডাইনি|বাঁশঝাড়|বাঁশঝাড়|পুকুরপাড়|পুকুরপাড়|অতৃপ্ত আত্মা)/i.test(cueFull)
  ) {
    return 'horror_forest';
  }

  if (/(ভালোবাস|মায়া|মায়া|সংসার|আবেগময়|আবেগময়|প্রেম)/i.test(params.cueText ?? '')) {
    return 'romantic_dusk';
  }

  if (params.fallbackAmbience === 'classroom') return 'classroom';
  if (params.fallbackAmbience === 'shore_dusk' || params.fallbackAmbience === 'midnight_sea') {
    return 'shore_dusk';
  }
  return 'hotel_night';
}

/**
 * Selects the continuous background loop bed (`rain`, `night`, `sea`, `morning`, `crowd`).
 * Returns `null` for quiet indoor/classroom dialogue unless the scene explicitly calls for a loop.
 */
export function detectLoopBedForCue(params: {
  mood: AtmosphereMood;
  fallbackAmbience: AmbienceKind;
  cueText?: string;
  cueDelivery?: string;
}): LoopBedKind | null {
  const combined = `${params.cueText ?? ''} ${params.cueDelivery ?? ''}`;

  // Explicit cue overrides take priority
  if (/(মুষলধারে বৃষ্টি|টিপটিপ বৃষ্টি|রিমঝিম|বৃষ্টি পড়|বৃষ্টি পড়|বৃষ্টি শুরু|বৃষ্টি হচ্ছে|বর্ষা|ঝড়ের রাত|ঝড়ের রাত|\brain\b|\bstorm\b)/i.test(combined)) {
    return 'rain';
  }
  if (/(পরদিন সকাল|সকালবেলা|ভোরের আলো|ভোরবেলা|পাখির ডাক|সকালের রোদ|\bmorning\b)/i.test(combined)) {
    return 'morning';
  }
  if (/(সমুদ্রের ঢেউ|সমুদ্রসৈকত|সৈকত|বীচ|বিচ|কক্সবাজার|সাগরপাড়|সাগরপাড়|সাগরের|\bsea\b|\bocean\b|\bbeach\b)/i.test(combined)) {
    return 'sea';
  }
  if (/(ভিড়ের কোলাহল|ভিড়ের কোলাহল|হইচই|জনতা|স্লোগান|চেঁচামেচি|বাজারের ভিড়|বাজারের ভিড়|\bcrowd\b)/i.test(combined)) {
    return 'crowd';
  }
  if (/(গভীর রাত|কাক কালো অন্ধকার|কাককালো অন্ধকার|ঝিঁঝিঁ|নিস্তব্ধ রাত|মধ্যরাত|মাঝরাত|রাতের বেলা|\bnight\b)/i.test(combined)) {
    return 'night';
  }

  // Fallback by scene mood
  if (params.mood === 'morning_calm') return 'morning';
  if (params.mood === 'horror_storm') return 'rain';
  if (params.mood === 'shore_dusk' || params.fallbackAmbience === 'shore_dusk' || params.fallbackAmbience === 'midnight_sea') {
    return 'sea';
  }
  if (
    params.mood === 'horror_river' ||
    params.mood === 'horror_forest' ||
    params.mood === 'hotel_night'
  ) {
    return 'night';
  }

  // Quiet classroom or romantic indoor scenes stay clean without a background loop
  return null;
}

/**
 * Restrained, story-aware ONE-SHOT SFX selector:
 * - Plays once per cue id when matched (never loops, never repeats on rerender).
 * - Covers requested `door` & `message` cues plus matching uploaded MP3 effects.
 */
export function detectSceneSfxForCue(
  mood: AtmosphereMood,
  cueText: string,
  cueDelivery = '',
  _options?: { isNarration?: boolean; speakerChanged?: boolean }
): SceneSfxKind[] {
  const textOnly = cueText || '';
  const combined = `${textOnly} ${cueDelivery}`;
  const isHorror = mood.startsWith('horror');
  const isMorning = mood === 'morning_calm';

  const picked: SceneSfxKind[] = [];

  // Door knock / open / close (requested one-shot)
  if (
    /(দরজাতে কয়েকবার ধাক্কা|দরজায় ধাক্কা|দরজায় ধাক্কা|দরজায় কড়া|দরজায় কড়া|কড়া নাড়|কড়া নাড়|ঠকঠক|দরজা খুলে|দরজা খুল|দরজা বন্ধ|নক করল|\bdoor\b|\bknock\b)/i.test(
      combined
    )
  ) {
    picked.push('door_knock');
  }

  // Message / notification / phone / bell ding (requested one-shot)
  if (
    /(মেসেজ|ম্যাসেজ|এসএমএস|নোটিফিকেশন|হোয়াটসঅ্যাপ|ইনবক্স|কল এল|ফোন বেজে|ফোন এল|রিংটোন|টুং|টিং|মেইল এল|\bmessage\b|\bsms\b|\bnotification\b|\bding\b)/i.test(
      combined
    )
  ) {
    picked.push('message_ding');
  } else if (/(ঘণ্টা বেজে|ঘন্টা বেজে|বেল বেজে|\bbell\b)/i.test(textOnly)) {
    picked.push('bell');
  }

  // Eerie/crowd laughs and screaming are pure vocal emotions — intentionally omitted per Director rules.

  // Thunder / lightning strike
  if (
    !isMorning &&
    /(জোরে একটা বজ্রপাত|ভয়ংকর বজ্রপাত|ভয়ংকর বজ্রপাত|প্রচণ্ড বজ্রপাত|ঠাশ ঠাশ)/i.test(textOnly)
  ) {
    picked.push('thunder_loud');
  } else if (
    !isMorning &&
    /(বজ্রপাত হলো|বজ্রপাত হচ্ছে|বিদ্যুৎ চমকা|মেঘের গর্জন|\bthunder\b)/i.test(textOnly)
  ) {
    picked.push('thunder');
  }

  // Only explicit audible footsteps (NOT mundane walking like "হেঁটে গেল")
  if (
    !isMorning &&
    /(পায়ের শব্দ|পায়ের শব্দ|পায়ের আওয়াজ|পায়ের আওয়াজ|পদশব্দ|জুতার শব্দ|\bfootstep)/i.test(
      textOnly
    )
  ) {
    picked.push('footsteps');
  }

  // Match strike / torch
  if (!isMorning && /(ম্যাচ বের|কাঠি ম্যাচ|আগুন জ্বালা|মশালে আগুন|মশালের আলো নিভে)/i.test(textOnly)) {
    picked.push('match_fire');
  }

  // Stumble / fall
  if (/(হোঁচট খেয়ে|মাটিতে পড়ে জ্ঞান|ধপাস করে)/i.test(textOnly)) {
    picked.push('fall_thud');
  }

  // Water splash
  if (
    !isMorning &&
    /(ডুব দিলে|পানিতে নামছি|পানিতে নামলাম|পানিতে পড়|পানিতে পড়|জলে পড়|জলে পড়|পানির শব্দ|স্রোতের শব্দ|নদীর জল|ঢেউ আছড়|ঢেউ আছড়)/i.test(
      textOnly
    )
  ) {
    picked.push('water_splash');
  }

  // Breathing / Heartbeat
  if (isHorror && /(হাঁপাতে হাঁপাতে|শ্বাসের চাপে|দম আটকে)/i.test(combined)) {
    picked.push('breathing_pant');
  } else if (
    isHorror &&
    /(কলিজা হিম|রক্ত হিম|হৃদস্পন্দন|এটা যে নকুলের পা|পা কাঁপতে লাগলো|গলা টিপে ধরল|\bheartbeat\b)/i.test(
      textOnly
    )
  ) {
    picked.push('heartbeat');
  }

  // Applause
  if (/(হাততালি|করতালি|বাহবা|\bapplause\b)/i.test(textOnly)) {
    picked.push('applause');
  }

  // Paper / page turning (explicit action)
  if (/(পাতা উল্ট|খাতা চেক|খাতা খুল|কাগজ বের|চিঠি খুল|ডায়েরি খুল|ডায়েরি খুল)/i.test(textOnly)) {
    picked.push('paper_turn');
  }

  // Horror / action bonus uploaded cues
  if (isHorror && /(গর্জন|হিংস্র পশু)/i.test(textOnly)) {
    picked.push('beast');
  }
  if (isHorror && /(মৃতদেহ|কঙ্কাল|জম্বি)/i.test(textOnly)) {
    picked.push('zombie');
  }
  if (/(গুলি চলল|গুলির শব্দ|বন্দুক|পিস্তল|\bgunshot\b)/i.test(textOnly)) {
    picked.push('gunshot');
  }
  if (/(বমি করল|বমি হচ্ছে|বমি পে|বমি করে)/i.test(textOnly)) {
    picked.push('vomit');
  }
  if (isHorror && /(অতৃপ্ত আত্মা|কালো ছায়া|কালো ছায়া|ভৌতিক)/i.test(textOnly)) {
    picked.push('halloween');
  }
  if (isHorror && /(রহস্যময়|রহস্যময়|হঠাৎ সব চুপ|স্তব্ধ হয়ে গেল)/i.test(textOnly)) {
    picked.push('tense');
  }

  // Cap at max 2 distinct one-shot SFX per cue
  return Array.from(new Set(picked)).slice(0, 2);
}

class AmbienceEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private pinkNoiseBuf: AudioBuffer | null = null;

  // HTMLAudioElement loop bed & active one-shots (loaded from Openverse Directory.Data cache)
  private loopAudioEl: HTMLAudioElement | null = null;
  private activeLoopBed: LoopBedKind | null = null;
  private activeLoopSfxId: string | null = null;
  private currentTrackSfxRefs: SfxReference[] = [];
  private loopResolveSeq = 0;
  private seaLoopNodes: {
    src: AudioBufferSourceNode;
    filter: BiquadFilterNode;
    lfo: OscillatorNode;
    lfoGain: GainNode;
    gain: GainNode;
  } | null = null;
  private activeOneShotEls = new Set<HTMLAudioElement>();

  private currentKind: AmbienceKind = 'hotel_night';
  private currentMood: AtmosphereMood | null = null;
  private activeSfx: SceneSfxKind | null = null;
  private activeCustomSfxLabel: string | null = null;
  private sfxClearTimer: number | null = null;
  private secondSfxTimer: number | null = null;
  private previewTimer: number | null = null;
  private lastCueTriggerId: string | null = null;
  private lastSpeaker: string | null = null;
  private enabled = true;
  private sfxLevel: SfxLevelMode = 'low';
  private isSpeechSpeaking = false;
  private isAudioPlaying = false;
  private isPreviewing = false;
  private userVolume = DEFAULT_AMBIENCE_VOLUME; // Default 15% relative to voice volume
  private voiceVolume = 1;
  private loopFadeTimer: number | null = null;
  private unlockListenerBound = false;
  private listeners = new Set<(snap: AtmosphereSnapshot) => void>();

  constructor() {
    this.bindAutoUnlockListeners();
  }

  private bindAutoUnlockListeners(): void {
    if (typeof window === 'undefined' || this.unlockListenerBound) return;
    this.unlockListenerBound = true;
    const handleGesture = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
    };
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
  }

  public getVolume(): number {
    return this.userVolume;
  }

  public setVolume(level: number): void {
    const clamped = Number.isFinite(level)
      ? Math.max(0, Math.min(1, level))
      : DEFAULT_AMBIENCE_VOLUME;
    this.userVolume = clamped;
    this.applyVolumeLevels();
  }

  public setVoiceVolume(level: number): void {
    const clamped = Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 1;
    this.voiceVolume = clamped;
    this.applyVolumeLevels();
  }

  public setSfxLevel(level: SfxLevelMode): void {
    this.sfxLevel = level;
    if (level === 'off') {
      this.pauseAllAudio();
    } else if (this.enabled && this.isAudioPlaying) {
      this.applyVolumeLevels();
    }
    this.emitSnapshot();
  }

  public getSfxLevel(): SfxLevelMode {
    return this.sfxLevel;
  }

  /**
   * Speech ducking: smoothly lowers ambience & active SFX while voice is speaking,
   * and gently restores them during pauses between dialogue lines.
   */
  public setSpeechSpeaking(speaking: boolean): void {
    if (this.isSpeechSpeaking === speaking) return;
    this.isSpeechSpeaking = speaking;
    this.applyVolumeLevels();
  }

  private getDuckMultiplier(): number {
    return this.isSpeechSpeaking ? 0.6 : 1;
  }

  /**
   * Ambience loop volume: subtle beneath voice yet clearly audible on phone speakers,
   * gently ducked while speech is actively playing.
   */
  private getLoopBedVolume(): number {
    if (this.sfxLevel === 'off') return 0;
    const base = Math.min(0.32, Math.max(0, this.userVolume));
    return Math.max(0, Math.min(0.34, this.voiceVolume * base * this.getDuckMultiplier()));
  }

  /**
   * One-shot SFX volume: crisp and audible on phone speakers (28–48% of voice level),
   * ducked gently during active speech so dialogue always stays clear.
   */
  private getOneShotVolume(): number {
    if (this.sfxLevel === 'off' || this.userVolume <= 0 || this.voiceVolume <= 0) {
      return 0;
    }
    const levelScale = this.sfxLevel === 'medium' ? 0.48 : 0.35;
    const sliderFactor = Math.max(0.6, Math.min(1.25, this.userVolume / 0.22));
    const cappedRatio = Math.max(0.22, Math.min(0.55, levelScale * sliderFactor));
    return Math.max(
      0,
      Math.min(0.55, this.voiceVolume * cappedRatio * this.getDuckMultiplier())
    );
  }

  private getSfxMasterLevel(): number {
    return Math.max(0.0001, this.getOneShotVolume());
  }

  private rampAudioElementVolume(
    el: HTMLAudioElement,
    targetVol: number,
    durationMs: number,
    onDone?: () => void
  ): void {
    const startVol = Math.max(0, Math.min(1, el.volume));
    const endVol = Math.max(0, Math.min(1, targetVol));
    if (durationMs <= 16 || Math.abs(endVol - startVol) < 0.005) {
      try {
        el.volume = endVol;
      } catch {
        // Ignore
      }
      onDone?.();
      return;
    }
    const steps = Math.max(4, Math.round(durationMs / 35));
    let step = 0;
    const id = window.setInterval(() => {
      step += 1;
      const t = Math.min(1, step / steps);
      try {
        el.volume = Math.max(0, Math.min(1, startVol + (endVol - startVol) * t));
      } catch {
        window.clearInterval(id);
        onDone?.();
        return;
      }
      if (t >= 1) {
        window.clearInterval(id);
        onDone?.();
      }
    }, Math.round(durationMs / steps));
  }

  private applyVolumeLevels(): void {
    const loopVol = this.getLoopBedVolume();
    if (
      this.loopAudioEl &&
      (this.isAudioPlaying || this.isPreviewing) &&
      this.enabled &&
      this.sfxLevel !== 'off'
    ) {
      this.rampAudioElementVolume(this.loopAudioEl, loopVol, 220);
    }
    if (
      this.seaLoopNodes &&
      this.ctx &&
      (this.isAudioPlaying || this.isPreviewing) &&
      this.enabled &&
      this.sfxLevel !== 'off'
    ) {
      this.seaLoopNodes.gain.gain.setTargetAtTime(
        Math.max(0.0001, loopVol * 0.75),
        this.ctx.currentTime,
        0.18
      );
    }
    if (
      this.masterGain &&
      this.ctx &&
      (this.isPreviewing || (this.enabled && this.isAudioPlaying && this.sfxLevel !== 'off'))
    ) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.getSfxMasterLevel(), now, 0.08);
    }
  }

  public subscribe(listener: (snap: AtmosphereSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): AtmosphereSnapshot {
    const mood =
      this.currentMood ?? detectAtmosphereMood({ fallbackAmbience: this.currentKind });
    const ml = MOOD_LABELS[mood];
    const ll = this.activeLoopBed ? LOOP_BED_LABELS[this.activeLoopBed] : null;
    const sl = this.activeSfx ? SFX_LABELS[this.activeSfx] : null;
    return {
      mood,
      moodLabelBn: ml.bn,
      moodLabelEn: ml.en,
      activeLoopBed: this.activeLoopBed,
      activeLoopLabelBn: ll?.bn ?? null,
      activeLoopLabelEn: ll?.en ?? null,
      activeSfxLabelBn: this.activeCustomSfxLabel ?? sl?.bn ?? null,
      activeSfxLabelEn: this.activeCustomSfxLabel ?? sl?.en ?? null,
    };
  }

  private emitSnapshot(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean, kind: AmbienceKind): void {
    this.enabled = next;
    this.currentKind = kind;
    if (!next) {
      this.isPreviewing = false;
      this.pauseAllAudio();
    } else if (this.isAudioPlaying) {
      const mood =
        this.currentMood ?? detectAtmosphereMood({ fallbackAmbience: kind });
      const targetBed = detectLoopBedForCue({ mood, fallbackAmbience: kind });
      this.syncLoopBed(targetBed, true);
      this.applyVolumeLevels();
    }
    this.emitSnapshot();
  }

  public setPlaybackActive(active: boolean): void {
    this.isAudioPlaying = active;
    if (!active) {
      if (this.secondSfxTimer !== null) {
        window.clearTimeout(this.secondSfxTimer);
        this.secondSfxTimer = null;
      }
      if (!this.isPreviewing) {
        this.pauseAllAudio();
      }
      return;
    }
    if (this.enabled) {
      this.unlock();
      const mood =
        this.currentMood ?? detectAtmosphereMood({ fallbackAmbience: this.currentKind });
      const targetBed =
        this.activeLoopBed ??
        detectLoopBedForCue({ mood, fallbackAmbience: this.currentKind });
      this.syncLoopBed(targetBed, true);
      this.applyVolumeLevels();
    }
  }

  public previewMood(
    kind?: AmbienceKind,
    context?: {
      storyId?: string;
      storyTitle?: string;
      cue?: ScriptCue;
      trackSfxRefs?: SfxReference[];
    }
  ): void {
    this.unlock();
    if (context?.trackSfxRefs) {
      this.currentTrackSfxRefs = context.trackSfxRefs;
    }
    const targetKind = kind ?? this.currentKind;
    this.currentKind = targetKind;
    const targetMood = detectAtmosphereMood({
      fallbackAmbience: targetKind,
      storyId: context?.storyId,
      storyTitle: context?.storyTitle,
      cueText: context?.cue?.text,
      cueDelivery: context?.cue?.delivery,
    });
    this.currentMood = targetMood;

    if (this.previewTimer !== null) {
      window.clearTimeout(this.previewTimer);
      this.previewTimer = null;
    }

    const previewSfx: SceneSfxKind =
      targetMood === 'horror_storm'
        ? 'thunder'
        : targetMood === 'horror_river'
          ? 'eerie_laugh'
          : targetMood === 'horror_forest'
            ? 'halloween'
            : targetMood === 'morning_calm'
              ? 'morning_birds'
              : targetMood === 'classroom'
                ? 'message_ding'
                : targetMood === 'hotel_night'
                  ? 'door_knock'
                  : 'message_ding';

    this.isPreviewing = true;
    const previewBed = detectLoopBedForCue({
      mood: targetMood,
      fallbackAmbience: targetKind,
      cueText: context?.cue?.text,
      cueDelivery: context?.cue?.delivery,
    });
    if (previewBed) {
      this.syncLoopBed(previewBed, true);
    }
    this.playOneShotSfx(previewSfx);
    this.activeSfx = previewSfx;
    this.emitSnapshot();

    if (this.sfxClearTimer !== null) {
      window.clearTimeout(this.sfxClearTimer);
    }
    this.sfxClearTimer = window.setTimeout(() => {
      this.activeSfx = null;
      this.sfxClearTimer = null;
      this.emitSnapshot();
    }, 3000);

    this.previewTimer = window.setTimeout(() => {
      this.previewTimer = null;
      this.isPreviewing = false;
      if (!this.isAudioPlaying || !this.enabled) {
        this.pauseAllAudio();
        this.emitSnapshot();
      }
    }, 3200);
  }

  public setScene(
    kind: AmbienceKind,
    context?: {
      storyId?: string;
      storyTitle?: string;
      cue?: ScriptCue;
      trackSfxRefs?: SfxReference[];
    }
  ): void {
    this.currentKind = kind;
    if (context?.trackSfxRefs) {
      this.currentTrackSfxRefs = context.trackSfxRefs;
    }
    const nextMood = detectAtmosphereMood({
      fallbackAmbience: kind,
      storyId: context?.storyId,
      storyTitle: context?.storyTitle,
      cueText: context?.cue?.text,
      cueDelivery: context?.cue?.delivery,
    });
    const nextBed = detectLoopBedForCue({
      mood: nextMood,
      fallbackAmbience: kind,
      cueText: context?.cue?.text,
      cueDelivery: context?.cue?.delivery,
    });
    const changed = this.currentMood !== nextMood || this.activeLoopBed !== nextBed;
    this.currentMood = nextMood;
    if (this.isAudioPlaying && this.enabled) {
      this.syncLoopBed(nextBed, true);
    } else if (nextBed !== this.activeLoopBed) {
      this.activeLoopBed = nextBed;
    }
    if (changed) {
      this.emitSnapshot();
    }
  }

  public updateCueContext(params: {
    fallbackAmbience: AmbienceKind;
    storyId?: string;
    storyTitle?: string;
    cue: ScriptCue | undefined;
    isPlaying: boolean;
    trackSfxRefs?: SfxReference[];
  }): void {
    this.isAudioPlaying = params.isPlaying;
    this.currentTrackSfxRefs = params.trackSfxRefs ?? [];
    if (!params.cue) {
      this.setScene(params.fallbackAmbience, {
        storyId: params.storyId,
        storyTitle: params.storyTitle,
        trackSfxRefs: params.trackSfxRefs,
      });
      if (!params.isPlaying && !this.isPreviewing) {
        this.pauseAllAudio();
      }
      return;
    }

    const mood = detectAtmosphereMood({
      fallbackAmbience: params.fallbackAmbience,
      storyId: params.storyId,
      storyTitle: params.storyTitle,
      cueText: params.cue.text,
      cueDelivery: params.cue.delivery,
    });
    const targetBed = detectLoopBedForCue({
      mood,
      fallbackAmbience: params.fallbackAmbience,
      cueText: params.cue.text,
      cueDelivery: params.cue.delivery,
    });

    const moodChanged = this.currentMood !== mood || this.activeLoopBed !== targetBed;
    this.currentKind = params.fallbackAmbience;
    this.currentMood = mood;

    if (!params.isPlaying) {
      this.activeLoopBed = targetBed;
      if (!this.isPreviewing) {
        this.pauseAllAudio();
      }
    } else if (this.enabled) {
      this.unlock();
      this.syncLoopBed(targetBed, true);
      this.applyVolumeLevels();
    }

    if (
      params.isPlaying &&
      this.enabled &&
      this.sfxLevel !== 'off' &&
      this.lastCueTriggerId !== params.cue.id
    ) {
      this.lastSpeaker = params.cue.speaker;
      this.lastCueTriggerId = params.cue.id;

      // Only trigger line-start ('before') or unspecified refs at cue entry;
      // 'after' and 'between' refs fire cleanly in the line boundary pause!
      const cueRef =
        params.cue.sfxRef && params.cue.sfxRef.enabled !== false
          ? params.cue.sfxRef
          : null;
      if (cueRef && cueRef.placement !== 'after' && cueRef.placement !== 'between') {
        this.triggerCustomSfxRef(cueRef);
      }
      const trackCueRef = this.currentTrackSfxRefs.find(
        (r) =>
          r.enabled !== false &&
          r.cueId &&
          r.cueId === params.cue?.id &&
          r.category !== 'ambience' &&
          r.placement !== 'after' &&
          r.placement !== 'between'
      );
      if (trackCueRef && trackCueRef.id !== cueRef?.id) {
        this.triggerCustomSfxRef(trackCueRef);
      }

      // Skip automatic keyword guessing when the track already has a curated Director SFX list
      const hasCuratedTrackRefs = this.currentTrackSfxRefs.some(
        (r) => r.enabled !== false && r.category !== 'ambience'
      );
      if (!cueRef && !trackCueRef && !hasCuratedTrackRefs) {
        const sfxList = detectSceneSfxForCue(mood, params.cue.text, params.cue.delivery);
        if (sfxList.length > 0) {
          this.triggerSfx(sfxList[0]);
        }
      }
    }

    if (moodChanged) {
      this.emitSnapshot();
    }
  }

  public resetCueTrigger(): void {
    this.lastCueTriggerId = null;
    this.lastSpeaker = null;
  }

  public stop(): void {
    this.isAudioPlaying = false;
    this.isPreviewing = false;
    this.stopAllAudioAndReset();
    this.lastCueTriggerId = null;
    this.lastSpeaker = null;
    this.emitSnapshot();
  }

  private pauseAllAudio(): void {
    if (this.secondSfxTimer !== null) {
      window.clearTimeout(this.secondSfxTimer);
      this.secondSfxTimer = null;
    }
    if (this.loopFadeTimer !== null) {
      window.clearTimeout(this.loopFadeTimer);
      this.loopFadeTimer = null;
    }
    if (this.loopAudioEl && !this.loopAudioEl.paused) {
      const el = this.loopAudioEl;
      this.rampAudioElementVolume(el, 0, 260, () => {
        try {
          if (!this.isAudioPlaying && !this.isPreviewing) {
            el.pause();
          }
        } catch {
          // Ignore pause errors
        }
      });
    }
    if (this.seaLoopNodes && this.ctx) {
      const now = this.ctx.currentTime;
      this.seaLoopNodes.gain.gain.cancelScheduledValues(now);
      this.seaLoopNodes.gain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
    this.activeOneShotEls.forEach((el) => {
      try {
        el.pause();
      } catch {
        // Ignore pause errors
      }
    });
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
  }

  private stopAllAudioAndReset(): void {
    if (this.previewTimer !== null) {
      window.clearTimeout(this.previewTimer);
      this.previewTimer = null;
    }
    if (this.secondSfxTimer !== null) {
      window.clearTimeout(this.secondSfxTimer);
      this.secondSfxTimer = null;
    }
    if (this.sfxClearTimer !== null) {
      window.clearTimeout(this.sfxClearTimer);
      this.sfxClearTimer = null;
    }
    this.activeSfx = null;
    if (this.loopAudioEl) {
      try {
        this.loopAudioEl.pause();
        this.loopAudioEl.currentTime = 0;
      } catch {
        // Ignore errors
      }
    }
    this.stopSeaSynthLoop();
    this.activeOneShotEls.forEach((el) => {
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // Ignore errors
      }
    });
    this.activeOneShotEls.clear();
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
  }

  private resolveSfxRefForSlot(slot: string): SfxReference | null {
    const trackMatch = this.currentTrackSfxRefs.find(
      (r) => r.enabled !== false && r.slot === slot && !r.cueId
    );
    if (trackMatch) return trackMatch;
    const trackAmb = this.currentTrackSfxRefs.find(
      (r) => r.enabled !== false && r.category === 'ambience' && r.slot === slot
    );
    if (trackAmb) return trackAmb;
    return getSlotBinding(slot);
  }

  /**
   * Fires any Director SFX refs bound to the 'after' or 'between' boundary of a cue
   * (used during the natural pause between spoken lines).
   */
  public triggerAfterBoundarySfx(
    cue: ScriptCue | undefined,
    trackSfxRefs?: SfxReference[]
  ): void {
    if (!cue || !this.enabled || this.sfxLevel === 'off') return;
    const refs = trackSfxRefs ?? this.currentTrackSfxRefs;
    const matching = refs.filter(
      (r) =>
        r.enabled !== false &&
        r.cueId === cue.id &&
        (r.placement === 'after' || r.placement === 'between')
    );
    if (matching.length > 0) {
      this.triggerCustomSfxRef(matching[0]);
      return;
    }
    if (
      cue.sfxRef &&
      cue.sfxRef.enabled !== false &&
      (cue.sfxRef.placement === 'after' || cue.sfxRef.placement === 'between')
    ) {
      this.triggerCustomSfxRef(cue.sfxRef);
    }
  }

  private syncLoopBed(targetBed: LoopBedKind | null, shouldPlay: boolean): void {
    const previousBed = this.activeLoopBed;
    this.activeLoopBed = targetBed;

    if (!targetBed || !shouldPlay || (!this.enabled && !this.isPreviewing)) {
      this.loopResolveSeq++;
      if (this.loopAudioEl && !this.loopAudioEl.paused) {
        try {
          this.loopAudioEl.pause();
        } catch {
          // Ignore
        }
      }
      if (this.seaLoopNodes && this.ctx) {
        this.seaLoopNodes.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      }
      return;
    }

    const sfxRef = this.resolveSfxRefForSlot(targetBed);
    if (!sfxRef) {
      // No external Openverse SFX bound for this loop — use lightweight offline WebAudio bed
      this.loopResolveSeq++;
      this.activeLoopSfxId = null;
      if (this.loopAudioEl && !this.loopAudioEl.paused) {
        try {
          this.loopAudioEl.pause();
        } catch {
          // Ignore
        }
      }
      this.startOrResumeAmbientSynthLoop(targetBed);
      return;
    }

    if (previousBed !== targetBed || this.activeLoopSfxId !== sfxRef.id || !this.loopAudioEl?.src) {
      const seq = ++this.loopResolveSeq;
      this.activeLoopSfxId = sfxRef.id;
      void ensureSfxCachedAndGetUrl(sfxRef).then((playableUrl) => {
        if (seq !== this.loopResolveSeq) return;
        if (!this.isAudioPlaying && !this.isPreviewing) return;
        if (!this.enabled && !this.isPreviewing) return;
        if (!playableUrl) {
          // Rate-limit (429) or network error — notice already emitted, keep gentle synth running
          this.startOrResumeAmbientSynthLoop(targetBed);
          return;
        }
        this.stopSeaSynthLoop();
        if (typeof Audio === 'undefined') return;
        if (!this.loopAudioEl) {
          this.loopAudioEl = new Audio();
          this.loopAudioEl.loop = true;
          this.loopAudioEl.preload = 'auto';
        }
        const el = this.loopAudioEl;
        if (el.src !== playableUrl) {
          el.src = playableUrl;
          el.currentTime = 0;
        }
        el.loop = true;
        el.volume = this.getLoopBedVolume();
        if (el.paused) {
          const p = el.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => this.startOrResumeAmbientSynthLoop(targetBed));
          }
        }
      });
      return;
    }

    this.stopSeaSynthLoop();
    if (this.loopAudioEl) {
      this.loopAudioEl.loop = true;
      this.loopAudioEl.volume = this.getLoopBedVolume();
      if (this.loopAudioEl.paused) {
        const p = this.loopAudioEl.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => this.startOrResumeAmbientSynthLoop(targetBed));
        }
      }
    }
  }

  private startOrResumeAmbientSynthLoop(bed: LoopBedKind): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.seaLoopNodes) {
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = bed === 'rain' ? 'bandpass' : 'lowpass';
      filter.frequency.value =
        bed === 'rain' ? 900 : bed === 'night' ? 240 : bed === 'morning' ? 520 : bed === 'crowd' ? 680 : 380;
      filter.Q.value = bed === 'rain' ? 0.45 : 0.7;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = bed === 'rain' ? 0.08 : bed === 'night' ? 0.05 : 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = bed === 'rain' ? 140 : bed === 'night' ? 60 : 210;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      lfo.start();
      this.seaLoopNodes = { src, filter, lfo, lfoGain, gain };
    } else {
      this.seaLoopNodes.filter.type = bed === 'rain' ? 'bandpass' : 'lowpass';
      this.seaLoopNodes.filter.frequency.setTargetAtTime(
        bed === 'rain' ? 900 : bed === 'night' ? 240 : bed === 'morning' ? 520 : bed === 'crowd' ? 680 : 380,
        ctx.currentTime,
        0.3
      );
    }
    const bedGainScale = bed === 'night' ? 0.5 : bed === 'morning' ? 0.45 : bed === 'rain' ? 0.68 : 0.78;
    const targetVol = Math.max(0.0001, this.getLoopBedVolume() * bedGainScale);
    this.seaLoopNodes.gain.gain.cancelScheduledValues(ctx.currentTime);
    this.seaLoopNodes.gain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.35);
  }

  private stopSeaSynthLoop(): void {
    if (!this.seaLoopNodes) return;
    const nodes = this.seaLoopNodes;
    this.seaLoopNodes = null;
    try {
      nodes.src.stop();
      nodes.lfo.stop();
      nodes.src.disconnect();
      nodes.lfo.disconnect();
      nodes.filter.disconnect();
      nodes.lfoGain.disconnect();
      nodes.gain.disconnect();
    } catch {
      // Ignore already-stopped nodes
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 12;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.01;
      this.compressor.release.value = 0.2;
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.pinkNoiseBuf && this.pinkNoiseBuf.sampleRate === ctx.sampleRate) {
      return this.pinkNoiseBuf;
    }
    const seconds = 6;
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.18;
      b6 = white * 0.115926;
    }
    this.pinkNoiseBuf = buffer;
    return buffer;
  }

  private mapSlotToSynthKind(slot?: string): SceneSfxKind | null {
    switch (slot) {
      case 'door_knock':
      case 'thunder':
      case 'thunder_loud':
      case 'footsteps':
      case 'water_footsteps':
      case 'water_splash':
      case 'heartbeat':
      case 'breathing_pant':
      case 'gunshot':
      case 'paper_turn':
      case 'applause':
      case 'transition':
      case 'tense':
      case 'swoosh':
      case 'match_fire':
      case 'fall_thud':
      case 'rain_gust':
      case 'message_ding':
      case 'bell':
      case 'scream':
      case 'halloween':
      case 'beast':
      case 'zombie':
      case 'eerie_laugh':
      case 'crowd_laugh':
        return slot;
      case 'phone_ring':
        return 'message_ding';
      case 'glass_break':
        return 'fall_thud';
      case 'car':
        return 'swoosh';
      default:
        return null;
    }
  }

  public triggerCustomSfxRef(ref: SfxReference): void {
    if (!this.enabled || !this.isAudioPlaying || this.sfxLevel === 'off') return;
    this.unlock();
    const fallbackKind = this.mapSlotToSynthKind(ref.slot);
    this.activeCustomSfxLabel = ref.labelBn || ref.title || 'SFX';
    this.emitSnapshot();
    void ensureSfxCachedAndGetUrl(ref).then((playableUrl) => {
      if (!this.enabled || !this.isAudioPlaying || this.sfxLevel === 'off') return;
      if (!playableUrl) {
        if (fallbackKind) this.playSynthFallback(fallbackKind);
        return;
      }
      this.playOneShotUrl(playableUrl, () => {
        if (fallbackKind) this.playSynthFallback(fallbackKind);
      });
    });
    if (this.sfxClearTimer !== null) {
      window.clearTimeout(this.sfxClearTimer);
    }
    this.sfxClearTimer = window.setTimeout(() => {
      this.activeCustomSfxLabel = null;
      this.activeSfx = null;
      this.sfxClearTimer = null;
      this.emitSnapshot();
    }, 3400);
  }

  public triggerSfx(kind: SceneSfxKind): void {
    if (!this.enabled || !this.isAudioPlaying) return;
    this.activeCustomSfxLabel = null;
    this.playOneShotSfx(kind);
    this.activeSfx = kind;
    this.emitSnapshot();
    if (this.sfxClearTimer !== null) {
      window.clearTimeout(this.sfxClearTimer);
    }
    this.sfxClearTimer = window.setTimeout(() => {
      this.activeSfx = null;
      this.activeCustomSfxLabel = null;
      this.sfxClearTimer = null;
      this.emitSnapshot();
    }, 3400);
  }

  private playOneShotUrl(fileUrl: string, onFallback: () => void): void {
    if (typeof Audio === 'undefined') {
      onFallback();
      return;
    }
    const targetVol = this.getOneShotVolume();
    if (targetVol <= 0 || this.sfxLevel === 'off') return;
    const el = new Audio(fileUrl);
    el.loop = false;
    el.volume = Math.min(0.08, targetVol); // Slight non-zero start avoids muted WebView quirks
    this.activeOneShotEls.add(el);

    let maxCapTimer: number | null = null;
    let fadeOutTimer: number | null = null;
    let cleaned = false;

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      if (maxCapTimer !== null) window.clearTimeout(maxCapTimer);
      if (fadeOutTimer !== null) window.clearTimeout(fadeOutTimer);
      this.activeOneShotEls.delete(el);
    };

    const scheduleFadeOutAndStop = () => {
      this.rampAudioElementVolume(el, 0, 350, () => {
        try {
          el.pause();
        } catch {
          // Ignore
        }
        cleanup();
      });
    };

    el.addEventListener('ended', cleanup, { once: true });
    el.addEventListener(
      'error',
      () => {
        cleanup();
        onFallback();
      },
      { once: true }
    );

    // Strict max 5.0 second cap for one-shot SFX with smooth fade-out at the end
    fadeOutTimer = window.setTimeout(() => {
      if (!cleaned && !el.paused) {
        scheduleFadeOutAndStop();
      }
    }, 4650);
    maxCapTimer = window.setTimeout(() => {
      if (!cleaned) {
        try {
          el.pause();
        } catch {
          // Ignore
        }
        cleanup();
      }
    }, 5100);

    const p = el.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        // Smooth 120ms fade-in to 20–30% voice-relative level
        this.rampAudioElementVolume(el, this.getOneShotVolume(), 120);
      }).catch(() => {
        cleanup();
        onFallback();
      });
    }
  }

  private playOneShotSfx(kind: SceneSfxKind): void {
    const sfxRef = this.resolveSfxRefForSlot(kind);
    if (sfxRef) {
      void ensureSfxCachedAndGetUrl(sfxRef).then((playableUrl) => {
        if (!this.enabled && !this.isPreviewing) return;
        if (playableUrl) {
          this.playOneShotUrl(playableUrl, () => this.playSynthFallback(kind));
        } else {
          this.playSynthFallback(kind);
        }
      });
      return;
    }

    if (kind === 'morning_birds') {
      this.syncLoopBed('morning', true);
      return;
    }
    if (kind === 'night_crickets') {
      this.syncLoopBed('night', true);
      return;
    }

    this.playSynthFallback(kind);
  }

  private playSynthFallback(kind: SceneSfxKind): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.getSfxMasterLevel(), now, 0.02);

    const connectWithPan = (node: AudioNode, panValue: number) => {
      if (typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(panValue, now);
        node.connect(panner);
        panner.connect(this.masterGain!);
        return panner;
      }
      node.connect(this.masterGain!);
      return null;
    };

    if (kind === 'door_knock') {
      // Realistic triple wooden door knock (offline fallback until door.mp3 is provided)
      [0, 0.34, 0.68].forEach((offset) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(165, now + offset);
        osc.frequency.exponentialRampToValueAtTime(62, now + offset + 0.09);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(1.8, now + offset + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + offset);
        osc.stop(now + offset + 0.16);
      });
      return;
    }

    if (kind === 'water_footsteps') {
      [0, 0.58, 1.15, 1.72].forEach((offset, idx) => {
        const src = ctx.createBufferSource();
        src.buffer = this.getPinkNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(340, now + offset);
        bp.frequency.exponentialRampToValueAtTime(980, now + offset + 0.14);
        bp.frequency.exponentialRampToValueAtTime(260, now + offset + 0.44);
        bp.Q.value = 1.0;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(1.5, now + offset + 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.48);
        src.connect(bp);
        bp.connect(g);
        connectWithPan(g, idx % 2 === 0 ? -0.3 : 0.3);
        src.start(now + offset);
        src.stop(now + offset + 0.5);
      });
      return;
    }

    if (kind === 'water_splash') {
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(280, now);
      bp.frequency.exponentialRampToValueAtTime(920, now + 0.28);
      bp.frequency.exponentialRampToValueAtTime(210, now + 1.2);
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(1.7, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 1.4);
      return;
    }

    if (kind === 'match_fire') {
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.95, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.38);
      return;
    }

    if (kind === 'fall_thud') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.26);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(2.0, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.38);
      return;
    }

    if (kind === 'rain_gust') {
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(1120, now + 1.0);
      bp.frequency.exponentialRampToValueAtTime(480, now + 2.4);
      bp.Q.value = 0.85;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(1.3, now + 0.8);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 2.6);
      return;
    }

    if (kind === 'message_ding' || kind === 'bell') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(kind === 'bell' ? 740 : 880, now);
      osc.frequency.exponentialRampToValueAtTime(kind === 'bell' ? 980 : 1320, now + 0.06);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.75, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.55);
      return;
    }

    if (kind === 'thunder' || kind === 'thunder_loud') {
      const dur = kind === 'thunder_loud' ? 2.6 : 1.9;
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(kind === 'thunder_loud' ? 420 : 280, now);
      lp.frequency.exponentialRampToValueAtTime(65, now + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(kind === 'thunder_loud' ? 2.4 : 1.8, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.45, now + 0.55);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + dur + 0.05);
      return;
    }

    if (kind === 'footsteps') {
      [0, 0.46, 0.92, 1.38].forEach((offset, idx) => {
        const src = ctx.createBufferSource();
        src.buffer = this.getPinkNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(260 + (idx % 2) * 55, now + offset);
        bp.Q.value = 1.6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(1.3, now + offset + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
        src.connect(bp);
        bp.connect(g);
        connectWithPan(g, idx % 2 === 0 ? -0.25 : 0.25);
        src.start(now + offset);
        src.stop(now + offset + 0.16);
      });
      return;
    }

    if (kind === 'heartbeat') {
      [0, 0.28, 0.95, 1.23].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx % 2 === 0 ? 78 : 62, now + offset);
        osc.frequency.exponentialRampToValueAtTime(36, now + offset + 0.14);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(idx % 2 === 0 ? 1.8 : 1.1, now + offset + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + offset);
        osc.stop(now + offset + 0.2);
      });
      return;
    }

    if (kind === 'gunshot') {
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.exponentialRampToValueAtTime(160, now + 0.25);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(2.6, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.38);
      return;
    }

    if (kind === 'paper_turn') {
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2100, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.85, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.32);
      return;
    }

    if (kind === 'applause') {
      [0, 0.14, 0.28, 0.42, 0.58, 0.72, 0.88, 1.05].forEach((offset) => {
        const src = ctx.createBufferSource();
        src.buffer = this.getPinkNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1100 + Math.random() * 500, now + offset);
        bp.Q.value = 1.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(0.95, now + offset + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.masterGain!);
        src.start(now + offset);
        src.stop(now + offset + 0.14);
      });
      return;
    }

    if (kind === 'breathing_pant') {
      [0, 0.68].forEach((offset) => {
        const src = ctx.createBufferSource();
        src.buffer = this.getPinkNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(520, now + offset);
        bp.frequency.linearRampToValueAtTime(780, now + offset + 0.25);
        bp.Q.value = 2.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(0.9, now + offset + 0.16);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.52);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.masterGain!);
        src.start(now + offset);
        src.stop(now + offset + 0.56);
      });
      return;
    }

    if (
      kind === 'transition' ||
      kind === 'swoosh' ||
      kind === 'tense' ||
      kind === 'halloween' ||
      kind === 'beast' ||
      kind === 'zombie' ||
      kind === 'eerie_laugh' ||
      kind === 'crowd_laugh' ||
      kind === 'scream'
    ) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = kind === 'tense' || kind === 'halloween' ? 'sawtooth' : 'sine';
      const startFreq = kind === 'transition' || kind === 'swoosh' ? 280 : 120;
      const endFreq = kind === 'transition' || kind === 'swoosh' ? 90 : 72;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.9);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(kind === 'tense' || kind === 'halloween' ? 320 : 600, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.8, now + 0.18);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.05);
    }
  }
}

export const ambienceEngine = new AmbienceEngine();
