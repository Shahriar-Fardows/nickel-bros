"use client";

import React from "react";
import Link from "next/link";
import { fileUrl } from "@/lib/api";
import { FileRef } from "@/lib/types";

/**
 * The narrow-container form of an admin table.
 *
 * A six-column table needs ~700px. Below that the row is restructured, not
 * shrunk: identity on the left, the one comparable value pinned top-right in
 * its own slot with tabular figures, then state underneath. Ambiguous fields
 * carry their label, because there is no header row to lean on.
 *
 * The breakpoint belongs to the table, not the viewport — wrap the table and
 * this list in `@container/table` and the same restructure happens inside a
 * narrow panel on a wide screen.
 */

export function RecordList({
  children,
  empty,
}: {
  children: React.ReactNode;
  empty?: React.ReactNode;
}) {
  const rows = React.Children.toArray(children).filter(Boolean);

  if (rows.length === 0) {
    return (
      <p className="px-4 py-10 text-center text-sm font-medium text-slate-500 @[700px]/table:hidden">
        {empty ?? "Nothing here yet."}
      </p>
    );
  }

  return (
    <ul className="divide-y divide-slate-100 @[700px]/table:hidden">{rows}</ul>
  );
}

interface RecordRowProps {
  /** Tapping the row opens the record. */
  href?: string;
  thumbnail?: FileRef | null;
  /** Left-hand identity — the thing the admin scans for. */
  title: React.ReactNode;
  /** The one comparable value. Pinned top-right, tabular. */
  value?: React.ReactNode;
  /** Short state line under the title: status, date, region. */
  meta?: React.ReactNode[];
  /** Row actions, revealed inline rather than behind a hover-only menu. */
  actions?: React.ReactNode;
  /** Leading checkbox for bulk selection, when the table has one. */
  select?: React.ReactNode;
}

const isPresent = (item: React.ReactNode) =>
  Boolean(item) && item !== "—" && item !== "–";

export function RecordRow({
  href,
  thumbnail,
  title,
  value,
  meta,
  actions,
  select,
}: RecordRowProps) {
  const identity = (
    <div className="flex min-w-0 items-center gap-2.5">
      {thumbnail !== undefined && (
        <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
          {thumbnail?.url ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={fileUrl(thumbnail.thumbnailUrl || thumbnail.url)}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : null}
        </span>
      )}
      <span className="truncate text-sm font-bold text-slate-900">{title}</span>
    </div>
  );

  return (
    <li className="px-1 py-3.5">
      <div className="flex items-start gap-3">
        {select && <span className="mt-1 shrink-0">{select}</span>}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            {href ? (
              <Link href={href} className="min-w-0 flex-1">
                {identity}
              </Link>
            ) : (
              <div className="min-w-0 flex-1">{identity}</div>
            )}

            {value !== undefined && value !== null && (
              <span className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
                {value}
              </span>
            )}
          </div>

          {meta && meta.filter(isPresent).length > 0 && (
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-600">
              {meta.filter(isPresent).map((item, index) => (
                <React.Fragment key={index}>
                  {index > 0 && <span className="text-slate-300">·</span>}
                  <span className="inline-flex items-center gap-1">{item}</span>
                </React.Fragment>
              ))}
            </p>
          )}

          {actions && (
            <div className="mt-2.5 flex items-center gap-1">{actions}</div>
          )}
        </div>
      </div>
    </li>
  );
}

/**
 * Row action hit area. 44x44 is the touch minimum in the product design
 * system; the icon inside stays 16px.
 */
export const RECORD_ACTION =
  "inline-flex h-11 w-11 items-center justify-center rounded-lg transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fca311] focus-visible:ring-offset-1";

/**
 * Wraps a table plus its narrow-container list. The table hides and the list
 * shows below 700px of *container* width.
 */
export function TableFrame({ children }: { children: React.ReactNode }) {
  return <div className="@container/table">{children}</div>;
}

/** The desktop table itself — hidden once the container is too narrow. */
export function WideOnly({ children }: { children: React.ReactNode }) {
  return (
    <div className="hidden overflow-x-auto @[700px]/table:block">{children}</div>
  );
}
