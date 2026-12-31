import { AlertCircle, CheckCircle2, Clock, FileText, Sparkles, X } from 'lucide-react';
import { useUiText } from '../data/i18n';
import { type GenerationEstimate } from '../services/creditSaver';

interface PreBuildConfirmSheetProps {
  estimate: GenerationEstimate | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PreBuildConfirmSheet({
  estimate,
  onConfirm,
  onCancel,
}: PreBuildConfirmSheetProps) {
  const { isEn, t, fmtNum } = useUiText();
  if (!estimate) return null;

  const hasNothingNew = estimate.pendingLines === 0 && !estimate.forceRegenerate;

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end justify-center bg-black/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prebuild-confirm-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface)] p-5 shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="prebuild-confirm-title"
              className="text-base font-bold text-[var(--gb-text)]"
            >
              {t('অডিও তৈরির অনুমান', 'Audio Generation Estimate')}
            </h2>
            <p className="mt-0.5 truncate text-xs text-[var(--gb-text-muted)]">
              {estimate.storyTitle} · {fmtNum(estimate.trackCount)}{isEn ? ' episodes' : 'টি পর্ব'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t('বাতিল করুন', 'Cancel')}
            className="inline-flex min-h-[36px] min-w-[36px] shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary Metrics */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--gb-text-muted)]">
              <FileText className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
              <span>{t('Cartesia ক্রেডিট', 'Cartesia Credits')}</span>
            </div>
            <p className="mt-1.5 text-lg font-extrabold text-[var(--gb-text)] tabular-nums">
              {fmtNum(estimate.pendingChars)} {t('অক্ষর', 'chars')}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--gb-text-muted)]">
              {isEn
                ? `${fmtNum(estimate.pendingLines)} new lines`
                : `নতুন ${fmtNum(estimate.pendingLines)}টি লাইন`}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] p-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--gb-text-muted)]">
              <Clock className="h-3.5 w-3.5 text-[var(--gb-accent)]" />
              <span>{t('Gemini অনুমান', 'Gemini Estimate')}</span>
            </div>
            <p className="mt-1.5 text-lg font-extrabold text-[var(--gb-text)] tabular-nums">
              ~{fmtNum(estimate.estimatedGeminiMinutes)} {t('মিনিট', 'min')}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--gb-text-muted)]">
              {t('স্বাভাবিক বাংলা গতিতে', 'At natural narration pace')}
            </p>
          </div>
        </div>

        {/* Cache & Engine Info */}
        <div className="mt-3 space-y-2 rounded-2xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3.5 py-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--gb-text-secondary)]">{t('ইঞ্জিন', 'Engine')}</span>
            <span className="font-bold text-[var(--gb-text)]">
              {estimate.engineLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--gb-text-secondary)]">{t('Gemini রিকোয়েস্ট', 'Gemini Requests')}</span>
            <span className="font-extrabold text-[var(--gb-accent)] tabular-nums">
              {fmtNum(estimate.geminiRequestCount)}{isEn ? '' : ' টি'}
              {estimate.cachedGeminiChunks > 0 && (
                <span className="ml-1 font-medium text-[var(--gb-text-muted)]">
                  {isEn
                    ? `(${fmtNum(estimate.cachedGeminiChunks)} cached skipped)`
                    : `(ক্যাশড ${fmtNum(estimate.cachedGeminiChunks)}টি বাদে)`}
                </span>
              )}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--gb-text-secondary)]">{t('Gemini মার্জ মোড', 'Gemini Merge Mode')}</span>
            <span className="font-semibold text-[var(--gb-text)] tabular-nums">
              {estimate.geminiMergeEnabled
                ? isEn
                  ? `On · max 2 speakers · ~${fmtNum(estimate.geminiChunkMaxChars)} chars`
                  : `চালু · সর্বোচ্চ ২ স্পিকার · ~${fmtNum(estimate.geminiChunkMaxChars)} অক্ষর`
                : t('বন্ধ (লাইন-ভিত্তিক মোড)', 'Off (line-by-line mode)')}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--gb-text-secondary)]">{t('মোট লাইন', 'Total lines')}</span>
            <span className="font-semibold text-[var(--gb-text)] tabular-nums">
              {fmtNum(estimate.totalLines)}{isEn ? '' : 'টি'}
            </span>
          </div>
          {estimate.cachedLines > 0 && (
            <div className="flex items-center justify-between gap-2 text-[var(--gb-success)]">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t('আগেই সেভ থাকা (ফ্রি)', 'Already cached (free)')}
              </span>
              <span className="font-bold tabular-nums">
                {fmtNum(estimate.cachedLines)}{isEn ? ' lines' : 'টি লাইন'}
              </span>
            </div>
          )}
        </div>

        {hasNothingNew ? (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--gb-success)]/30 bg-[var(--gb-success)]/10 px-3 py-2 text-xs text-[var(--gb-success)]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {t(
                'সব লাইন আগেই ক্যাশ করা আছে। নতুন কোনো ক্রেডিট খরচ হবে না।',
                'All lines are already cached. No new credits will be used.'
              )}
            </span>
          </div>
        ) : (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[var(--gb-border)] bg-[var(--gb-surface-alt)] px-3 py-2 text-[11px] leading-relaxed text-[var(--gb-text-secondary)]">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--gb-accent)]" />
            <span>
              {isEn ? (
                <>
                  Silence pauses are inserted by the app. No TTS call is made until you tap <strong>Generate</strong>.
                </>
              ) : (
                <>
                  বিরতির নীরবতা অ্যাপ নিজেই বসাবে। আপনি <strong>বানাও</strong> না চাপা পর্যন্ত কোনো TTS কল যাবে না।
                </>
              )}
            </span>
          </div>
        )}

        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="gb-btn-press min-h-[42px] flex-1 cursor-pointer rounded-xl border border-[var(--gb-border-strong)] bg-[var(--gb-surface-alt)] px-4 text-xs font-bold text-[var(--gb-text)]"
          >
            {t('বাতিল', 'Cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="gb-btn-press inline-flex min-h-[42px] flex-[1.4] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--gb-accent)] px-4 text-xs font-bold text-[var(--gb-accent-fg)]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {hasNothingNew
                ? t('ক্যাশ থেকে চালাও', 'Play from cache')
                : t('বানাও', 'Generate')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
