import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * What a visitor sees at an address the site does not hold.
 *
 * The drawing for this does not exist yet, so it is built out of what
 * the company actually does rather than out of the stock vocabulary of
 * a 404 — no cone, no hard hat, no shrugging illustration. Nickel Bros
 * move whole buildings down a road, so the page that is not here is
 * drawn as a house still on its trailer: it exists, it is simply not at
 * this address yet.
 *
 * The motion is the road passing under it and the load settling on its
 * springs. It is slow on purpose — a house on a lowboy moves at a
 * walking pace — and it stops entirely for anyone who has asked their
 * system for less movement.
 */

const AMBER = "#ffaf00";
const INK = "#171813";

export default function NotFoundBoard({
  side,
}: {
  side: "residential" | "industrial";
}) {
  const home = side === "residential" ? "/residential" : "/industrial";
  const homeLabel =
    side === "residential" ? "Homes for sale" : "What we move";

  return (
    <section
      data-nb="not-found"
      className="bg-[#f2efe9] px-4 py-16 nb-measure @2xl/page:px-10 @3xl/page:py-24"
    >
      <div className="@5xl/page:grid @5xl/page:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @5xl/page:items-center @5xl/page:gap-x-16">
        <div>
          <p className="t-tag font-bold text-[#8a8578]">Page not found</p>

          <h1 className="mt-5 text-[40px] font-medium leading-[1.05] tracking-[-0.01em] text-[#171813] @2xl/page:text-[56px] @5xl/page:text-[64px]">
            It isn&rsquo;t at this
            <br />
            address yet.
          </h1>

          <p className="mt-6 max-w-[42ch] t-body text-[#4c4940]">
            The page you asked for is still on its way here, or it has been
            moved somewhere else on the site. Nothing is lost — it is just
            not parked at this address.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-[5px] px-5 py-3 text-sm font-bold text-slate-900 transition-opacity hover:opacity-90"
              style={{ background: AMBER }}
            >
              Back to the home page
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href={home}
              className="inline-flex items-center gap-2 rounded-[5px] border border-[#17181333] px-5 py-3 text-sm font-bold text-[#171813] transition-colors hover:border-[#171813]"
            >
              {homeLabel}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>

        <div className="mt-14 @5xl/page:mt-0">
          <svg
            viewBox="0 0 640 260"
            className="nb-404 h-auto w-full"
            role="img"
            aria-label="A house on a lowboy trailer, still travelling to this address"
          >
            {/* The load: a plain gabled house, drawn in the weight the
                site draws everything else in. */}
            <g className="nb-404-load">
              <path
                d="M196 176V96l72-44 72 44v80z"
                fill="#ffffff"
                stroke={INK}
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M178 100 268 45l90 55"
                fill="none"
                stroke={INK}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect
                x="250"
                y="132"
                width="36"
                height="44"
                fill={AMBER}
                stroke={INK}
                strokeWidth="3"
              />
              <rect
                x="212"
                y="114"
                width="26"
                height="26"
                fill="none"
                stroke={INK}
                strokeWidth="3"
              />
              <rect
                x="298"
                y="114"
                width="26"
                height="26"
                fill="none"
                stroke={INK}
                strokeWidth="3"
              />

              {/* The beams it is carried on, which is the part of this
                  work nobody sees in a photograph. */}
              <rect x="168" y="176" width="200" height="12" fill={INK} />
            </g>

            {/* The trailer. Its deck carries the load, so it sits with
                it rather than under the moving group. */}
            <g className="nb-404-rig">
              <path
                d="M120 188h300l34 0v22H120z"
                fill="#ffffff"
                stroke={INK}
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <path
                d="M454 188h56l22 22h-78z"
                fill={INK}
                stroke={INK}
                strokeWidth="3"
                strokeLinejoin="round"
              />
              <g className="nb-404-wheel">
                <circle cx="168" cy="222" r="20" fill="#ffffff" stroke={INK} strokeWidth="3" />
                <path d="M168 206v32M152 222h32" stroke={INK} strokeWidth="3" />
              </g>
              <g className="nb-404-wheel">
                <circle cx="228" cy="222" r="20" fill="#ffffff" stroke={INK} strokeWidth="3" />
                <path d="M228 206v32M212 222h32" stroke={INK} strokeWidth="3" />
              </g>
              <g className="nb-404-wheel">
                <circle cx="470" cy="222" r="20" fill="#ffffff" stroke={INK} strokeWidth="3" />
                <path d="M470 206v32M454 222h32" stroke={INK} strokeWidth="3" />
              </g>
            </g>

            {/* The road. It is the only thing actually travelling: the
                load holds still and the ground goes by, which is how it
                looks from the shoulder. */}
            <line
              x1="0"
              y1="244"
              x2="640"
              y2="244"
              stroke={INK}
              strokeWidth="3"
            />
            <line
              className="nb-404-road"
              x1="-80"
              y1="254"
              x2="720"
              y2="254"
              stroke="#b8b2a4"
              strokeWidth="4"
              strokeDasharray="34 26"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}
