import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  HardDrive,
  Loader2,
  Play,
  Plus,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { SfxReference } from '../data/madamTypes';
import { formatBytesBn } from '../services/audioStorage';
import {
  buildPreviewStreamUrl,
  formatSfxDuration,
  OpenverseError,
  type OpenverseSfxResult,
  QUICK_SFX_SEARCH_TERMS,
  searchOpenverseSfx,
  toSfxReference,
} from '../services/openverseSfxService';
import {
  type CachedSfxEntry,
  clearAllCachedSfx,
  deleteCachedSfx,
  downloadSfxExplicitly,
  getAllSlotBindings,
  getCachedSfxPlayableUrl,
  hydrateSfxCacheMetadataAsync,
  listCachedSfx,
  setSlotBinding,
  subscribeSfxCache,
} from '../services/sfxCacheService';
import { SFX_SLOT_OPTIONS } from '../utils/ambienceEngine';

interface OpenverseSfxPickerProps {
  mode: 'global' | 'track';
  attachedRefs?: SfxReference[];
  cueOptions?: Array<{ id: string; label: string }>;
  onAttachRef?: (ref: SfxReference) => void;
  onRemoveRef?: (sfxId: string, slot?: string, cueId?: string) => void;
  onNotice?: (text: string) => void;
}

