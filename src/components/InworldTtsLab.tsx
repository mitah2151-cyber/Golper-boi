import { useEffect, useRef, useState } from 'react';
import {
  FlaskConical,
  Loader2,
  Play,
  RefreshCw,
  Square,
  Wifi,
} from 'lucide-react';
import { createEphemeralAudioObjectUrl } from '../services/audioStorage';
import {
  fetchInworldStatus,
  fetchInworldVoices,
  type InworldTtsStatus,
  type InworldVoiceOption,
  previewVoiceSample,
} from '../services/geminiTtsClient';

export function InworldTtsLab() {
  const [status, setStatus] = useState<InworldTtsStatus | null>(null);
  const [voices, setVoices] = useState<InworldVoiceOption[]>([]);
  const [voicesSource, setVoicesSource] = useState<'live' | 'catalog'>('catalog');
  const [loadingVoices, setLoadingVoices] = useState(false);

  const [modelId, setModelId] = useState('inworld-tts-2');
  const [voiceId, setVoiceId] = useState('Salma');
  const [deliveryMode, setDeliveryMode] = useState<'STABLE' | 'BALANCED' | 'CREATIVE'>('BALANCED');
  const [audioFormat, setAudioFormat] = useState<'mp3' | 'wav'>('mp3');
  const [includeWordTimestamps, setIncludeWordTimestamps] = useState(true);
  const [sampleText, setSampleText] = useState(
    'নমস্কার! গল্পের বই স্টুডিওতে ইনওয়ার্ল্ড বাংলা ভয়েস পরীক্ষা চলছে।'
  );
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const [playing, setPlaying] = useState(false);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setPlaying(false);
  };

  const loadVoices = async () => {
    setLoadingVoices(true);
    try {
      const res = await fetchInworldVoices();
      if (res && res.voices.length > 0) {
        setVoices(res.voices);
        setVoicesSource(res.source);
        setVoiceId((prev) =>
          res.voices.some((v) => v.voiceId === prev)
            ? prev
            : res.voices[0].voiceId
        );
      }
    } finally {
      setLoadingVoices(false);
    }
  };

  useEffect(() => {
    let active = true;
    const init = async () => {
      const s = await fetchInworldStatus();
      if (!active) return;
      setStatus(s);
      if (s?.defaultModel) setModelId(s.defaultModel);
      if (s?.defaultVoices?.length) {
        setVoices(s.defaultVoices);
      }
      await loadVoices();
    };
    void init();
    return () => {
      active = false;
      stopAudio();
    };
  }, []);

  const handleTest = async () => {
    if (playing) {
      stopAudio();
      return;
    }
    setError(null);
    setMessage(null);
    setTesting(true);
    try {
      const selected = voices.find((v) => v.voiceId === voiceId);
      const res = await previewVoiceSample({
        text: sampleText,
        voiceName: voiceId,
        gender: selected?.gender === 'male' ? 'male' : 'female',
        style: 'Natural expressive storytelling',
        preferredTtsProvider: 'inworld',
        modelId,
        targetLanguageCode: 'bn-IN',
        deliveryMode,
        timestampType: includeWordTimestamps ? 'WORD' : undefined,
        audioFormat,
      });
      stopAudio();
      const url = createEphemeralAudioObjectUrl(res.audioBase64, res.mimeType);
      objectUrlRef.current = url;
      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      audio.src = url;
      audio.onended = () => stopAudio();
      audio.onerror = () => stopAudio();
      setPlaying(true);
      await audio.play();
      const tsNote = res.wordTimestamps?.length
        ? ` · ${res.wordTimestamps.length}টি শব্দের টাইমস্ট্যাম্প`
        : '';
      setMessage(
        `Inworld AI (${modelId} · ${voiceId} · ${deliveryMode} · ${audioFormat.toUpperCase()}${tsNote}) অস্থায়ী প্রিভিউ চলছে।`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Inworld TTS পরীক্ষা ব্যর্থ হয়েছে।'
      );
    } finally {
      setTesting(false);
    }
  };

  const models = status?.models ?? [
    { id: 'inworld-tts-2', label: 'Inworld TTS-2 (মানসম্মত · বাংলা সমর্থিত)' },
    { id: 'inworld-tts-2-flash', label: 'Inworld TTS-2 Flash (দ্রুত লো-লেটেন্সি)' },
  ];

  return (
    <div className="gb-card space-y-4 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <FlaskConical className="h-5 w-5 text-[var(--gb-accent)]" />
          <div>
            <h2 className="font-serif text-lg font-bold text-[var(--gb-text)]">
              Inworld AI TTS পরীক্ষামূলক ল্যাব
            </h2>
            <p className="text-xs text-[var(--gb-text-muted)]">
              গল্পের অডিও ডিফল্ট (auto) মোডে তৈরি হয়ে অফলাইনে স্থায়ীভাবে সেভ থাকে; নিচের টেস্ট প্রিভিউ শুধু অস্থায়ীভাবে চলে।
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-md px-2 py-1 text-[11px] font-bold ${
              status?.inworldApiKeyConfigured
                ? 'bg-[var(--gb-success)]/15 text-[var(--gb-success)]'
                : 'bg-[var(--gb-danger)]/15 text-[var(--gb-danger)]'
            }`}
          >
            {status?.inworldApiKeyConfigured
              ? 'INWORLD_API_KEY প্রস্তুত'
              : 'INWORLD_API_KEY সেট নেই'}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--gb-success)]/15 px-2 py-1 text-[11px] font-bold text-[var(--gb-success)]">
            <Wifi className="h-3.5 w-3.5" />
            অফলাইন সাপোর্টেড
          </span>
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-[var(--gb-text-muted)]">
        {status?.message ||
          'নিরাপত্তার কারণে অ্যাপের ভেতরে কোনো API কী দেওয়ার বক্স রাখা হয়নি। AI Studio-এর Settings → Secrets-এ INWORLD_API_KEY (Base64 credential) যোগ করুন।'}
      </p>

      <div className="space-y-3 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-4">
        <textarea
          rows={2}
          value={sampleText}
          onChange={(e) => setSampleText(e.target.value)}
          placeholder="বাংলা বা ইংরেজি টেস্ট টেক্সট..."
          className="w-full rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface)] px-3 py-2 text-xs text-[var(--gb-text)] focus:border-[var(--gb-accent)] focus:outline-none"
        />

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={modelId}
            onChange={(e) => setModelId(e.target.value)}
            className="min-h-[38px] rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface)] px-2.5 text-xs text-[var(--gb-text)]"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            value={voiceId}
            onChange={(e) => setVoiceId(e.target.value)}
            className="min-h-[38px] rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface)] px-2.5 text-xs text-[var(--gb-text)]"
          >
            {voices.map((v) => (
              <option key={v.voiceId} value={v.voiceId}>
                {v.displayName}
              </option>
            ))}
          </select>

          <select
            value={deliveryMode}
            onChange={(e) =>
              setDeliveryMode(e.target.value as 'STABLE' | 'BALANCED' | 'CREATIVE')
            }
            aria-label="Inworld Delivery Mode"
            className="min-h-[38px] rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface)] px-2.5 text-xs text-[var(--gb-text)]"
          >
            <option value="STABLE">STABLE (স্থির)</option>
            <option value="BALANCED">BALANCED (ডিফল্ট)</option>
            <option value="CREATIVE">CREATIVE (আবেগপ্রবণ)</option>
          </select>

          <select
            value={audioFormat}
            onChange={(e) => setAudioFormat(e.target.value as 'mp3' | 'wav')}
            aria-label="Inworld Audio Format"
            className="min-h-[38px] rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface)] px-2.5 text-xs text-[var(--gb-text)]"
          >
            <option value="mp3">MP3</option>
            <option value="wav">WAV</option>
          </select>

          <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface)] px-2.5 text-[11px] font-medium text-[var(--gb-text)]">
            <input
              type="checkbox"
              checked={includeWordTimestamps}
              onChange={(e) => setIncludeWordTimestamps(e.target.checked)}
              className="accent-[var(--gb-accent)]"
            />
            <span>WORD টাইমস্ট্যাম্প</span>
          </label>

          <button
            type="button"
            disabled={loadingVoices}
            onClick={() => void loadVoices()}
            className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-3 text-xs font-bold text-[var(--gb-text)] disabled:opacity-60"
            title="ভয়েস তালিকা রিফ্রেশ করুন"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingVoices ? 'animate-spin' : ''}`} />
            <span>{voicesSource === 'live' ? 'লাইভ ভয়েস' : 'রিফ্রেশ'}</span>
          </button>

          <button
            type="button"
            disabled={testing}
            onClick={() => void handleTest()}
            className="gb-btn-press inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--gb-accent)] px-3.5 text-xs font-bold text-[var(--gb-accent-fg)] disabled:opacity-60"
          >
            {testing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : playing ? (
              <Square className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span>{playing ? 'থামান' : 'Inworld ভয়েস টেস্ট'}</span>
          </button>
        </div>

        {message && (
          <p className="text-[11px] font-medium text-[var(--gb-success)]">
            {message}
          </p>
        )}
        {error && (
          <p className="text-[11px] font-medium text-[var(--gb-danger)]">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
