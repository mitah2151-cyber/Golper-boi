import { useEffect, useState } from 'react';

interface BookSplashScreenProps {
  ready: boolean;
  onFinish: () => void;
}

/**
 * Pure CSS/SVG offline splash screen (<= 3s total):
 * 1) Open book closes showing "গল্পের বই" on the cover.
 * 2) Headphones descend from above and settle on top of the closed book.
 * 3) Smoothly fades out to reveal the main app.
 * Uses #11100F to seamlessly match the native Android splash background.
 */
export function BookSplashScreen({ ready, onFinish }: BookSplashScreenProps) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const minTimer = window.setTimeout(() => {
      setMinElapsed(true);
    }, 2250);

    // Hard cap at 2.95s so total splash time never exceeds 3 seconds
    const capTimer = window.setTimeout(() => {
      setMinElapsed(true);
      setFadingOut(true);
    }, 2600);

    return () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(capTimer);
    };
  }, []);

  useEffect(() => {
    if (minElapsed && ready && !fadingOut) {
      setFadingOut(true);
    }
  }, [fadingOut, minElapsed, ready]);

  useEffect(() => {
    if (!fadingOut) return;
    const finishTimer = window.setTimeout(() => {
      onFinish();
    }, 350);
    return () => window.clearTimeout(finishTimer);
  }, [fadingOut, onFinish]);

  return (
    <div
      role="status"
      aria-label="গল্পের বই লোড হচ্ছে"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#11100F] transition-opacity duration-350 ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="gb-splash-stage relative flex flex-col items-center justify-center">
        {/* Descending Headphones SVG */}
        <div className="gb-splash-headphones pointer-events-none z-20 -mb-7">
          <svg
            width="136"
            height="92"
            viewBox="0 0 136 92"
            fill="none"
            aria-hidden="true"
            className="drop-shadow-[0_12px_20px_rgba(0,0,0,0.65)]"
          >
            {/* Outer headband */}
            <path
              d="M24 68 C24 18, 112 18, 112 68"
              stroke="#F5A623"
              strokeWidth="9.5"
              strokeLinecap="round"
            />
            {/* Inner headband highlight */}
            <path
              d="M36 42 C49 27, 87 27, 100 42"
              stroke="#FFD88A"
              strokeWidth="2.5"
              strokeLinecap="round"
              opacity="0.7"
            />
            {/* Left earcup */}
            <rect x="12" y="54" width="22" height="32" rx="10" fill="#F4F1EA" />
            <rect x="10" y="58" width="9" height="24" rx="4.5" fill="#F5A623" />
            {/* Right earcup */}
            <rect x="102" y="54" width="22" height="32" rx="10" fill="#F4F1EA" />
            <rect x="117" y="58" width="9" height="24" rx="4.5" fill="#F5A623" />
          </svg>
        </div>

        {/* 3D Open-to-Closed Book */}
        <div className="gb-splash-book relative h-[116px] w-[204px]">
          {/* Base ground shadow */}
          <div className="gb-splash-shadow absolute -bottom-4 left-1/2 h-4 w-44 -translate-x-1/2 rounded-full bg-black/70 blur-md" />

          {/* Back cover + right pages (stationary base after closing) */}
          <div className="gb-splash-book-base absolute right-0 bottom-0 h-[108px] w-[104px] rounded-r-xl border border-[#7E2F1A] bg-[#D95D39] shadow-xl">
            {/* Inner cream page when open */}
            <div className="absolute inset-y-2 right-2 left-0 rounded-r-lg bg-[#F4F1EA] shadow-inner">
              <div className="mt-5 space-y-2.5 px-3">
                <div className="h-1.5 w-14 rounded-full bg-[#D8CFC0]" />
                <div className="h-1.5 w-16 rounded-full bg-[#D8CFC0]" />
                <div className="h-1.5 w-12 rounded-full bg-[#D8CFC0]" />
                <div className="h-1.5 w-15 rounded-full bg-[#D8CFC0]" />
              </div>
            </div>
            {/* Page edge thickness visible when closed */}
            <div className="absolute inset-x-0 bottom-0 h-2.5 rounded-br-lg bg-[#E9E1D2]" />
          </div>

          {/* Closing front cover / left page flap */}
          <div className="gb-splash-book-flap absolute right-0 bottom-0 h-[108px] w-[104px] origin-left">
            {/* Inner face (left open page, faces user when open) */}
            <div className="gb-splash-face gb-splash-face-inner absolute inset-0 rounded-r-xl border border-[#7E2F1A] bg-[#D95D39]">
              <div className="absolute inset-y-2 right-2 left-0 rounded-r-lg bg-[#EFE9DC] shadow-inner">
                <div className="mt-5 space-y-2.5 px-3">
                  <div className="h-1.5 w-14 rounded-full bg-[#D4C9B8]" />
                  <div className="h-1.5 w-16 rounded-full bg-[#D4C9B8]" />
                  <div className="h-1.5 w-11 rounded-full bg-[#D4C9B8]" />
                  <div className="h-1.5 w-14 rounded-full bg-[#D4C9B8]" />
                </div>
              </div>
            </div>

            {/* Outer front cover (visible once closed, displays "গল্পের বই") */}
            <div className="gb-splash-face gb-splash-face-cover absolute inset-0 flex flex-col items-center justify-center rounded-r-xl border border-[#8D341C] bg-gradient-to-br from-[#E26A46] via-[#D95D39] to-[#A94022] px-2.5 text-center shadow-2xl">
              {/* Spine highlight */}
              <div className="absolute inset-y-0 left-0 w-2.5 bg-[#8E3219]/80" />
              <div className="relative flex flex-col items-center pl-1.5">
                <span className="mb-1.5 block h-0.5 w-9 rounded-full bg-[#F5A623]" />
                <span className="font-serif text-[17px] leading-tight font-bold tracking-wide text-[#F4F1EA] drop-shadow-xs">
                  গল্পের বই
                </span>
                <span className="mt-1.5 block h-0.5 w-7 rounded-full bg-[#F4F1EA]/70" />
              </div>
            </div>
          </div>

          {/* Center Spine Accent */}
          <div className="gb-splash-spine absolute bottom-0 left-[100px] z-10 h-[108px] w-[6px] rounded-full bg-[#7A2A15]" />
        </div>

        {/* Subtle Brand Caption under book */}
        <p className="gb-splash-caption mt-8 font-serif text-sm font-semibold tracking-wider text-[#F4F1EA]/80">
          গল্পের বই
        </p>
      </div>
    </div>
  );
}
