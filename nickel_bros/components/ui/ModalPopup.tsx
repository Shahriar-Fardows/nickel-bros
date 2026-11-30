"use client";

import React from "react";
import Image from "next/image";

/**
 * Status icons come from the brand assets in `public/`, not from the icon
 * library — Lucide stays the outline family for navigation, buttons and row
 * actions, while alert and success states use the client's own artwork.
 * Both files share a 55x55 viewBox, so one size scale keeps them aligned.
 */
const STATUS_ICON_SIZES = {
  /** Inline, next to a line of text. */
  sm: "h-5 w-5",
  /** Beside a heading or inside a compact banner. */
  md: "h-8 w-8",
  /** The standard modal header mark. */
  lg: "h-11 w-11",
} as const;

type StatusIconSize = keyof typeof STATUS_ICON_SIZES;

/** Warning triangle — sits bare on the card, no tile behind it. */
export function AlertIcon({
  size = "lg",
  className = "",
}: {
  size?: StatusIconSize;
  className?: string;
}) {
  return (
    <Image
      src="/warning_svg.svg"
      alt=""
      width={55}
      height={55}
      className={`${STATUS_ICON_SIZES[size]} shrink-0 ${className}`}
    />
  );
}

/** Verified check — the designs seat it on a soft tinted tile. */
export function SuccessIcon({
  size = "lg",
  className = "",
}: {
  size?: StatusIconSize;
  className?: string;
}) {
  return (
    <Image
      src="/suscess_svg.svg"
      alt=""
      width={55}
      height={55}
      className={`${STATUS_ICON_SIZES[size]} shrink-0 ${className}`}
    />
  );
}

function SuccessMark() {
  return (
    <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#e8f7fd]">
      <SuccessIcon />
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Shared shell                                                        */
/* ------------------------------------------------------------------ */

function ModalShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      {/* 420px is the small-modal width in the product design system. */}
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-[420px] rounded-2xl border border-slate-100 bg-white px-7 py-8 text-center shadow-2xl animate-in fade-in zoom-in-95 duration-200"
      >
        {children}
      </div>
    </div>
  );
}

function ModalCopy({
  title,
  message,
}: {
  title: string;
  message: React.ReactNode;
}) {
  return (
    <div className="mt-6 space-y-2">
      <h3 className="text-xl font-extrabold tracking-tight text-slate-900">
        {title}
      </h3>
      <p className="mx-auto max-w-[320px] text-sm font-normal leading-relaxed text-slate-500">
        {message}
      </p>
    </div>
  );
}

const PRIMARY_BUTTON =
  "h-[52px] rounded-xl bg-[#fca311] px-6 py-3.5 text-sm font-bold text-slate-900 shadow-xs transition-colors hover:bg-[#e8950c] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 cursor-pointer";

const SECONDARY_BUTTON =
  "h-[52px] rounded-xl border border-[#dbe3ee] bg-[#eef2f8] px-6 py-3.5 text-sm font-semibold text-[#3b4758] transition-colors hover:bg-[#e2e8f0] focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 cursor-pointer";

/* ------------------------------------------------------------------ */
/* Confirmation                                                        */
/* ------------------------------------------------------------------ */

interface ConfirmationModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
}

export function ConfirmationModal({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
}: ConfirmationModalProps) {
  if (!open) return null;

  return (
    <ModalShell>
      <div className="flex items-center justify-center">
        <AlertIcon />
      </div>

      <ModalCopy title={title} message={message} />

      <div className="mt-7 grid grid-cols-2 gap-3">
        <button type="button" onClick={onClose} className={SECONDARY_BUTTON}>
          {cancelText}
        </button>
        <button type="button" onClick={onConfirm} className={PRIMARY_BUTTON}>
          {confirmText}
        </button>
      </div>
    </ModalShell>
  );
}

/* ------------------------------------------------------------------ */
/* Success                                                             */
/* ------------------------------------------------------------------ */

interface SuccessModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  message: React.ReactNode;
  buttonText?: string;
}

export function SuccessModal({
  open,
  onClose,
  title,
  message,
  buttonText = "Okay",
}: SuccessModalProps) {
  if (!open) return null;

  return (
    <ModalShell>
      <div className="flex items-center justify-center">
        <SuccessMark />
      </div>

      <ModalCopy title={title} message={message} />

      <div className="mt-7">
        <button
          type="button"
          onClick={onClose}
          className={`w-full ${PRIMARY_BUTTON}`}
        >
          {buttonText}
        </button>
      </div>
    </ModalShell>
  );
}

/**
 * The designs bold the record's name inside the sentence. Use this so every
 * modal emphasises it the same way.
 */
export function ModalSubject({ children }: { children: React.ReactNode }) {
  return <strong className="font-bold text-slate-700">{children}</strong>;
}
