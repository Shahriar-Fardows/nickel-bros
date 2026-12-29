import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";

import { fileUrl } from "@/lib/api";
import { House, formatMoney, text as localText } from "@/lib/types";

/**
 * One listing, in full.
 *
 * There is no drawing for this page, so it is built out of the card the
 * listings board already draws: the same photograph first, the same
 * reference number under the name, the same amber on the one number
 * that matters. What the card has no room for — the gallery, the
 * specification, where the house is standing today — is laid out
 * underneath in the order somebody buying a house asks for it.
 */

const AMBER = "#ffaf00";
const INK = "#171813";

/** The number the sales team quotes. It is a custom field, not a column. */
const reference = (home: House) =>
  home.customFields?.find((field) => /^ref/i.test(field.label))?.value ?? "";

const SPECS: [keyof NonNullable<House["specs"]>, string][] = [
  ["dimensions", "Dimensions"],
  ["style", "Style"],
  ["floors", "Floors"],
  ["windows", "Windows"],
  ["heatType", "Heat"],
  ["roof", "Roof"],
  ["exterior", "Exterior"],
];

const STATUS: Record<string, string> = {
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
  moved: "Moved",
};

/*
 * A count the listing does not carry.
 *
 * A listing read off a drawing that never gave a room count stores a
 * zero, and a house with no bedrooms at all is not a thing anybody is
 * selling: the dash says nobody has filled it in, which is true, where
 * the zero would say something false.
 */
const count = (value?: number) => (value ? String(value) : "—");

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-t border-[#17181322] py-4">
      <dt className="t-tag text-[11px] font-bold text-[#8a8578]">{label}</dt>
      <dd className="mt-1.5 text-[17px] font-medium text-[#171813]">{value}</dd>
    </div>
  );
}

