/**
 * The shape of a page that has not arrived.
 *
 * A header bar, the opening screenful, and the band of client marks
 * under it — the three things every public page starts with, at the
 * sizes they keep, so what lands on top of it is already the right
 * size rather than a jump from one finished page to another.
 *
 * Shapes only. No words: the words are what is being fetched, and a
 * guess at them is worse than a blank.
 *
 * Two places draw it. `app/(site)/loading.tsx` uses it as the route's
 * own fallback, for a page the server is still working on; `SideVeil`
 * lays it over the page while the side switch crosses, which is the
 * one move where the whole screen changes at once.
 */
export default function SiteSkeleton() {
  return (
    <div className="nb-skeleton @container/page flex min-h-screen flex-col bg-[#0f1115]">
      {/* The header's own band, at the height it keeps. */}
      <div className="flex h-[71px] shrink-0 items-center gap-6 px-4 nb-measure @2xl/page:px-10">
        <Bone className="h-[52px] w-[120px] rounded-sm @7xl/page:h-[60px] @7xl/page:w-[140px]" />
        <Bone className="hidden h-3 w-[280px] @2xl/page:block" />
        <div className="ml-auto flex items-center gap-5">
          <Bone className="hidden h-3 w-16 @2xl/page:block" />
          <Bone className="hidden h-3 w-12 @2xl/page:block" />
          <Bone className="h-9 w-[180px] rounded-full @7xl/page:h-11 @7xl/page:w-[239px]" />
        </div>
      </div>

      {/* The opening photograph, with the heading written on it. */}
      <div className="flex flex-1 flex-col justify-end gap-5 px-4 pb-10 nb-measure @2xl/page:px-10">
        <Bone className="h-10 w-[70%] max-w-[860px] @2xl/page:h-[64px]" />
        <Bone className="h-10 w-[45%] max-w-[560px] @2xl/page:h-[64px]" />
        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-white/10 pt-6">
          <Bone className="h-10 w-[200px]" />
          <Bone className="h-12 w-[190px] rounded-full @2xl/page:h-14" />
        </div>
      </div>

      {/* The band of client marks under it. */}
      <div className="flex h-[126px] shrink-0 items-center gap-10 px-4 nb-measure @2xl/page:px-10">
        <Bone className="h-3 w-[120px]" />
        <div className="flex flex-1 items-center gap-10 overflow-hidden">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <Bone key={n} className="h-10 w-[120px] shrink-0" />
          ))}
        </div>
      </div>
    </div>
  );
}

/** One grey shape. The sweep across them is on the parent, in the sheet. */
function Bone({ className = "" }: { className?: string }) {
  return <span className={`nb-bone block rounded-md ${className}`} />;
}
