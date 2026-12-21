import type { EpisodeMeta, ScriptCue } from '../data/madamTypes';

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

export type SceneSfxKind =
  | 'footsteps'
  | 'water_footsteps'
  | 'night_crickets'
  | 'eerie_laugh'
  | 'door_knock'
  | 'breathing_pant'
  | 'thunder'
  | 'rain_gust'
  | 'heartbeat'
  | 'water_splash'
  | 'match_fire'
  | 'fall_thud'
  | 'morning_birds'
  | 'soft_chime';

export interface AtmosphereSnapshot {
  mood: AtmosphereMood;
  moodLabelBn: string;
  moodLabelEn: string;
  activeSfxLabelBn: string | null;
  activeSfxLabelEn: string | null;
}

const MOOD_LABELS: Record<AtmosphereMood, { bn: string; en: string }> = {
  horror_river: { bn: 'রাতের নদী ও মৃদু সুর', en: 'Night River Score' },
  horror_storm: { bn: 'ঝড়ের রাত ও আতঙ্কের সুর', en: 'Stormy Night Score' },
  horror_forest: { bn: 'নিস্তব্ধ গ্রাম ও রাতের আবহ', en: 'Quiet Haunted Village' },
  morning_calm: { bn: 'সকালের শান্ত আবহ', en: 'Calm Morning' },
  romantic_dusk: { bn: 'কোমল আবহসংগীত', en: 'Warm Dusk Score' },
  classroom: { bn: 'শান্ত কক্ষের আবহ', en: 'Quiet Room Tone' },
  shore_dusk: { bn: 'সমুদ্রসৈকতের ঢেউ', en: 'Ocean Surf' },
  hotel_night: { bn: 'রাতের নীরব আবহ', en: 'Midnight Quiet' },
};

const SFX_LABELS: Record<SceneSfxKind, { bn: string; en: string }> = {
  footsteps: { bn: 'হাঁটার শব্দ', en: 'Footsteps' },
  water_footsteps: { bn: 'পানির উপর হাঁটা', en: 'Water Steps' },
  night_crickets: { bn: 'ঝিঁঝিঁ পোকা', en: 'Night Crickets' },
  eerie_laugh: { bn: 'পেছনে ভয়ংকর হাসি', en: 'Eerie Laugh' },
  door_knock: { bn: 'দরজায় ধাক্কা', en: 'Door Knock' },
  breathing_pant: { bn: 'ভারী শ্বাস', en: 'Heavy Breathing' },
  thunder: { bn: 'বজ্রপাত', en: 'Thunder' },
  rain_gust: { bn: 'বৃষ্টি ও বাতাস', en: 'Rain & Wind' },
  heartbeat: { bn: 'হৃদস্পন্দন', en: 'Heartbeat' },
  water_splash: { bn: 'পানির স্রোত / ডুব', en: 'Water Splash' },
  match_fire: { bn: 'ম্যাচ ও মশাল', en: 'Match & Torch' },
  fall_thud: { bn: 'পতন / হোঁচট', en: 'Fall Thud' },
  morning_birds: { bn: 'পাখির ডাক', en: 'Morning Birds' },
  soft_chime: { bn: 'মৃদু সুর', en: 'Soft Chime' },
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

  // Morning aftermath shifts atmosphere immediately
  if (/(পরদিন সকাল|সকালবেলা|ভোরের আলো|পাখির ডাক|morning)/i.test(cueFull)) {
    return 'morning_calm';
  }

  // Known non-horror built-in stories stay in their natural warm/quiet moods
  if (storyKey.includes('story-madam') || storyKey.includes('ম্যাডাম')) {
    if (params.fallbackAmbience === 'classroom') return 'classroom';
    if (params.fallbackAmbience === 'shore_dusk') return 'shore_dusk';
    if (params.fallbackAmbience === 'midnight_sea') return 'shore_dusk';
    return 'hotel_night';
  }

  if (storyKey.includes('ek-mutho') || storyKey.includes('ভালোবাসা')) {
    return 'romantic_dusk';
  }

  // Stormy horror (অশরীরী)
  if (
    storyKey.includes('oshoriri') ||
    storyKey.includes('অশরীরী') ||
    /(বজ্রপাত|মুষলধারে বৃষ্টি|বিদ্যুৎ চমকা|কবরস্থান|রামদা|ঝড়ের রাত)/i.test(cueFull)
  ) {
    return 'horror_storm';
  }

  // River horror (নকুল)
  if (
    storyKey.includes('nokul') ||
    storyKey.includes('নকুল') ||
    /(নদীর বাঁক|বুক পানি|নদীর স্রোত|শ্মশান|তাড়ি|মশাল|কাপালিক)/i.test(cueFull)
  ) {
    return 'horror_river';
  }

  // Village ghost/forest (পেত্নীর জামাই)
  if (
    storyKey.includes('petnir') ||
    storyKey.includes('পেত্নী') ||
    /(পেত্নী|ডাইনি|বাঁশঝাড়|পুকুরপাড়|অতৃপ্ত আত্মা)/i.test(cueFull)
  ) {
    return 'horror_forest';
  }

  // Romantic/emotional custom scripts
  if (/(ভালোবাস|মায়া|সংসার|আবেগময়|প্রেম)/i.test(cueTextOnly(params.cueText))) {
    return 'romantic_dusk';
  }

  if (params.fallbackAmbience === 'classroom') return 'classroom';
  if (params.fallbackAmbience === 'shore_dusk') return 'shore_dusk';
  if (params.fallbackAmbience === 'midnight_sea') return 'shore_dusk';
  return 'hotel_night';
}

