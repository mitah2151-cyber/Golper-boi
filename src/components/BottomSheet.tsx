import { X } from 'lucide-react';
import { type ReactNode, useEffect } from 'react';
import { createPortal } from 'react-dom';

interface BottomSheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  maxHeightClass?: string;
}

let openSheetLockCount = 0;
let savedBodyOverflow = '';
let savedHtmlOverflow = '';
let savedBodyOverscroll = '';

export function BottomSheet({
  open,
  title,
  onClose,
  children,
  maxHeightClass = 'max-h-[85dvh]',
}: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;

    if (openSheetLockCount === 0) {
      savedBodyOverflow = document.body.style.overflow;
      savedHtmlOverflow = document.documentElement.style.overflow;
      savedBodyOverscroll = document.body.style.overscrollBehavior;
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
      document.body.style.overscrollBehavior = 'none';
    }
    openSheetLockCount += 1;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      openSheetLockCount = Math.max(0, openSheetLockCount - 1);
      if (openSheetLockCount === 0) {
        document.documentElement.style.overflow = savedHtmlOverflow;
        document.body.style.overflow = savedBodyOverflow;
        document.body.style.overscrollBehavior = savedBodyOverscroll;
      }
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4"
    >
      <div
        onClick={onClose}
        className="gb-sheet-backdrop fixed inset-0 touch-none bg-black/55 backdrop-blur-[2px]"
      />

      <div
        className={`gb-sheet-panel relative z-10 flex w-full ${maxHeightClass} flex-col overflow-hidden rounded-t-3xl border border-[var(--gb-border)] bg-[var(--gb-surface)] text-[var(--gb-text)] shadow-2xl sm:max-w-md sm:rounded-3xl`}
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

        {/* Single scrollable body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-[calc(2rem+env(safe-area-inset-bottom))]">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
