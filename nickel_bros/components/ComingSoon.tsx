import React from "react";
import Image from "next/image";

interface ComingSoonProps {
  /** Overrides the default explanation when a page needs its own wording. */
  message?: string;
}

/**
 * Placeholder for the web-page sections that are scheduled for the next
 * phase. Rendered inside the dashboard's white content panel, so it only
 * needs to centre itself in the space it is given.
 */
export default function ComingSoon({
  message = "These pages will be ready once the frontend side of the website has been structured and designed",
}: ComingSoonProps) {
  return (
    <div className="flex min-h-[70vh] w-full flex-col items-center justify-center px-6 text-center">
      <Image
        src="/coming-soon.svg"
        alt=""
        width={86}
        height={86}
        className="h-[86px] w-[86px]"
        priority
      />

      <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        Coming soon!
      </h1>

      <p className="mt-2 max-w-[420px] text-sm font-normal leading-relaxed text-slate-500">
        {message}
      </p>
    </div>
  );
}
