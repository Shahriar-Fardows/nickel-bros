/**
 * Colour helpers shared by the banner-tag colour picker and the tag table.
 * Everything is plain sRGB maths — no dependency needed.
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface Hsv {
  h: number; // 0-360
  s: number; // 0-100
  v: number; // 0-100
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Accepts `fff`, `#fff`, `ffffff`, `#FFFFFF`. Returns `#RRGGBB` or null. */
export function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    const [r, g, b] = raw.split("");
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw.toUpperCase()}`;
  return null;
}

export function hexToRgb(hex: string): Rgb {
  const safe = normalizeHex(hex) ?? "#000000";
  return {
    r: parseInt(safe.slice(1, 3), 16),
    g: parseInt(safe.slice(3, 5), 16),
    b: parseInt(safe.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const part = (n: number) =>
    clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

export function rgbToHsv({ r, g, b }: Rgb): Hsv {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === rn) h = ((gn - bn) / delta) % 6;
    else if (max === gn) h = (bn - rn) / delta + 2;
    else h = (rn - gn) / delta + 4;
    h *= 60;
    if (h < 0) h += 360;
  }

  return {
    h,
    s: max === 0 ? 0 : (delta / max) * 100,
    v: max * 100,
  };
}

export function hsvToRgb({ h, s, v }: Hsv): Rgb {
  const sn = s / 100;
  const vn = v / 100;
  const c = vn * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = vn - c;

  let rgb: [number, number, number];
  if (h < 60) rgb = [c, x, 0];
  else if (h < 120) rgb = [x, c, 0];
  else if (h < 180) rgb = [0, c, x];
  else if (h < 240) rgb = [0, x, c];
  else if (h < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];

  return {
    r: Math.round((rgb[0] + m) * 255),
    g: Math.round((rgb[1] + m) * 255),
    b: Math.round((rgb[2] + m) * 255),
  };
}

export function rgbToHsl({ r, g, b }: Rgb): { h: number; s: number; l: number } {
  const { h, s: hsvS, v } = rgbToHsv({ r, g, b });
  const l = (v * (2 - hsvS / 100)) / 2;
  const s =
    l === 0 || l === 100 ? 0 : ((v - l) / Math.min(l, 100 - l)) * 100;
  return { h, s, l };
}

/** `#RRGGBB` + 0-100 alpha -> css colour usable on any surface. */
export function withAlpha(hex: string, alpha = 100): string {
  const { r, g, b } = hexToRgb(hex);
  const a = clamp(alpha, 0, 100) / 100;
  return a >= 1 ? rgbToHex({ r, g, b }) : `rgba(${r}, ${g}, ${b}, ${a})`;
}

export type ColorFormat = "hex" | "rgb" | "hsl";

/** The string shown in the picker's text field for the selected format. */
export function formatColor(hex: string, format: ColorFormat): string {
  const rgb = hexToRgb(hex);
  if (format === "rgb") return `${rgb.r}, ${rgb.g}, ${rgb.b}`;
  if (format === "hsl") {
    const { h, s, l } = rgbToHsl(rgb);
    return `${Math.round(h)}, ${Math.round(s)}%, ${Math.round(l)}%`;
  }
  return (normalizeHex(hex) ?? "#000000").slice(1);
}

/** Inverse of `formatColor`. Returns `#RRGGBB` or null when incomplete. */
export function parseColor(input: string, format: ColorFormat): string | null {
  if (format === "hex") return normalizeHex(input);

  const nums = input.match(/-?\d+(\.\d+)?/g);
  if (!nums || nums.length < 3) return null;
  const [a, b, c] = nums.map(Number);

  if (format === "rgb") {
    if ([a, b, c].some((n) => n < 0 || n > 255)) return null;
    return rgbToHex({ r: a, g: b, b: c });
  }

  // hsl -> hsv -> rgb
  const l = clamp(c, 0, 100) / 100;
  const s = clamp(b, 0, 100) / 100;
  const v = l + s * Math.min(l, 1 - l);
  return rgbToHex(
    hsvToRgb({
      h: ((a % 360) + 360) % 360,
      s: (v === 0 ? 0 : 2 * (1 - l / v)) * 100,
      v: v * 100,
    })
  );
}
