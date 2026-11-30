"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, CheckCircle2, Home, Mail, MapPin } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/types";

interface Lead {
  _id: string;
  name: string;
  email: string;
  type: string;
  status: string;
  createdAt: string;
}

interface Stats {
  counts: {
    houses: number;
    housesAvailable: number;
    projects: number;
    posts: number;
    leads: number;
    newLeads: number;
    subscribers: number;
    upcomingEvents: number;
  };
  leadsByType: { type: string; count: number }[];
  recentLeads: Lead[];
}

/** Time of day, in the admin's own locale — the API sends ISO strings. */
const formatTime = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const LEAD_LABELS: Record<string, string> = {
  general: "General enquiry",
  quote: "Quote request",
  house_inquiry: "House enquiry",
  consulting: "Consulting enquiry",
  careers: "Careers enquiry",
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    api
      .get<Stats>("/dashboard/stats")
      .then((result) => {
        if (!cancelled) {
          setStats(result);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof ApiError ? err.message : "Could not reach the server."
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const firstName = user?.name?.split(/\s+/)[0] ?? "";

  const cards = [
    { title: "Total Listing", value: stats?.counts.houses, icon: Home },
    { title: "Industrial Projects", value: stats?.counts.projects, icon: Building2 },
    { title: "Available Houses", value: stats?.counts.housesAvailable, icon: CheckCircle2 },
    { title: "New Leads", value: stats?.counts.newLeads, icon: Mail },
    { title: "Subscribers", value: stats?.counts.subscribers, icon: MapPin },
  ];

  return (
    <div className="w-full max-w-[1800px] mx-auto space-y-8">
      {/* Welcome Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Welcome Back <span className="text-slate-400">{firstName}</span>,
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
          Everything publishable from one place. New listings and projects go
          live in real time.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
        >
          {error}
        </p>
      )}

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md"
            >
              <div>
                <span className="mb-1 block text-xs font-semibold text-slate-400">
                  {card.title}
                </span>
                <span className="text-3xl font-bold tabular-nums text-slate-900">
                  {loading ? "–" : (card.value ?? 0)}
                </span>
              </div>
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-100/60 bg-indigo-50/80 text-indigo-500">
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Activities Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Recent Activities</h2>
          <Link
            href="/dashboard/all-activities"
            className="text-xs font-semibold text-slate-900 underline underline-offset-4 transition-colors hover:text-indigo-600"
          >
            View all activities
          </Link>
        </div>

        <div className="rounded-xl bg-slate-100/70 px-6 py-3.5">
          <h3 className="text-xs font-bold tracking-wide text-slate-700">
            Activity Breakdown
          </h3>
        </div>

        <div className="divide-y divide-slate-100/80 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          {loading && (
            <p className="px-6 py-8 text-center text-sm font-medium text-slate-400">
              Loading activity…
            </p>
          )}

          {!loading && !stats?.recentLeads?.length && (
            <p className="px-6 py-8 text-center text-sm font-medium text-slate-400">
              No activity yet. Enquiries from the website will appear here.
            </p>
          )}

          {stats?.recentLeads?.map((lead) => (
            <div
              key={lead._id}
              className="flex flex-col justify-between gap-2 px-6 py-3.5 transition-colors duration-150 hover:bg-slate-50/50 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="flex flex-1 flex-col justify-between gap-1 md:flex-row md:items-center md:gap-4">
                <span className="min-w-[260px] text-xs font-bold text-slate-900">
                  {lead.name} · {LEAD_LABELS[lead.type] ?? lead.type}
                </span>
                <span className="text-xs font-normal text-slate-500">
                  {lead.email}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-3 self-end text-xs text-slate-400 sm:self-center">
                <span>{formatDate(lead.createdAt)}</span>
                <span className="border-l border-slate-200 pl-3 tabular-nums">
                  {formatTime(lead.createdAt)}
                </span>
                <span className="min-w-[70px] border-l border-slate-200 pl-3 text-right capitalize">
                  {lead.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
