"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  Check,
  Clock,
  Loader2,
  X,
} from "lucide-react";
import { PageSectionData } from "@/lib/sections";
import { SitePage, text as localText } from "@/lib/types";

/**
 * The last look before a page goes live.
 *
 * Shown only the first time a page is published. Everything it lists is
 * something the admin can still see and fix a screen away, so none of it
 * blocks: the dialog's job is to stop the two mistakes that are expensive
 * precisely because they are invisible from the editor — sample copy left
 * in, and a page that is live but reachable from no menu.
 *
 * Once a page is live, publishing again is an ordinary save and this does
 * not appear; nothing here would be news by then.
 */

export interface PublishWhen {
  /** ISO timestamp, or null to publish straight away. */
  at: string | null;
}

export default function PublishDialog({
  page,
  sections,
  headerLabel,
  heroText,
  busy,
  onClose,
  onConfirm,
  onFixSeo,
  onFixMenus,
}: {
  page: SitePage;
  sections: PageSectionData[];
  /** Which of the two headers this page wears. */
  headerLabel: string;
  /** The text the search listing falls back to when there is no meta. */
  heroText: string;
  busy: boolean;
  onClose: () => void;
  onConfirm: (when: PublishWhen) => void;
  onFixSeo: () => void;
  onFixMenus: () => void;
}) {
  const [mode, setMode] = useState<"now" | "schedule">("now");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const sampleCount = sections.filter((s) => s.sample).length;
  const inHeader = page.visibility?.showInHeader !== false;
  const inFooter = page.visibility?.showInFooter !== false;
  const unlisted = Boolean(page.visibility?.unlisted);
  const meta = page.seo?.metaDescription?.en?.trim();

  const menuPlaces = [inHeader && headerLabel, inFooter && "footer"]
    .filter(Boolean)
    .join(" and ");

  const ready = mode === "now" || Boolean(date);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Publish ${localText(page.title)}`}
        className="flex max-h-[88vh] w-full max-w-[460px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="flex items-start justify-between gap-4 px-5 pb-3 pt-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Publish {localText(page.title)}?
            </h2>
            <p className="mt-0.5 text-xs font-normal text-slate-500">
              A quick check before the page goes live.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto border-y border-slate-200 custom-scrollbar">
          <CheckRow
            ok
            title="Page title and URL"
            detail={`nickelbros.com${page.path}`}
          />

          <CheckRow
            ok={!unlisted && (inHeader || inFooter)}
            title={
              unlisted
                ? "Unlisted"
                : inHeader || inFooter
                  ? `Listed in the ${menuPlaces}`
                  : "Not in any menu"
            }
            detail={
              unlisted
                ? "Reachable by direct link only, and kept out of search."
                : inHeader || inFooter
                  ? "Visitors can find it without the link."
                  : "The page will be live but nothing will link to it."
            }
            action={
              unlisted || inHeader || inFooter
                ? undefined
                : { label: "Add", onClick: onFixMenus }
            }
          />

          <CheckRow
            ok={sampleCount === 0}
            title={
              sampleCount === 0
                ? `All ${sections.length} sections edited`
                : `${sampleCount} of ${sections.length} sections still show sample content`
            }
            detail={
              sampleCount === 0
                ? "No sample content left."
                : "Placeholder copy from the template would go live as written."
            }
          />

          <CheckRow
            ok={Boolean(meta)}
            title={meta ? "SEO description written" : "No SEO description"}
            detail={
              meta
                ? meta
                : heroText
                  ? `Google will be shown the hero text: “${heroText.slice(0, 80)}…”`
                  : "Google will pick its own snippet from the page."
            }
            action={meta ? undefined : { label: "Add", onClick: onFixSeo }}
          />

          <CheckRow
            ok
            title="Header and footer"
            detail={`${headerLabel} · shared footer`}
          />
        </ul>

        <div className="space-y-3 px-5 py-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {(
              [
                { key: "now", label: "Publish now" },
                { key: "schedule", label: "Schedule" },
              ] as const
            ).map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                aria-pressed={mode === key}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  mode === key
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === "schedule" && (
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold text-slate-600">
                  Date
                </span>
                <span className="flex items-stretch overflow-hidden rounded-lg border border-slate-200">
                  <span className="flex shrink-0 items-center pl-2.5 text-slate-400">
                    <Calendar className="h-3.5 w-3.5" />
                  </span>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="min-w-0 flex-1 px-2 py-2 text-xs text-slate-800 focus:outline-none"
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-1 block text-[11px] font-bold text-slate-600">
                  Time
                </span>
                <span className="flex items-stretch overflow-hidden rounded-lg border border-slate-200">
                  <span className="flex shrink-0 items-center pl-2.5 text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                  </span>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="min-w-0 flex-1 px-2 py-2 text-xs text-slate-800 focus:outline-none"
                  />
                </span>
              </label>
            </div>
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!ready || busy}
              aria-busy={busy}
              onClick={() =>
                onConfirm({
                  at:
                    mode === "schedule" && date
                      ? new Date(`${date}T${time || "09:00"}`).toISOString()
                      : null,
                })
              }
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#fca311] px-4 text-xs font-bold text-slate-900 transition-colors hover:bg-[#e8950c] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {mode === "schedule" ? "Schedule publish" : "Publish page"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * One line of the check.
 *
 * A warning is amber and carries a way to fix it, not a block: the admin
 * may well mean to publish an unlisted page or to let Google write the
 * snippet, and a dialog that refuses them would only teach them to stop
 * reading it.
 */
function CheckRow({
  ok,
  title,
  detail,
  action,
}: {
  ok: boolean;
  title: string;
  detail: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <li className="flex items-start gap-2.5 px-5 py-2.5">
      <span
        className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
          ok ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
        }`}
      >
        {ok ? (
          <Check className="h-2.5 w-2.5 stroke-[3]" />
        ) : (
          <AlertTriangle className="h-2.5 w-2.5" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold text-slate-800">{title}</span>
        <span className="mt-0.5 block break-words text-[11px] font-normal leading-snug text-slate-500">
          {detail}
        </span>
      </span>

      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="shrink-0 text-[11px] font-bold text-[#0b69d4] underline-offset-2 transition-colors hover:underline cursor-pointer"
        >
          {action.label}
        </button>
      )}
    </li>
  );
}
