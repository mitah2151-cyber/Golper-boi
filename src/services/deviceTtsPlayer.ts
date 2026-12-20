import { Capacitor, type PluginListenerHandle, registerPlugin } from '@capacitor/core';
import {
  type AudioLanguageCode,
  detectTextLanguageCode,
} from '../data/languages';
import type {
  PrebuiltVoiceName,
  ScriptCharacterDirection,
  ScriptCue,
  SpeakerGender,
} from '../data/madamTypes';
import {
  extractInlineActingDirection,
  resolveVoiceForSpeaker,
} from '../data/storiesRegistry';

interface DeviceTtsNativePlugin {
  getAvailability(): Promise<{ available: boolean; bengaliSupported: boolean }>;
  speak(options: {
    text: string;
    utteranceId: string;
    lang?: string;
    gender?: SpeakerGender;
    rate: number;
    pitch: number;
  }): Promise<{ ok: boolean }>;
  stop(): Promise<void>;
  addListener(
    eventName: 'ttsEvent',
    listenerFunc: (data: { type: 'start' | 'done' | 'error'; utteranceId: string }) => void
  ): Promise<PluginListenerHandle>;
}

const DeviceTts = registerPlugin<DeviceTtsNativePlugin>('DeviceTts');

function pitchForVoice(voice: PrebuiltVoiceName, gender: SpeakerGender): number {
  if (gender === 'female') {
    return voice === 'Zephyr' ? 1.25 : 1.16;
  }
  if (voice === 'Charon') return 0.72;
  if (voice === 'Fenrir') return 0.8;
  return 0.89;
}