export function OpenverseSfxPicker({
  mode,
  attachedRefs = [],
  cueOptions = [],
  onAttachRef,
  onRemoveRef,
  onNotice,
}: OpenverseSfxPickerProps) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<OpenverseSfxResult[]>([]);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<'rate_limited' | 'network' | 'http' | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string>('rain');
  const [selectedCueId, setSelectedCueId] = useState<string>('');
  const [cachingId, setCachingId] = useState<string | null>(null);
  const [cachedEntries, setCachedEntries] = useState<CachedSfxEntry[]>(() =>
    listCachedSfx()
  );
  const [slotBindings, setSlotBindings] = useState<Record<string, SfxReference>>(() =>
    getAllSlotBindings()
  );
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingPreviewId, setLoadingPreviewId] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    setPlayingId(null);
    setLoadingPreviewId(null);
  };

  useEffect(() => {
    let active = true;
    void hydrateSfxCacheMetadataAsync().then((entries) => {
      if (active) setCachedEntries(entries);
    });
    const unsub = subscribeSfxCache((entries) => {
      setCachedEntries(entries);
    });
    return () => {
      active = false;
      unsub();
      stopPreview();
    };
  }, []);

  const cachedMap = new Map(cachedEntries.map((e) => [e.id, e]));
  const totalCachedBytes = cachedEntries.reduce((sum, e) => sum + (e.bytes || 0), 0);

  const runSearch = async (termOverride?: string) => {
    const clean = (termOverride ?? query).trim();
    if (!clean) {
      setErrorText('খোঁজার জন্য একটি শব্দ লিখুন (যেমন: rain, thunder, door knock)।');
      setErrorKind('http');
      return;
    }
    if (termOverride) {
      setQuery(termOverride);
    }
    setSearching(true);
    setHasSearched(true);
    setErrorText(null);
    setErrorKind(null);
    try {
      const resp = await searchOpenverseSfx(clean, 1, 12);
      setResults(resp.results);
      if (resp.results.length === 0) {
        setErrorText(`"${clean}" দিয়ে কোনো সাউন্ড ইফেক্ট পাওয়া যায়নি।`);
        setErrorKind('http');
      }
    } catch (err) {
      if (err instanceof OpenverseError) {
        setErrorText(err.message);
        setErrorKind(
          err.code === 'rate_limited'
            ? 'rate_limited'
            : err.code === 'network'
              ? 'network'
              : 'http'
        );
      } else {
        setErrorText(
          'Openverse থেকে সার্চ করা যায়নি। ক্যাশ করা অফলাইন SFX ব্যবহার করা হচ্ছে।'
        );
        setErrorKind('network');
      }
    } finally {
      setSearching(false);
    }
  };

  const handleTogglePreview = async (item: {
    id: string;
    url: string;
    title?: string;
    license: string;
    credit: string;
    durationMs?: number;
    source?: string;
  }) => {
    if (playingId === item.id || loadingPreviewId === item.id) {
      stopPreview();
      return;
    }
    stopPreview();
    setErrorText(null);
    setErrorKind(null);
    setLoadingPreviewId(item.id);

    try {
      // Prefer offline Directory.Data / IndexedDB cache if available
      let playUrl = await getCachedSfxPlayableUrl(item.id);
      if (!playUrl) {
        // Fallback to direct stream preview URL (proxy on web, HTTPS on native)
        playUrl = buildPreviewStreamUrl(item.url);
      }
      if (!playUrl) {
        throw new OpenverseError('প্রিভিউ লিংক বৈধ নয়।', 'invalid');
      }

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const el = audioRef.current;
      el.src = playUrl;
      el.volume = 0.85;
      el.onended = () => {
        setPlayingId(null);
        setLoadingPreviewId(null);
      };
      el.onerror = () => {
        // If direct stream preview failed (e.g. Android WebView CORS block), try caching via CapacitorHttp
        void downloadSfxExplicitly({
          id: item.id,
          url: item.url,
          license: item.license,
          credit: item.credit,
          title: item.title,
          durationMs: item.durationMs,
          source: item.source,
        })
          .then((cachedUrl) => {
            el.onerror = () => {
              stopPreview();
              setErrorText('অডিও প্রিভিউ চালানো যায়নি।');
              setErrorKind('network');
            };
            el.src = cachedUrl;
            return el.play().then(() => {
              setLoadingPreviewId(null);
              setPlayingId(item.id);
            });
          })
          .catch((dlErr) => {
            stopPreview();
            if (dlErr instanceof OpenverseError) {
              setErrorText(dlErr.message);
              setErrorKind(dlErr.code === 'rate_limited' ? 'rate_limited' : 'network');
            } else {
              setErrorText('প্রিভিউ ডাউনলোড করা যায়নি। ক্যাশ করা SFX ব্যবহার করুন।');
              setErrorKind('network');
            }
          });
      };

      await el.play();
      setLoadingPreviewId(null);
      setPlayingId(item.id);
    } catch (err) {
      stopPreview();
      if (err instanceof OpenverseError) {
        setErrorText(err.message);
        setErrorKind(err.code === 'rate_limited' ? 'rate_limited' : 'network');
      } else {
        setErrorText('প্রিভিউ চালানো যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।');
        setErrorKind('network');
      }
    }
  };

  const handleUseSfx = async (item: OpenverseSfxResult) => {
    setCachingId(item.id);
    setErrorText(null);
    setErrorKind(null);

    const ref = toSfxReference(item, {
      slot: mode === 'global' || !selectedCueId ? selectedSlot : undefined,
      cueId: mode === 'track' && selectedCueId ? selectedCueId : undefined,
    });

    try {
      // Cache in Directory.Data (Android) or IndexedDB (web) on first select
      await downloadSfxExplicitly(ref);
      if (mode === 'global') {
        setSlotBinding(selectedSlot, ref);
        setSlotBindings(getAllSlotBindings());
        const slotLabel =
          SFX_SLOT_OPTIONS.find((s) => s.slot === selectedSlot)?.labelBn ?? selectedSlot;
        onNotice?.(`"${item.title}" ক্যাশ হয়েছে এবং "${slotLabel}"-এ সেট হয়েছে।`);
      } else {
        onAttachRef?.(ref);
        onNotice?.(`"${item.title}" পর্বে যুক্ত হয়েছে (শুধু ID, URL, লাইসেন্স ও ক্রেডিট সংরক্ষিত)।`);
      }
    } catch (err) {
      if (err instanceof OpenverseError) {
        setErrorText(err.message);
        setErrorKind(err.code === 'rate_limited' ? 'rate_limited' : 'network');
      } else {
        setErrorText('SFX ডাউনলোড ও ক্যাশ করা যায়নি।');
        setErrorKind('network');
      }
      // Still allow storing metadata reference in script so it downloads later when online
      if (mode === 'track') {
        onAttachRef?.(ref);
      }
    } finally {
      setCachingId(null);
    }
  };

  const handleUseCachedEntry = (entry: CachedSfxEntry) => {
    const ref: SfxReference = {
      id: entry.id,
      url: entry.url,
      license: entry.license,
      credit: entry.credit,
      title: entry.title,
      durationMs: entry.durationMs,
      source: entry.source,
      slot: mode === 'global' || !selectedCueId ? selectedSlot : undefined,
      cueId: mode === 'track' && selectedCueId ? selectedCueId : undefined,
    };
    if (mode === 'global') {
      setSlotBinding(selectedSlot, ref);
      setSlotBindings(getAllSlotBindings());
      const slotLabel =
        SFX_SLOT_OPTIONS.find((s) => s.slot === selectedSlot)?.labelBn ?? selectedSlot;
      onNotice?.(`ক্যাশ করা "${entry.title}" এখন "${slotLabel}"-এ সেট হয়েছে।`);
    } else {
      onAttachRef?.(ref);
      onNotice?.(`ক্যাশ করা "${entry.title}" পর্বে যুক্ত হয়েছে।`);
    }
  };

  const handleUnbindSlot = (slot: string) => {
    setSlotBinding(slot, null);
    setSlotBindings(getAllSlotBindings());
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-3">
        <p className="gb-text-meta font-semibold text-[var(--gb-text)]">
          Openverse সাউন্ড ইফেক্ট (APK সাইজ বাড়ে না)
        </p>
        <p className="gb-text-meta mt-0.5 text-[var(--gb-text-muted)]">
          গল্পে শুধু SFX-এর ID, URL, লাইসেন্স ও ক্রেডিট সেভ হয়। প্রথমবার দরকার হলে ফোনে ক্যাশ হয়ে অফলাইনে চলে।
        </p>
      </div>

      {/* Target slot / cue selection */}
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <label className="gb-text-meta block font-semibold text-[var(--gb-text-muted)]">
            {mode === 'global' ? 'কোন সাউন্ড স্লটে সেট করবেন?' : 'কোন পরিবেশ/স্লটে ব্যবহার?'}
          </label>
          <select
            value={selectedSlot}
            onChange={(e) => {
              setSelectedSlot(e.target.value);
              setSelectedCueId('');
            }}
            disabled={mode === 'track' && Boolean(selectedCueId)}
            className="mt-1 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-3 py-2 text-xs text-[var(--gb-text)] disabled:opacity-50"
          >
            {SFX_SLOT_OPTIONS.map((opt) => (
              <option key={opt.slot} value={opt.slot}>
                {opt.labelBn}
              </option>
            ))}
          </select>
        </div>

        {mode === 'track' && cueOptions.length > 0 && (
          <div>
            <label className="gb-text-meta block font-semibold text-[var(--gb-text-muted)]">
              অথবা নির্দিষ্ট লাইনে যুক্ত করুন (ঐচ্ছিক)
            </label>
            <select
              value={selectedCueId}
              onChange={(e) => setSelectedCueId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] px-3 py-2 text-xs text-[var(--gb-text)]"
            >
              <option value="">স্লট অনুযায়ী স্বয়ংক্রিয়</option>
              {cueOptions.slice(0, 60).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Search bar */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--gb-text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void runSearch();
              }
            }}
            placeholder="Openverse-এ SFX খুঁজুন (যেমন: rain, thunder, door)"
            className="w-full rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] py-2.5 pr-3 pl-9 text-xs text-[var(--gb-text)] placeholder:text-[var(--gb-text-muted)]"
          />
        </div>
        <button
          type="button"
          disabled={searching}
          onClick={() => void runSearch()}
          className="gb-btn-press inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-4 text-xs font-bold text-[var(--gb-accent-fg)] disabled:opacity-50"
        >
          {searching ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Search className="h-3.5 w-3.5" />
          )}
          <span>খুঁজুন</span>
        </button>
      </div>

      {/* Quick search terms */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_SFX_SEARCH_TERMS.map((item) => (
          <button
            key={item.query}
            type="button"
            disabled={searching}
            onClick={() => void runSearch(item.query)}
            className="cursor-pointer rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-2.5 py-1 text-[11px] font-semibold text-[var(--gb-text-secondary)] hover:border-[var(--gb-accent)] hover:text-[var(--gb-accent)] disabled:opacity-50"
          >
            {item.labelBn}
          </button>
        ))}
      </div>

      {/* Error Banner (429 / Network / HTTP) */}
      {errorText && (
        <div
          role="alert"
          className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${
            errorKind === 'rate_limited'
              ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
              : 'border-[var(--gb-danger)]/40 bg-[var(--gb-danger-soft)] text-[var(--gb-danger)]'
          }`}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorText}</span>
        </div>
      )}

      {/* Search Results */}
      {hasSearched && results.length > 0 && (
        <div className="space-y-2">
          <p className="gb-text-meta font-semibold text-[var(--gb-text-muted)]">
            সার্চ ফলাফল ({results.length}টি)
          </p>
          <div className="max-h-72 divide-y divide-[var(--gb-border)] overflow-y-auto rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)]">
            {results.map((item) => {
              const isPlaying = playingId === item.id;
              const isLoadingPrev = loadingPreviewId === item.id;
              const isCaching = cachingId === item.id;
              const isCached = cachedMap.has(item.id);

              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => void handleTogglePreview(item)}
                    className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 text-left"
                  >
                    <span
                      className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                        isPlaying
                          ? 'border-[var(--gb-danger)] bg-[var(--gb-danger-soft)] text-[var(--gb-danger)]'
                          : 'border-[var(--gb-accent)]/50 bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]'
                      }`}
                    >
                      {isLoadingPrev ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isPlaying ? (
                        <Square className="h-3 w-3 fill-current" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-[var(--gb-text)]">
                        {item.title}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--gb-text-muted)]">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3 w-3" />
                          {formatSfxDuration(item.durationMs)}
                        </span>
                        <span className="font-semibold text-[var(--gb-text-secondary)]">
                          লাইসেন্স: {item.license}
                        </span>
                        {isCached && (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--gb-success)]">
                            <CheckCircle2 className="h-3 w-3" />
                            ক্যাশড
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-[10px] text-[var(--gb-text-muted)]">
                        ক্রেডিট: {item.credit}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={isCaching}
                    onClick={() => void handleUseSfx(item)}
                    className="gb-btn-press inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[var(--gb-accent)] px-2.5 py-1 text-[11px] font-bold text-[var(--gb-accent-fg)] disabled:opacity-50"
                  >
                    {isCaching ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : isCached ? (
                      <Plus className="h-3 w-3" />
                    ) : (
                      <Download className="h-3 w-3" />
                    )}
                    <span>{mode === 'global' ? 'সেট করুন' : 'যুক্ত করুন'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Attached track SFX references (metadata only) */}
      {mode === 'track' && attachedRefs.length > 0 && (
        <div className="space-y-2 border-t border-[var(--gb-border)] pt-3">
          <p className="gb-text-meta font-semibold text-[var(--gb-text)]">
            এই পর্বে যুক্ত SFX ({attachedRefs.length}টি · শুধু রেফারেন্স ও ক্রেডিট)
          </p>
          <div className="divide-y divide-[var(--gb-border)] rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]">
            {attachedRefs.map((ref) => {
              const slotLabel = ref.slot
                ? SFX_SLOT_OPTIONS.find((s) => s.slot === ref.slot)?.labelBn ?? ref.slot
                : 'নির্দিষ্ট লাইন';
              const isPlaying = playingId === ref.id;
              return (
                <div
                  key={`${ref.id}-${ref.slot ?? ''}-${ref.cueId ?? ''}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-[var(--gb-text)]">
                      {ref.title || ref.id}{' '}
                      <span className="font-normal text-[var(--gb-accent)]">
                        · {slotLabel}
                      </span>
                    </p>
                    <p className="truncate text-[11px] text-[var(--gb-text-muted)]">
                      {ref.license} · {ref.credit}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleTogglePreview(ref)}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface)] text-[var(--gb-accent)]"
                      aria-label="প্রিভিউ"
                    >
                      {isPlaying ? (
                        <Square className="h-3 w-3 fill-current" />
                      ) : (
                        <Play className="h-3 w-3 fill-current" />
                      )}
                    </button>
                    {onRemoveRef && (
                      <button
                        type="button"
                        onClick={() => onRemoveRef(ref.id, ref.slot, ref.cueId)}
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--gb-border)] bg-[var(--gb-surface)] text-[var(--gb-danger)]"
                        aria-label="সরান"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bound global slots (Settings mode) */}
      {mode === 'global' && Object.keys(slotBindings).length > 0 && (
        <div className="space-y-2 border-t border-[var(--gb-border)] pt-3">
          <p className="gb-text-meta font-semibold text-[var(--gb-text)]">
            সেট করা SFX ({Object.keys(slotBindings).length}টি)
          </p>
          <div className="divide-y divide-[var(--gb-border)] rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)]">
            {Object.entries(slotBindings).map(([slot, ref]) => {
              const slotLabel =
                SFX_SLOT_OPTIONS.find((s) => s.slot === slot)?.labelBn ?? slot;
              return (
                <div
                  key={slot}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-[var(--gb-text)]">
                      {slotLabel}: {ref.title || ref.id}
                    </p>
                    <p className="truncate text-[10px] text-[var(--gb-text-muted)]">
                      {ref.license} · {ref.credit}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUnbindSlot(slot)}
                    className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--gb-danger)] hover:bg-[var(--gb-danger-soft)]"
                    aria-label="মুছুন"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Cached offline SFX (Directory.Data on Android / IndexedDB on Web) */}
      <div className="space-y-2 border-t border-[var(--gb-border)] pt-3">
        <div className="flex items-center justify-between gap-2">
          <p className="gb-text-meta inline-flex items-center gap-1.5 font-semibold text-[var(--gb-text-secondary)]">
            <HardDrive className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
            <span>
              ক্যাশ করা অফলাইন SFX: {cachedEntries.length}টি ({formatBytesBn(totalCachedBytes)})
            </span>
          </p>
          {cachedEntries.length > 0 && (
            <button
              type="button"
              onClick={() => {
                stopPreview();
                void clearAllCachedSfx();
              }}
              className="cursor-pointer text-[11px] font-semibold text-[var(--gb-danger)] hover:underline"
            >
              ক্যাশ মুছুন
            </button>
          )}
        </div>

        {cachedEntries.length > 0 ? (
          <div className="max-h-48 divide-y divide-[var(--gb-border)] overflow-y-auto rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface)]">
            {cachedEntries.map((entry) => {
              const isPlaying = playingId === entry.id;
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => void handleTogglePreview(entry)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                  >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--gb-accent-soft)] text-[var(--gb-accent)]">
                      {isPlaying ? (
                        <Square className="h-2.5 w-2.5 fill-current" />
                      ) : (
                        <Play className="h-2.5 w-2.5 fill-current" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-[var(--gb-text)]">
                        {entry.title}
                      </span>
                      <span className="block truncate text-[10px] text-[var(--gb-text-muted)]">
                        {formatSfxDuration(entry.durationMs)} · {entry.license} · {formatBytesBn(entry.bytes)}
                      </span>
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleUseCachedEntry(entry)}
                      className="cursor-pointer rounded-lg border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-2 py-1 text-[10px] font-bold text-[var(--gb-accent)]"
                    >
                      ব্যবহার
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (playingId === entry.id) stopPreview();
                        void deleteCachedSfx(entry.id);
                      }}
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-[var(--gb-text-muted)] hover:text-[var(--gb-danger)]"
                      aria-label="ক্যাশ থেকে মুছুন"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-[11px] text-[var(--gb-text-muted)]">
            এখনো কোনো Openverse SFX ডাউনলোড করা হয়নি। উপরে সার্চ করে প্রিভিউ ও সেট করুন।
          </p>
        )}
      </div>
    </div>
  );
}
