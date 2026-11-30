"use client";

import React, { useCallback, useRef, useState } from "react";
import { ChevronsUpDown } from "lucide-react";
import {
  ColorFormat,
  clamp,
  formatColor,
  hexToRgb,
  hsvToRgb,
  parseColor,
  rgbToHex,
  rgbToHsv,
  withAlpha,
} from "@/lib/color";

interface ColorPickerProps {
  /** `#RRGGBB` */
  value: string;
  onChange: (hex: string) => void;
  /** 0-100 */
  alpha: number;
  onAlphaChange: (alpha: number) => void;
  /** Used for the accessible names of the saturation area and the sliders. */
  label: string;
}

const HUE_STOPS =
  "linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)";

/**
 * Saturation/value area + hue slider + alpha slider + numeric readout.
 * Pointer-driven, but every control is also reachable and adjustable
 * from the keyboard (arrows, Home/End, PageUp/PageDown).
 */
export default function ColorPicker({
  value,
  onChange,
  alpha,
  onAlphaChange,
  label,
}: ColorPickerProps) {
  const [hsv, setHsv] = useState(() => rgbToHsv(hexToRgb(value)));
  const [syncedHex, setSyncedHex] = useState(() => value.toUpperCase());
  const [format, setFormat] = useState<ColorFormat>("hex");
  const [draft, setDraft] = useState<string | null>(null);
  const [alphaDraft, setAlphaDraft] = useState<string | null>(null);

  // Adjust HSV when the colour changes from outside this component. Skipped
  // when the incoming hex is what our own HSV already resolves to, so a grey
  // or black selection keeps its hue instead of snapping back to red.
  if (value.toUpperCase() !== syncedHex) {
    setSyncedHex(value.toUpperCase());
    if (rgbToHex(hsvToRgb(hsv)) !== value.toUpperCase()) {
      setHsv(rgbToHsv(hexToRgb(value)));
    }
  }

  const commit = useCallback(
    (next: { h?: number; s?: number; v?: number }) => {
      const merged = { ...hsv, ...next };
      setHsv(merged);
      onChange(rgbToHex(hsvToRgb(merged)));
    },
    [hsv, onChange]
  );

  const hueColor = rgbToHex(hsvToRgb({ h: hsv.h, s: 100, v: 100 }));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3">
      {/* Saturation / brightness area */}
      <SaturationArea
        hsv={hsv}
        hueColor={hueColor}
        label={label}
        onChange={(s, v) => commit({ s, v })}
      />

      {/* Hue */}
      <Track
        label={`${label} hue`}
        ratio={hsv.h / 360}
        valueNow={Math.round(hsv.h)}
        valueMax={360}
        valueText={`${Math.round(hsv.h)} degrees`}
        background={HUE_STOPS}
        handleColor={hueColor}
        onChange={(ratio) => commit({ h: ratio * 360 })}
        step={1}
        bigStep={15}
      />

      {/* Alpha */}
      <Track
        label={`${label} opacity`}
        ratio={alpha / 100}
        valueNow={Math.round(alpha)}
        valueMax={100}
        valueText={`${Math.round(alpha)} percent`}
        background={`linear-gradient(to right, ${withAlpha(value, 0)}, ${value})`}
        checkered
        handleColor={withAlpha(value, alpha)}
        onChange={(ratio) => onAlphaChange(Math.round(ratio * 100))}
        step={1}
        bigStep={10}
      />

      {/* Numeric readout */}
      <div className="flex items-stretch gap-2">
        <div className="relative shrink-0">
          <select
            aria-label={`${label} format`}
            value={format}
            onChange={(e) => {
              setDraft(null);
              setFormat(e.target.value as ColorFormat);
            }}
            className="h-8 w-[74px] appearance-none rounded-lg border border-slate-200 bg-white pl-2.5 pr-6 text-[12px] font-medium text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
          >
            <option value="hex">Hex</option>
            <option value="rgb">RGB</option>
            <option value="hsl">HSL</option>
          </select>
          <ChevronsUpDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        </div>

        <div className="relative flex-1 min-w-0">
          {format === "hex" && (
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[12px] text-slate-400">
              #
            </span>
          )}
          <input
            aria-label={`${label} value`}
            spellCheck={false}
            value={draft ?? formatColor(value, format)}
            onChange={(e) => {
              setDraft(e.target.value);
              const parsed = parseColor(e.target.value, format);
              if (parsed) {
                setHsv(rgbToHsv(hexToRgb(parsed)));
                onChange(parsed);
              }
            }}
            onBlur={() => setDraft(null)}
            className={`h-8 w-full rounded-lg border border-slate-200 bg-white ${
              format === "hex" ? "pl-6" : "pl-2.5"
            } pr-2.5 text-[12px] font-medium uppercase tracking-wide text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400`}
          />
        </div>

        <input
          aria-label={`${label} opacity percentage`}
          inputMode="numeric"
          value={alphaDraft ?? `${Math.round(alpha)}%`}
          onChange={(e) => {
            setAlphaDraft(e.target.value);
            const digits = e.target.value.replace(/[^\d]/g, "");
            if (digits) onAlphaChange(clamp(parseInt(digits, 10), 0, 100));
          }}
          onBlur={() => setAlphaDraft(null)}
          className="h-8 w-[62px] shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400"
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Saturation / brightness square                                      */
/* ------------------------------------------------------------------ */

function SaturationArea({
  hsv,
  hueColor,
  label,
  onChange,
}: {
  hsv: { h: number; s: number; v: number };
  hueColor: string;
  label: string;
  onChange: (s: number, v: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const fromPointer = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    onChange(
      clamp((e.clientX - rect.left) / rect.width, 0, 1) * 100,
      (1 - clamp((e.clientY - rect.top) / rect.height, 0, 1)) * 100
    );
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 2;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    onChange(clamp(hsv.s + move[0], 0, 100), clamp(hsv.v + move[1], 0, 100));
  };

  return (
    <div
      ref={ref}
      role="group"
      tabIndex={0}
      aria-label={`${label} saturation and brightness`}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        ref.current?.focus();
        fromPointer(e);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) fromPointer(e);
      }}
      onKeyDown={onKeyDown}
      className="relative h-[104px] w-full cursor-crosshair rounded-lg touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 focus-visible:ring-offset-2"
      style={{
        backgroundColor: hueColor,
        backgroundImage:
          "linear-gradient(to top, #000000, rgba(0,0,0,0)), linear-gradient(to right, #FFFFFF, rgba(255,255,255,0))",
      }}
    >
      <span
        aria-hidden
        className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(15,23,42,0.45)]"
        style={{
          left: `${hsv.s}%`,
          top: `${100 - hsv.v}%`,
          backgroundColor: rgbToHex(hsvToRgb(hsv)),
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Horizontal slider (hue + alpha share this)                          */
/* ------------------------------------------------------------------ */

function Track({
  label,
  ratio,
  valueNow,
  valueMax,
  valueText,
  background,
  checkered,
  handleColor,
  onChange,
  step,
  bigStep,
}: {
  label: string;
  ratio: number;
  valueNow: number;
  valueMax: number;
  valueText: string;
  background: string;
  checkered?: boolean;
  handleColor: string;
  onChange: (ratio: number) => void;
  step: number;
  bigStep: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const fromPointer = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    onChange(clamp((e.clientX - rect.left) / rect.width, 0, 1));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const deltas: Record<string, number> = {
      ArrowLeft: -step,
      ArrowRight: step,
      ArrowDown: -step,
      ArrowUp: step,
      PageDown: -bigStep,
      PageUp: bigStep,
    };
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      onChange(e.key === "Home" ? 0 : 1);
      return;
    }
    const delta = deltas[e.key];
    if (delta === undefined) return;
    e.preventDefault();
    onChange(clamp((valueNow + delta) / valueMax, 0, 1));
  };

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={valueMax}
      aria-valuenow={valueNow}
      aria-valuetext={valueText}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        ref.current?.focus();
        fromPointer(e);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) fromPointer(e);
      }}
      onKeyDown={onKeyDown}
      className={`relative h-3 w-full cursor-pointer rounded-full touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/25 focus-visible:ring-offset-2 ${
        checkered ? "alpha-checker" : ""
      }`}
    >
      <span
        aria-hidden
        className="absolute inset-0 rounded-full"
        style={{ backgroundImage: background }}
      />
      <span
        aria-hidden
        className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(15,23,42,0.45)]"
        style={{ left: `${ratio * 100}%`, backgroundColor: handleColor }}
      />
    </div>
  );
}
