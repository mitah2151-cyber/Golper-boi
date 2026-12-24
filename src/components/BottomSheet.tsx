import { X } from 'lucide-react';
import { type ReactNode, useEffect } from 'react';

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  maxHeightClass?: string;
}

export function BottomSheet({
  open,
  title,
  onClose,
  children,
  maxHeightClass = 'max-h-[82vh]',
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
    >
      <div
        onClick={onClose}
        className="gb-sheet-backdrop absolute inset-0 bg-black/55 backdrop-blur-[2px]"
      />

      <div
        className={`gb-sheet-panel relative flex w-full ${maxHeightClass} flex-col overflow-hidden rounded-t-3xl border border-[var(--gb-border)] bg-[var(--gb-surface)] text-[var(--gb-text)] shadow-2xl sm:max-w-md sm:rounded-3xl`}
      >
        {/* Mobile grab handle */}
        <div
          aria-hidden="true"
          className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-[var(--gb-border-strong)] sm:hidden"
        />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--gb-border)] px-5 py-3.5">
          <h2 className="gb-text-body truncate font-serif font-bold text-[var(--gb-text)]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--gb-text-muted)] hover:bg-[var(--gb-surface-alt)] hover:text-[var(--gb-text)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>
  );
}