function sanitizeTextForDeviceTts(text: string): string {
  const { cleanText } = extractInlineActingDirection(text);
  return cleanText
    .replace(/\*{2,}/g, ', ')
    .replace(/—+/g, ', ')
    .replace(/\.{3,}/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

const FEMALE_OS_VOICE_HINTS = [
  'female',
  'woman',
  'nabanita',
  'tanishaa',
  'swara',
  'lekha',
  'kalpana',
  'heera',
  'zira',
  'jenny',
  'aria',
  'samantha',
  'victoria',
  'karen',
  'moira',
  'tessa',
  'veena',
  'neerja',
  'shruti',
  'dhwani',
];

const MALE_OS_VOICE_HINTS = [
  'male',
  'man',
  'pradeep',
  'bashkar',
  'madhur',
  'hemant',
  'ravi',
  'rishi',
  'david',
  'mark',
  'guy',
  'daniel',
  'george',
  'alex',
  'prabhat',
  'niranjan',
];

function selectBrowserVoiceForGender(
  voices: SpeechSynthesisVoice[],
  langCode: string,
  gender: SpeakerGender
): SpeechSynthesisVoice | undefined {
  const targetLower = langCode.toLowerCase();
  const baseLang = targetLower.split('-')[0];
  const langVoices = voices.filter((v) => {
    const vl = v.lang.toLowerCase();
    return vl === targetLower || vl.startsWith(`${baseLang}-`) || vl.startsWith(baseLang);
  });
  if (langVoices.length === 0) return undefined;

  const hints = gender === 'female' ? FEMALE_OS_VOICE_HINTS : MALE_OS_VOICE_HINTS;
  const oppHints = gender === 'female' ? MALE_OS_VOICE_HINTS : FEMALE_OS_VOICE_HINTS;

  const exactGender = langVoices.find((v) => {
    const n = v.name.toLowerCase();
    return hints.some((h) => n.includes(h)) && !oppHints.some((o) => n.includes(o));
  });
  if (exactGender) return exactGender;

  if (langVoices.length >= 2 && gender === 'male') {
    // Prefer a voice that is not explicitly female-hinted
    const nonFemale = langVoices.find(
      (v) => !FEMALE_OS_VOICE_HINTS.some((h) => v.name.toLowerCase().includes(h))
    );
    if (nonFemale) return nonFemale;
    return langVoices[1];
  }

  return (
    langVoices.find((v) => v.lang.toLowerCase() === targetLower) ?? langVoices[0]
  );
}

function estimateCueDurationSec(cue: ScriptCue, rate: number): number {
  const base = Math.max(1.2, cue.text.length / 13.5 + 0.35);
  return base / Math.max(0.6, rate);
}

export interface DeviceTtsCallbacks {
  onProgress: (currentTimeSec: number, totalDurationSec: number) => void;
  onComplete: () => void;
  onError: (message: string) => void;
}

class DeviceTtsSequencer {
  private cues: ScriptCue[] = [];
  private cueStartTimes: number[] = [];
  private totalDurationSec = 0;
  private currentCueIdx = 0;
  private cueStartedAtMs = 0;
  private rate = 1;
  private defaultVoice: PrebuiltVoiceName = 'Puck';
  private storyDirections: ScriptCharacterDirection[] | undefined = undefined;
  private langCode: Exclude<AudioLanguageCode, 'auto'> = 'bn-BD';
  private isPlaying = false;
  private sessionId = 0;
  private tickerId: number | null = null;
  private nativeListener: PluginListenerHandle | null = null;
  private activeUtteranceId: string | null = null;
  private callbacks: DeviceTtsCallbacks | null = null;

  private recomputeTimings() {
    this.cueStartTimes = [];
    let acc = 0;
    for (const cue of this.cues) {
      this.cueStartTimes.push(acc);
      acc += estimateCueDurationSec(cue, this.rate);
    }
    this.totalDurationSec = Math.max(1, acc);
  }

  private clearTicker() {
    if (this.tickerId !== null) {
      window.clearInterval(this.tickerId);
      this.tickerId = null;
    }
  }

  private startTicker(mySession: number) {
    this.clearTicker();
    this.tickerId = window.setInterval(() => {
      if (!this.isPlaying || this.sessionId !== mySession) return;
      const cue = this.cues[this.currentCueIdx];
      const cueStart = this.cueStartTimes[this.currentCueIdx] ?? 0;
      const cueEst = cue ? estimateCueDurationSec(cue, this.rate) : 1;
      const elapsedInCue = (Date.now() - this.cueStartedAtMs) / 1000;
      const approx = Math.min(
        this.totalDurationSec,
        cueStart + Math.min(cueEst * 0.95, Math.max(0, elapsedInCue))
      );
      this.callbacks?.onProgress(approx, this.totalDurationSec);
    }, 250);
  }

  private async cancelEngineSpeech(): Promise<void> {
    this.activeUtteranceId = null;
    if (Capacitor.isNativePlatform()) {
      await DeviceTts.stop().catch(() => undefined);
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancellation errors
      }
    }
  }

  private async ensureNativeListener(): Promise<void> {
    if (!Capacitor.isNativePlatform() || this.nativeListener) return;
    try {
      this.nativeListener = await DeviceTts.addListener('ttsEvent', (ev) => {
        if (!this.isPlaying) return;
        if (!ev.utteranceId || ev.utteranceId !== this.activeUtteranceId) return;
        if (ev.type === 'done' || ev.type === 'error') {
          this.advanceCue(this.sessionId);
        }
      });
    } catch {
      this.nativeListener = null;
    }
  }

  private advanceCue(expectedSession: number) {
    if (!this.isPlaying || this.sessionId !== expectedSession) return;
    if (this.currentCueIdx + 1 >= this.cues.length) {
      this.isPlaying = false;
      this.clearTicker();
      this.callbacks?.onProgress(this.totalDurationSec, this.totalDurationSec);
      this.callbacks?.onComplete();
      return;
    }
    this.currentCueIdx += 1;
    void this.speakCurrentCue(expectedSession);
  }

  private async speakCurrentCue(expectedSession: number): Promise<void> {
    if (!this.isPlaying || this.sessionId !== expectedSession) return;
    const cue = this.cues[this.currentCueIdx];
    if (!cue) {
      this.advanceCue(expectedSession);
      return;
    }

    this.cueStartedAtMs = Date.now();
    const resolvedProfile = resolveVoiceForSpeaker(
      cue.speaker,
      this.defaultVoice,
      undefined,
      this.storyDirections
    );
    const pitch = pitchForVoice(
      resolvedProfile.prebuiltVoice,
      resolvedProfile.gender
    );
    const uttId = `s${expectedSession}_c${this.currentCueIdx}_${Date.now()}`;
    this.activeUtteranceId = uttId;

    const spokenText = sanitizeTextForDeviceTts(cue.text);
    if (!spokenText) {
      this.advanceCue(expectedSession);
      return;
    }
    if (Capacitor.isNativePlatform()) {
      await this.ensureNativeListener();
      try {
        await DeviceTts.speak({
          text: spokenText,
          utteranceId: uttId,
          lang: this.langCode,
          gender: resolvedProfile.gender,
          rate: this.rate,
          pitch,
        });
      } catch {
        if (this.sessionId === expectedSession) {
          await this.stop();
          this.callbacks?.onError(
            'এই ডিভাইসের Text-to-Speech ইঞ্জিন প্রস্তুত নয়। ফোনের Settings > Text-to-speech পরীক্ষা করুন।'
          );
        }
      }
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      await this.stop();
      this.callbacks?.onError('এই ব্রাউজারে বিল্ট-ইন ভয়েস সাপোর্ট নেই।');
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(spokenText);
      const voices = window.speechSynthesis.getVoices();
      const matchedVoice = selectBrowserVoiceForGender(
        voices,
        this.langCode,
        resolvedProfile.gender
      );

      if (matchedVoice) {
        utterance.voice = matchedVoice;
        utterance.lang = matchedVoice.lang;
      } else {
        utterance.lang = this.langCode;
      }
      utterance.rate = this.rate;
      utterance.pitch = pitch;

      utterance.onend = () => {
        if (this.activeUtteranceId === uttId) {
          this.advanceCue(expectedSession);
        }
      };
      utterance.onerror = (ev) => {
        if (ev.error === 'interrupted' || ev.error === 'canceled') return;
        if (this.activeUtteranceId === uttId) {
          this.advanceCue(expectedSession);
        }
      };

      window.speechSynthesis.speak(utterance);
    } catch {
      await this.stop();
      this.callbacks?.onError('ডিভাইস ভয়েস চালু করা যায়নি।');
    }
  }

  public async startBlock(
    cues: ScriptCue[],
    rate: number,
    callbacks: DeviceTtsCallbacks,
    targetLanguage: AudioLanguageCode = 'auto',
    defaultVoice: PrebuiltVoiceName = 'Puck',
    storyDirections?: ScriptCharacterDirection[]
  ): Promise<void> {
    await this.stop();
    if (cues.length === 0) {
      callbacks.onComplete();
      return;
    }

    const detected = detectTextLanguageCode(
      cues
        .slice(0, 3)
        .map((c) => c.text)
        .join(' ')
    );
    this.langCode = targetLanguage === 'auto' ? detected : targetLanguage;
    this.defaultVoice = defaultVoice;
    this.storyDirections = storyDirections;

    this.sessionId += 1;
    const mySession = this.sessionId;
    this.cues = cues;
    this.rate = rate;
    this.currentCueIdx = 0;
    this.callbacks = callbacks;
    this.recomputeTimings();
    this.isPlaying = true;
    this.callbacks.onProgress(0, this.totalDurationSec);
    this.startTicker(mySession);
    await this.speakCurrentCue(mySession);
  }

  public async pause(): Promise<void> {
    if (!this.isPlaying) return;
    this.isPlaying = false;
    this.clearTicker();
    await this.cancelEngineSpeech();
  }

  public async resume(): Promise<void> {
    if (this.isPlaying || this.cues.length === 0) return;
    this.isPlaying = true;
    this.startTicker(this.sessionId);
    await this.speakCurrentCue(this.sessionId);
  }

  public async seekTo(seconds: number): Promise<void> {
    if (this.cues.length === 0) return;
    const clamped = Math.max(0, Math.min(this.totalDurationSec, seconds));
    let targetIdx = 0;
    for (let i = 0; i < this.cueStartTimes.length; i++) {
      if (this.cueStartTimes[i] <= clamped) {
        targetIdx = i;
      } else {
        break;
      }
    }
    this.currentCueIdx = targetIdx;
    this.callbacks?.onProgress(
      this.cueStartTimes[targetIdx] ?? 0,
      this.totalDurationSec
    );
    if (this.isPlaying) {
      await this.cancelEngineSpeech();
      await this.speakCurrentCue(this.sessionId);
    }
  }

  public async setPlaybackRate(nextRate: number): Promise<void> {
    this.rate = nextRate;
    const progressRatio =
      this.totalDurationSec > 0
        ? (this.cueStartTimes[this.currentCueIdx] ?? 0) / this.totalDurationSec
        : 0;
    this.recomputeTimings();
    const mappedSec = progressRatio * this.totalDurationSec;
    this.callbacks?.onProgress(mappedSec, this.totalDurationSec);
    if (this.isPlaying) {
      await this.cancelEngineSpeech();
      await this.speakCurrentCue(this.sessionId);
    }
  }

  public getCurrentTime(): number {
    if (this.cues.length === 0) return 0;
    return this.cueStartTimes[this.currentCueIdx] ?? 0;
  }

  public getDuration(): number {
    return this.totalDurationSec;
  }

  public async stop(): Promise<void> {
    this.sessionId += 1;
    this.isPlaying = false;
    this.clearTicker();
    await this.cancelEngineSpeech();
    this.cues = [];
    this.cueStartTimes = [];
    this.totalDurationSec = 0;
    this.currentCueIdx = 0;
    this.callbacks = null;
  }
}

export const deviceTtsSequencer = new DeviceTtsSequencer();
