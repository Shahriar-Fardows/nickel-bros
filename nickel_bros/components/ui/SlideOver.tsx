"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";

interface SlideOverProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Optional line under the title, e.g. "There are 14 admin users". */
  subtitle?: string;
  /** Sticky action row pinned to the bottom of the panel. */
  footer?: React.ReactNode;
  children: React.ReactNode;
  /** Panel width on >= sm. Defaults to the 620px form width. */
  widthClass?: string;
}

const ENTER_MS = 320;
const EXIT_MS = 240;

/**
 * Right-hand slide-over used for create/edit forms.
 *
 * Motion is plain CSS transition (design system §55/§56 — dashboards use CSS,
 * not an animation library). The panel stays mounted through the exit
 * transition so closing animates too, and both directions collapse to ~0ms
 * under `prefers-reduced-motion`.
 */
export default function SlideOver({
  open,
  onClose,
  title,
  subtitle,
  footer,
  children,
  widthClass = "sm:w-[600px]",
}: SlideOverProps) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  // React to the `open` prop during render: opening mounts the panel
  // off-screen, closing starts the exit transition. The actual enter frame
  // and the delayed unmount are scheduled below.
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setMounted(true);
    else setShown(false);
  }

  useEffect(() => {
    if (open) {
      restoreFocusRef.current ??= document.activeElement as HTMLElement | null;

      const reveal = () => {
        // Force the closed position through a style recalc first, otherwise
        // the insert and the change collapse into one recalc and nothing
        // animates.
        void panelRef.current?.offsetWidth;
        setShown(true);
      };

      // rAF gives the cleanest first frame, but it is paused while the tab is
      // in the background — the timeout makes sure the panel still opens.
      const frame = requestAnimationFrame(reveal);
      const fallback = setTimeout(reveal, 50);
      return () => {
        cancelAnimationFrame(frame);
        clearTimeout(fallback);
      };
    }

    if (!mounted) return;
    const timer = setTimeout(() => setMounted(false), EXIT_MS);
    return () => clearTimeout(timer);
  }, [open, mounted]);

  // Focus the panel on open, hand focus back to the trigger on close.
  useEffect(() => {
    if (shown) panelRef.current?.focus();
  }, [shown]);

  useEffect(() => {
    if (mounted) return;
    restoreFocusRef.current?.focus?.();
    restoreFocusRef.current = null;
  }, [mounted]);

  // Lock background scroll while the panel is on screen.
  useEffect(() => {
    if (!mounted) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mounted]);

  // Escape closes; Tab stays inside the panel.
  useEffect(() => {
    if (!mounted) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;

      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && (active === first || active === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mounted, onClose]);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close panel"
        onClick={onClose}
        className={`motion-surface absolute inset-0 cursor-default bg-slate-900/40 backdrop-blur-xs transition-opacity ease-out ${
          shown ? "opacity-100" : "opacity-0"
        }`}
        style={{ transitionDuration: `${shown ? ENTER_MS : EXIT_MS}ms` }}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`motion-surface relative flex h-full w-full ${widthClass} flex-col bg-[#f6f8fa] shadow-[-16px_0_48px_-24px_rgba(15,23,42,0.45)] outline-none transition-transform will-change-transform ${
          shown ? "translate-x-0" : "translate-x-full"
        }`}
        style={{
          transitionDuration: `${shown ? ENTER_MS : EXIT_MS}ms`,
          transitionTimingFunction: shown
            ? "cubic-bezier(0.32, 0.72, 0, 1)"
            : "cubic-bezier(0.4, 0, 1, 1)",
        }}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 px-6 pt-6 pb-4 sm:px-7">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-xl font-extrabold tracking-tight text-slate-900"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-sm font-normal text-slate-500">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200/80 text-slate-600 transition-colors duration-150 hover:bg-slate-300 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="custom-scrollbar flex-1 overflow-y-auto overscroll-contain px-6 pb-6 sm:px-7">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="shrink-0 border-t border-slate-200/70 bg-[#f6f8fa] px-6 py-4 sm:px-7">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
