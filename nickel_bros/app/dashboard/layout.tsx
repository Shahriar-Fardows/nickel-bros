"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Menu } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import { useAuth } from "@/lib/auth";
import { fileUrl } from "@/lib/api";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  // The drawer belongs to the route it was opened on, so arriving somewhere
  // new closes it without an effect having to reach in and reset state.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const navOpen = openedAt === pathname;
  const setNavOpen = (open: boolean) => setOpenedAt(open ? pathname : null);

  // The API is the real gate; this only keeps signed-out visitors from
  // staring at an empty shell while every request 401s.
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  // While the drawer covers the page, Escape closes it and the page behind
  // must not scroll away underneath.
  useEffect(() => {
    if (!navOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenedAt(null);
    };
    document.addEventListener("keydown", onKeyDown);

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previous;
    };
  }, [navOpen]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8fafc]">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        <span className="sr-only">Loading your session</span>
      </div>
    );
  }

  /*
   * The page editor takes the whole window: its own top bar replaces this
   * one, and the section tree would be fighting the sidebar for the same
   * job. It still lives under /dashboard so it keeps the auth guard above.
   */
  /* An id, not any segment: the section library lives beside the editor
     and is an ordinary screen, which the looser pattern left bare — no
     sidebar and nothing between the cards and the window. */
  if (/^\/dashboard\/website-pages\/[0-9a-f]{24}$/.test(pathname)) {
    return <>{children}</>;
  }

  const initials =
    user.name
      ?.split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "NB";

  return (
    <div className="flex min-h-screen bg-[#f8fafc] font-sans antialiased text-slate-800">
      {/*
        Below `lg` the navigation is an off-canvas drawer over a scrim; from
        `lg` up it is the sticky column the designs specify. The scrim is only
        mounted while the drawer is open so it never traps taps on desktop.
      */}
      {navOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setNavOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200 lg:hidden"
        />
      )}

      <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/*
          Mobile top bar. It carries the sidebar's own navy so the app keeps
          its industrial surface on a phone instead of turning into a plain
          white app bar.
        */}
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-800/50 bg-[#141b2d] px-4 py-3 shadow-md lg:hidden">
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open navigation"
            aria-expanded={navOpen}
            aria-controls="dashboard-nav"
            className="-ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-gray-200 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fca311] focus-visible:ring-offset-2 focus-visible:ring-offset-[#141b2d] cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Image
            src="/login_Page_assisest/logo.png"
            alt="Nickel Bros"
            width={220}
            height={65}
            className="h-7 w-auto object-contain"
            priority
          />

          <span className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-[11px] font-bold text-slate-900 shadow-sm">
            {user.avatar ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={fileUrl(user.avatar)}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </span>
        </header>

        {/*
          Main content sits on a white panel inset from the sidebar, not directly
          on the page. Sidebar 256 + 24 gutter puts the panel at x=280 and its
          24px padding puts page titles at x=304 — the geometry in the designs.
          On small screens the gutter tightens so content keeps its width.
        */}
        <div className="min-w-0 flex-1 p-3 sm:p-4 lg:p-6">
          <main className="min-h-[calc(100vh-1.5rem)] w-full rounded-2xl border border-slate-200/70 bg-white p-4 shadow-2xs sm:p-5 lg:min-h-[calc(100vh-3rem)] lg:p-6">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