export default function HomeBoard({ home }: { home: House }) {
  const title = localText(home.title) || "Home";
  const ref = reference(home);
  const gallery = (home.gallery ?? []).filter((file) => file?.url);
  const cover = home.thumbnail?.url ? home.thumbnail : gallery[0];
  const rest = gallery.filter((file) => file.url !== cover?.url).slice(0, 4);
  const here = home.currentLocation;
  const standing = [here?.city, here?.province, here?.country]
    .filter(Boolean)
    .join(", ");
  const specs = SPECS.filter(([key]) => home.specs?.[key]);
  /* A listing with no photograph of it yet is a column of facts, not a
     column of facts beside an empty half-page. */
  const twoUp = Boolean(cover?.url);
  const extras = (home.customFields ?? []).filter(
    (field) => !/^ref/i.test(field.label),
  );

  return (
    <>
      <section className="bg-[#f2efe9] px-4 pb-14 pt-8 nb-measure @2xl/page:px-10 @3xl/page:pb-20 @3xl/page:pt-12">
        {/* The way back, where somebody who followed a card expects it. */}
        <Link
          href="/residential/home-listing"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#4c4940] transition-opacity hover:opacity-70"
        >
          <ChevronDown className="h-4 w-4 rotate-90" aria-hidden />
          All homes for sale
        </Link>

        <div
          className={`mt-6 @5xl/page:items-start @5xl/page:gap-x-12 ${
            twoUp
              ? "@5xl/page:grid @5xl/page:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
              : ""
          }`}
        >
          <div className={twoUp ? "" : "hidden"}>
            {cover?.url ? (
              <div className="relative overflow-hidden rounded-lg bg-[#17181310]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fileUrl(cover.url)}
                  alt={cover.alt ?? title}
                  className="block h-[260px] w-full object-cover @2xl/page:h-[420px] @5xl/page:h-[520px]"
                />
                {home.houseStatus && home.houseStatus !== "available" && (
                  <span
                    className="absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-[0.08em] text-white"
                    style={{ background: INK }}
                  >
                    {STATUS[home.houseStatus] ?? home.houseStatus}
                  </span>
                )}
              </div>
            ) : null}

            {rest.length > 0 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {rest.map((file, index) => (
                  <div
                    key={index}
                    className="overflow-hidden rounded-md bg-[#17181310]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={fileUrl(file.url)}
                      alt={file.alt ?? ""}
                      className="block h-[72px] w-full object-cover @2xl/page:h-[110px]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <div
            className={`mt-9 @5xl/page:mt-0 ${twoUp ? "" : "max-w-[720px]"}`}
          >
            {home.region && (
              <p className="t-tag font-bold text-[#8a8578]">{home.region}</p>
            )}

            <h1 className="mt-3 text-[34px] font-medium leading-[1.1] tracking-[-0.01em] text-[#171813] @2xl/page:text-[44px]">
              {title}
            </h1>

            {ref && (
              <p className="mt-2 text-sm font-medium tabular-nums text-[#8a8578]">
                Ref {ref}
              </p>
            )}

            <p
              className="mt-6 text-[30px] font-bold tabular-nums leading-none text-[#171813] @2xl/page:text-[36px]"
              style={{ textDecorationColor: AMBER }}
            >
              {formatMoney(home.price, home.currency)}{" "}
              <span className="text-base font-medium text-[#8a8578]">
                {home.currency}
              </span>
            </p>

            {localText(home.priceNote) && (
              <p className="mt-2 t-body text-[#4c4940]">
                {localText(home.priceNote)}
              </p>
            )}

            <dl className="mt-8 grid grid-cols-2 gap-x-8">
              <Fact
                label="Floor area"
                value={
                  home.squareFeet ? `${home.squareFeet.toLocaleString()} sq. ft.` : "—"
                }
              />
              <Fact label="Bedrooms" value={count(home.bedrooms)} />
              <Fact label="Bathrooms" value={count(home.bathrooms)} />
              <Fact
                label="Year built"
                value={home.yearBuilt ? String(home.yearBuilt) : "—"}
              />
            </dl>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/contact-us"
                className="inline-flex items-center gap-2 rounded-[5px] px-5 py-3 text-sm font-bold text-slate-900 transition-opacity hover:opacity-90"
                style={{ background: AMBER }}
              >
                Ask about this home
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              {home.tourUrl && (
                <a
                  href={home.tourUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-[5px] border border-[#17181333] px-5 py-3 text-sm font-bold text-[#171813] transition-colors hover:border-[#171813]"
                >
                  Take the tour
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {(localText(home.description) ||
        specs.length > 0 ||
        extras.length > 0 ||
        standing) && (
        <section className="bg-white px-4 py-14 nb-measure @2xl/page:px-10 @3xl/page:py-20">
          <div className="@5xl/page:grid @5xl/page:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] @5xl/page:items-start @5xl/page:gap-x-12">
            <div>
              {localText(home.description) && (
                <>
                  <h2 className="t-h3 font-medium text-[#171813]">
                    About this home
                  </h2>
                  <div className="mt-4 max-w-[62ch] space-y-4 t-body text-[#4c4940]">
                    {localText(home.description)
                      .split(/\n{2,}/)
                      .map((para, index) => (
                        <p key={index}>{para}</p>
                      ))}
                  </div>
                </>
              )}

              {localText(home.additionalInfo) && (
                <p className="mt-6 max-w-[62ch] t-body text-[#4c4940]">
                  {localText(home.additionalInfo)}
                </p>
              )}
            </div>

            <div className="mt-10 @5xl/page:mt-0">
              {specs.length > 0 && (
                <dl className="grid grid-cols-2 gap-x-8">
                  {specs.map(([key, label]) => (
                    <Fact
                      key={key}
                      label={label}
                      value={String(home.specs?.[key])}
                    />
                  ))}
                </dl>
              )}

              {extras.length > 0 && (
                <dl className="mt-0 grid grid-cols-2 gap-x-8">
                  {extras.map((field, index) => (
                    <Fact
                      key={index}
                      label={field.label}
                      value={field.value}
                    />
                  ))}
                </dl>
              )}

              {standing && (
                <div className="mt-8 border-t border-[#17181322] pt-6">
                  <p className="t-tag text-[11px] font-bold text-[#8a8578]">
                    Standing today
                  </p>
                  <p className="mt-1.5 text-[17px] font-medium text-[#171813]">
                    {standing}
                  </p>
                  {home.localOffice && (
                    <p className="mt-1 t-body text-[#4c4940]">
                      Handled by {home.localOffice}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