function cueTextOnly(text?: string): string {
  return text ?? '';
}

/**
 * Restrained, story-aware SFX selector:
 * - Plain calm narration without an explicit physical/environmental action stays silent.
 * - Triggers realistic SFX only at story beats: footsteps, water wading, eerie laugh while fleeing,
 *   door knock, thunder strikes, match/torch, heavy breathing/heartbeat, fall thud, morning birds.
 * - Night crickets trigger only on explicit dark/night scene cues (never spamming every speaker switch).
 */
export function detectSceneSfxForCue(
  mood: AtmosphereMood,
  cueText: string,
  cueDelivery = '',
  options?: { isNarration?: boolean; speakerChanged?: boolean }
): SceneSfxKind[] {
  const textOnly = cueText || '';
  const combined = `${textOnly} ${cueDelivery}`;
  const isHorror = mood.startsWith('horror');
  const isMorning = mood === 'morning_calm';
  const speakerChanged = options?.speakerChanged ?? false;
  const isNarration = options?.isNarration ?? true;

  const picked: SceneSfxKind[] = [];

  // 1. Eerie horror laugh behind the protagonist (fleeing অশরীরী / নকুল)
  if (
    isHorror &&
    /(পৈশাচিক হাসি|অপার্থিব হাসি|অশরীরীর.*হাসি|ভয়ংকর হাসি|অশরীরী.*হাসতে|হা হা হা করে হেসে|প্রতিধ্বনিময়|আমি কি মরা না)/i.test(
      combined
    )
  ) {
    picked.push('eerie_laugh');
  }

  // 2. Match strike / torch flame (high priority in dark scenes)
  if (
    !isMorning &&
    /(ম্যাচ বের|কাঠি ম্যাচ|আগুন জ্বালা|মশালে আগুন|মশালের আলো নিভে)/i.test(textOnly)
  ) {
    picked.push('match_fire');
  }

  // 3. Wading / running through water (পানির উপর হাঁটার / ছুটে যাওয়ার শব্দ)
  if (
    !isMorning &&
    /(হাঁটু পানি|বুক পানি|পানি ভেঙে|পানির মধ্যে দিয়ে|পানির মধ্যে ছুটে|মাঠের মধ্যে হাঁটু|তীরের দিকে ছুট|তীরের দিকে দৌড়|তীরের দিকে এগিয়ে)/i.test(
      textOnly
    )
  ) {
    picked.push('water_footsteps');
  } else if (
    !isMorning &&
    /(হেঁটে|হাঁটা শুরু|দৌড় দিলাম|এক দৌড়|রাস্তা দিয়ে|ছুটতে লাগলাম|রওনা হলাম)/i.test(
      textOnly
    )
  ) {
    // 4. Footsteps on dry/muddy ground
    picked.push('footsteps');
  }

  // 5. Door knock
  if (/(দরজাতে কয়েকবার ধাক্কা|দরজায় ধাক্কা|দরজায় কড়া|কড়া নাড়)/i.test(textOnly)) {
    picked.push('door_knock');
  }

  // 6. Stumble / fall
  if (/(হোঁচট খেয়ে|মাটিতে পড়ে জ্ঞান|ধপাস করে)/i.test(textOnly)) {
    picked.push('fall_thud');
  }

  // 7. Thunder / lightning strike (active storm action, not backstory mention like "বজ্রপাতে ছেলেটা")
  if (
    !isMorning &&
    /(বজ্রপাত হলো|বজ্রপাত হচ্ছে|জোরে একটা বজ্রপাত|ঠাশ ঠাশ|বিদ্যুৎ চমকা|মেঘের গর্জন)/i.test(
      textOnly
    )
  ) {
    picked.push('thunder');
  }

  // 8. Water plunge / submerging (active event, never in morning aftermath summary)
  if (
    !isMorning &&
    /(ডুব দিলে|পানিতে নামছি|পানিতে নামলাম|পানির মধ্যে থেকে.*ভেসে)/i.test(textOnly)
  ) {
    picked.push('water_splash');
  }

  // 9. Heavy breathing / panic heartbeat — ONLY at genuine terror peaks
  if (isHorror && /(হাঁপাতে হাঁপাতে|শ্বাসের চাপে|দম আটকে)/i.test(combined)) {
    picked.push('breathing_pant');
  } else if (
    isHorror &&
    /(কলিজা হিম|রক্ত হিম|হৃদস্পন্দন|এটা যে নকুলের পা|পা কাঁপতে লাগলো|গলা টিপে ধরল)/i.test(
      textOnly
    )
  ) {
    picked.push('heartbeat');
  }

  // 10. Rain/wind surge only when weather intensifies
  if (
    !isMorning &&
    /(মুষলধারে বৃষ্টি|বাতাসের গতি বাড়|বাতাস বাড়ছে|স্রোত বেড়ে গেলো)/i.test(textOnly)
  ) {
    picked.push('rain_gust');
  }

  // 11. Morning birds strictly in morning scene
  if (/(পরদিন সকাল|সকালবেলা জ্ঞান ফিরলে|পাখির ডাক)/i.test(textOnly)) {
    picked.push('morning_birds');
  }

  // 12. Subtle night crickets only when entering an explicitly dark/quiet night scene
  if (
    picked.length === 0 &&
    isHorror &&
    /(গভীর রাত|কাক কালো অন্ধকার|কাককালো অন্ধকার|ঝিঁঝিঁ|নিস্তব্ধ রাত)/i.test(textOnly)
  ) {
    picked.push('night_crickets');
  }

  // 13. Rare gentle chime only on genuine affectionate dialogue lines (never from voice-cast description)
  if (
    picked.length === 0 &&
    !isNarration &&
    speakerChanged &&
    mood === 'romantic_dusk' &&
    /(ভালোবাসি|তোমাকে ভালোবাস|জড়িয়ে ধর|জড়িয়ে ধর|হাসিমুখে|মায়া লাগে)/i.test(textOnly)
  ) {
    picked.push('soft_chime');
  }

  // Cap at max 2 tasteful SFX per cue
  return Array.from(new Set(picked)).slice(0, 2);
}

class AmbienceEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeCleanup: (() => void) | null = null;
  private currentKind: AmbienceKind = 'hotel_night';
  private currentMood: AtmosphereMood | null = null;
  private activeSfx: SceneSfxKind | null = null;
  private sfxClearTimer: number | null = null;
  private lastCueTriggerId: string | null = null;
  private lastSpeaker: string | null = null;
  private enabled = true;
  private isAudioPlaying = false;
  private listeners = new Set<(snap: AtmosphereSnapshot) => void>();
  private pinkNoiseBuf: AudioBuffer | null = null;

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
    const sl = this.activeSfx ? SFX_LABELS[this.activeSfx] : null;
    return {
      mood,
      moodLabelBn: ml.bn,
      moodLabelEn: ml.en,
      activeSfxLabelBn: sl?.bn ?? null,
      activeSfxLabelEn: sl?.en ?? null,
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
      this.stopNodesOnly();
      this.emitSnapshot();
      return;
    }
    const targetMood =
      this.currentMood ?? detectAtmosphereMood({ fallbackAmbience: kind });
    if (this.isAudioPlaying) {
      this.playMood(targetMood);
    }
    this.emitSnapshot();
  }

  public setPlaybackActive(active: boolean): void {
    this.isAudioPlaying = active;
    if (!active) {
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.3);
      }
      return;
    }
    if (this.enabled) {
      const targetMood =
        this.currentMood ?? detectAtmosphereMood({ fallbackAmbience: this.currentKind });
      this.playMood(targetMood);
    }
  }

  public setScene(
    kind: AmbienceKind,
    context?: { storyId?: string; storyTitle?: string; cue?: ScriptCue }
  ): void {
    this.currentKind = kind;
    const nextMood = detectAtmosphereMood({
      fallbackAmbience: kind,
      storyId: context?.storyId,
      storyTitle: context?.storyTitle,
      cueText: context?.cue?.text,
      cueDelivery: context?.cue?.delivery,
    });
    const moodChanged = this.currentMood !== nextMood;
    this.currentMood = nextMood;

    if (this.enabled && this.isAudioPlaying && (moodChanged || !this.activeCleanup)) {
      this.playMood(nextMood);
    }
    if (moodChanged) {
      this.emitSnapshot();
    }
  }

  public updateCueContext(params: {
    fallbackAmbience: AmbienceKind;
    storyId?: string;
    storyTitle?: string;
    cue: ScriptCue | undefined;
    isPlaying: boolean;
  }): void {
    this.isAudioPlaying = params.isPlaying;
    if (!params.cue) {
      this.setScene(params.fallbackAmbience, {
        storyId: params.storyId,
        storyTitle: params.storyTitle,
      });
      return;
    }

    const mood = detectAtmosphereMood({
      fallbackAmbience: params.fallbackAmbience,
      storyId: params.storyId,
      storyTitle: params.storyTitle,
      cueText: params.cue.text,
      cueDelivery: params.cue.delivery,
    });

    const moodChanged = this.currentMood !== mood;
    this.currentKind = params.fallbackAmbience;
    this.currentMood = mood;

    if (this.enabled && params.isPlaying && (moodChanged || !this.activeCleanup)) {
      this.playMood(mood);
    }

    if (params.isPlaying && this.enabled && this.lastCueTriggerId !== params.cue.id) {
      const speakerChanged =
        this.lastSpeaker !== null && this.lastSpeaker !== params.cue.speaker;
      this.lastSpeaker = params.cue.speaker;
      this.lastCueTriggerId = params.cue.id;

      const sfxList = detectSceneSfxForCue(mood, params.cue.text, params.cue.delivery, {
        isNarration: params.cue.isNarration,
        speakerChanged,
      });

      if (sfxList.length > 0) {
        this.triggerSfx(sfxList[0]);
        if (sfxList[1]) {
          const cueId = params.cue.id;
          window.setTimeout(() => {
            if (this.enabled && this.isAudioPlaying && this.lastCueTriggerId === cueId) {
              this.triggerSfx(sfxList[1]);
            }
          }, 2600);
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
    this.stopNodesOnly();
    this.lastCueTriggerId = null;
    this.lastSpeaker = null;
    this.emitSnapshot();
  }

  private stopNodesOnly(): void {
    if (this.activeCleanup) {
      this.activeCleanup();
      this.activeCleanup = null;
    }
    if (this.sfxClearTimer !== null) {
      window.clearTimeout(this.sfxClearTimer);
      this.sfxClearTimer = null;
    }
    this.activeSfx = null;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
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
      this.masterGain.connect(this.ctx.destination);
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
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    this.pinkNoiseBuf = buffer;
    return buffer;
  }

  private getMoodTargetLevel(mood: AtmosphereMood): number {
    switch (mood) {
      case 'horror_storm':
        return 0.095;
      case 'horror_river':
        return 0.085;
      case 'horror_forest':
        return 0.075;
      case 'shore_dusk':
        return 0.075;
      case 'romantic_dusk':
        return 0.06;
      case 'morning_calm':
        return 0.055;
      case 'hotel_night':
        return 0.055;
      case 'classroom':
        return 0.04;
    }
  }

  private playMood(mood: AtmosphereMood): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (this.activeCleanup) {
      this.activeCleanup();
      this.activeCleanup = null;
    }

    this.currentMood = mood;
    const now = ctx.currentTime;
    const disposers: Array<() => void> = [];

    // 1. Subtle Environmental Bed (never masks Bengali speech)
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.getPinkNoiseBuffer(ctx);
    noiseSrc.loop = true;

    const filter = ctx.createBiquadFilter();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const bedGain = ctx.createGain();

    if (mood === 'horror_storm') {
      filter.type = 'bandpass';
      filter.frequency.value = 620;
      filter.Q.value = 0.6;
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 240;
      bedGain.gain.value = 0.85;
    } else if (mood === 'horror_river') {
      filter.type = 'lowpass';
      filter.frequency.value = 430;
      filter.Q.value = 0.85;
      lfo.frequency.value = 0.09;
      lfoGain.gain.value = 160;
      bedGain.gain.value = 0.8;
    } else if (mood === 'horror_forest') {
      filter.type = 'bandpass';
      filter.frequency.value = 360;
      filter.Q.value = 1.0;
      lfo.frequency.value = 0.07;
      lfoGain.gain.value = 95;
      bedGain.gain.value = 0.5;
    } else if (mood === 'shore_dusk') {
      filter.type = 'lowpass';
      filter.frequency.value = 500;
      filter.Q.value = 0.85;
      lfo.frequency.value = 0.11;
      lfoGain.gain.value = 230;
      bedGain.gain.value = 0.9;
    } else if (mood === 'morning_calm') {
      filter.type = 'lowpass';
      filter.frequency.value = 400;
      filter.Q.value = 0.6;
      lfo.frequency.value = 0.07;
      lfoGain.gain.value = 65;
      bedGain.gain.value = 0.3;
    } else if (mood === 'romantic_dusk') {
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 0.7;
      lfo.frequency.value = 0.06;
      lfoGain.gain.value = 50;
      bedGain.gain.value = 0.22;
    } else if (mood === 'classroom') {
      filter.type = 'lowpass';
      filter.frequency.value = 300;
      filter.Q.value = 0.7;
      lfo.frequency.value = 0.06;
      lfoGain.gain.value = 30;
      bedGain.gain.value = 0.4;
    } else {
      filter.type = 'bandpass';
      filter.frequency.value = 230;
      filter.Q.value = 1.1;
      lfo.frequency.value = 0.05;
      lfoGain.gain.value = 35;
      bedGain.gain.value = 0.48;
    }

    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    noiseSrc.connect(filter);
    filter.connect(bedGain);
    bedGain.connect(this.masterGain);
    noiseSrc.start(now);
    lfo.start(now);

    disposers.push(() => {
      try {
        noiseSrc.stop();
        lfo.stop();
        noiseSrc.disconnect();
        lfo.disconnect();
        lfoGain.disconnect();
        filter.disconnect();
        bedGain.disconnect();
      } catch {
        // Ignore stopped nodes
      }
    });

    // 2. Story-Matched Gentle Background Music Pad
    const chordMap: Record<
      AtmosphereMood,
      { freqs: number[]; type: OscillatorType; level: number; cutoff: number }
    > = {
      horror_river: { freqs: [73.42, 110.0], type: 'sawtooth', level: 0.09, cutoff: 220 },
      horror_storm: { freqs: [65.41, 77.78, 92.5], type: 'sawtooth', level: 0.11, cutoff: 210 },
      horror_forest: { freqs: [82.41, 123.47], type: 'triangle', level: 0.1, cutoff: 300 },
      morning_calm: { freqs: [130.81, 164.81, 196.0], type: 'sine', level: 0.11, cutoff: 580 },
      romantic_dusk: { freqs: [174.61, 220.0, 261.63], type: 'triangle', level: 0.085, cutoff: 520 },
      shore_dusk: { freqs: [110.0, 164.81], type: 'sine', level: 0.085, cutoff: 440 },
      hotel_night: { freqs: [98.0, 146.83], type: 'sine', level: 0.075, cutoff: 360 },
      classroom: { freqs: [130.81, 196.0], type: 'sine', level: 0.035, cutoff: 360 },
    };

    const chord = chordMap[mood];
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = chord.cutoff;
    padFilter.Q.value = 0.7;

    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0005, now);
    padGain.gain.linearRampToValueAtTime(chord.level, now + 1.8);

    const padOscs: OscillatorNode[] = chord.freqs.map((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = chord.type;
      osc.frequency.value = freq;
      osc.detune.value = (idx - 0.5) * (mood.startsWith('horror') ? 6 : 2);
      osc.connect(padFilter);
      osc.start(now);
      return osc;
    });

    padFilter.connect(padGain);
    padGain.connect(this.masterGain);

    disposers.push(() => {
      try {
        for (const osc of padOscs) {
          osc.stop();
          osc.disconnect();
        }
        padFilter.disconnect();
        padGain.disconnect();
      } catch {
        // Ignore stopped nodes
      }
    });

    // 3. Restrained natural texture ONLY for night crickets (night horror moods) and soft morning birds
    let ambientTimer: number | null = null;
    if (mood === 'horror_river' || mood === 'horror_forest' || mood === 'morning_calm') {
      const scheduleTexture = () => {
        const delayMs = 9500 + Math.random() * 8500;
        ambientTimer = window.setTimeout(() => {
          if (!this.enabled || !this.isAudioPlaying || this.currentMood !== mood) return;
          if (mood === 'morning_calm') {
            this.playSfxInternal('morning_birds', true);
          } else {
            this.playSfxInternal('night_crickets', true);
          }
          scheduleTexture();
        }, delayMs);
      };
      scheduleTexture();
    }

    disposers.push(() => {
      if (ambientTimer !== null) {
        window.clearTimeout(ambientTimer);
        ambientTimer = null;
      }
    });

    const targetLevel = this.getMoodTargetLevel(mood);
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(targetLevel, now, 0.5);

    this.activeCleanup = () => {
      for (const fn of disposers) fn();
    };
  }

  public triggerSfx(kind: SceneSfxKind): void {
    if (!this.enabled || !this.isAudioPlaying) return;
    this.playSfxInternal(kind, false);
    this.activeSfx = kind;
    this.emitSnapshot();
    if (this.sfxClearTimer !== null) {
      window.clearTimeout(this.sfxClearTimer);
    }
    this.sfxClearTimer = window.setTimeout(() => {
      this.activeSfx = null;
      this.sfxClearTimer = null;
      this.emitSnapshot();
    }, 3400);
  }

  private playSfxInternal(kind: SceneSfxKind, subtleAmbient: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const scale = subtleAmbient ? 0.5 : 1.0;

    // Helper for optional gentle stereo panning (behind / moving effect)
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

    if (kind === 'footsteps') {
      // Soft rhythmic dry/muddy footsteps (4 steps drifting slightly across stereo field)
      [0, 0.48, 0.96, 1.44].forEach((offset, idx) => {
        const src = ctx.createBufferSource();
        src.buffer = this.getPinkNoiseBuffer(ctx);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(280 + (idx % 2) * 55, now + offset);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(1.2 * scale, now + offset + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        src.connect(lp);
        lp.connect(g);
        connectWithPan(g, idx % 2 === 0 ? -0.22 : 0.22);
        src.start(now + offset);
        src.stop(now + offset + 0.18);
      });
      return;
    }

    if (kind === 'water_footsteps') {
      // Splashing wading steps through knee/chest-deep water (4 distinct splashes)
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
        g.gain.linearRampToValueAtTime(1.55 * scale, now + offset + 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.48);
        src.connect(bp);
        bp.connect(g);
        connectWithPan(g, idx % 2 === 0 ? -0.3 : 0.3);
        src.start(now + offset);
        src.stop(now + offset + 0.5);
      });
      return;
    }

    if (kind === 'eerie_laugh') {
      // Haunting echoing "ha... ha... ha..." cackle drifting behind the listener
      const bursts = [
        { t: 0.0, dur: 0.24, base: 520, end: 360, pan: -0.55, amp: 0.26 },
        { t: 0.32, dur: 0.22, base: 470, end: 320, pan: -0.25, amp: 0.24 },
        { t: 0.64, dur: 0.28, base: 420, end: 250, pan: 0.2, amp: 0.22 },
        { t: 1.05, dur: 0.36, base: 370, end: 195, pan: 0.5, amp: 0.15 }, // Distant echo
        { t: 1.55, dur: 0.42, base: 330, end: 165, pan: -0.35, amp: 0.1 }, // Faint trailing echo
      ];
      bursts.forEach((b) => {
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const bp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(b.base, now + b.t);
        osc.frequency.exponentialRampToValueAtTime(b.end, now + b.t + b.dur);
        over.type = 'triangle';
        over.frequency.setValueAtTime(b.base * 1.49, now + b.t);
        over.frequency.exponentialRampToValueAtTime(b.end * 1.45, now + b.t + b.dur);
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(760, now + b.t);
        bp.Q.value = 2.6;
        g.gain.setValueAtTime(0.0005, now + b.t);
        g.gain.linearRampToValueAtTime(b.amp * scale, now + b.t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0005, now + b.t + b.dur);
        osc.connect(bp);
        over.connect(bp);
        bp.connect(g);
        connectWithPan(g, b.pan);
        osc.start(now + b.t);
        over.start(now + b.t);
        osc.stop(now + b.t + b.dur + 0.05);
        over.stop(now + b.t + b.dur + 0.05);
      });
      return;
    }

    if (kind === 'door_knock') {
      [0, 0.34, 0.68].forEach((offset) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(165, now + offset);
        osc.frequency.exponentialRampToValueAtTime(62, now + offset + 0.09);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(1.8 * scale, now + offset + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + offset);
        osc.stop(now + offset + 0.16);
      });
      return;
    }

    if (kind === 'breathing_pant') {
      [0, 0.72].forEach((offset) => {
        const src = ctx.createBufferSource();
        src.buffer = this.getPinkNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(520, now + offset);
        bp.frequency.exponentialRampToValueAtTime(320, now + offset + 0.45);
        bp.Q.value = 1.6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(0.95 * scale, now + offset + 0.14);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.48);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.masterGain!);
        src.start(now + offset);
        src.stop(now + offset + 0.52);
      });
      return;
    }

    if (kind === 'thunder') {
      const src = ctx.createBufferSource();
      src.buffer = this.getPinkNoiseBuffer(ctx);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(195, now);
      lp.frequency.exponentialRampToValueAtTime(52, now + 2.8);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(2.6 * scale, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + 3.2);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 3.3);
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
      g.gain.linearRampToValueAtTime(1.35 * scale, now + 0.8);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 2.6);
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
      g.gain.linearRampToValueAtTime(1.8 * scale, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.3);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      src.stop(now + 1.4);
      return;
    }

    if (kind === 'heartbeat') {
      [0, 0.28, 0.92, 1.2].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx % 2 === 0 ? 64 : 52, now + offset);
        osc.frequency.exponentialRampToValueAtTime(36, now + offset + 0.18);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(
          (idx % 2 === 0 ? 1.8 : 1.15) * scale,
          now + offset + 0.03
        );
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(now + offset);
        osc.stop(now + offset + 0.24);
      });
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
      g.gain.linearRampToValueAtTime(0.95 * scale, now + 0.05);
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
      g.gain.linearRampToValueAtTime(2.0 * scale, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.38);
      return;
    }

    if (kind === 'night_crickets') {
      [0, 0.14, 0.28, 0.9, 1.04, 1.18].forEach((offset) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 3900 + Math.random() * 240;
        g.gain.setValueAtTime(0.0005, now + offset);
        g.gain.linearRampToValueAtTime(0.06 * scale, now + offset + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.09);
        osc.connect(g);
        connectWithPan(g, Math.random() * 0.8 - 0.4);
        osc.start(now + offset);
        osc.stop(now + offset + 0.1);
      });
      return;
    }

    if (kind === 'morning_birds') {
      const chirps = [
        { t: 0, f1: 2100, f2: 2850, pan: -0.35 },
        { t: 0.24, f1: 2450, f2: 1950, pan: 0.25 },
        { t: 0.72, f1: 2250, f2: 3000, pan: 0.1 },
      ];
      chirps.forEach((c) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(c.f1, now + c.t);
        osc.frequency.exponentialRampToValueAtTime(c.f2, now + c.t + 0.13);
        g.gain.setValueAtTime(0.0005, now + c.t);
        g.gain.linearRampToValueAtTime(0.1 * scale, now + c.t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0005, now + c.t + 0.16);
        osc.connect(g);
        connectWithPan(g, c.pan);
        osc.start(now + c.t);
        osc.stop(now + c.t + 0.18);
      });
      return;
    }

    if (kind === 'soft_chime') {
      const notes = [349.23, 440.0, 523.25];
      const freq = notes[Math.floor(Math.random() * notes.length)];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0005, now);
      g.gain.linearRampToValueAtTime(0.12 * scale, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 2.0);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 2.1);
    }
  }
}

export const ambienceEngine = new AmbienceEngine();
