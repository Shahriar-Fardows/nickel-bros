"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Eye, EyeOff, Loader2, User as UserIcon } from "lucide-react";
import Swal from "sweetalert2";
import { useAuth } from "@/lib/auth";
import { api, ApiError, setAccessToken } from "@/lib/api";
import type { SessionUser } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const { login, user, loading, refreshUser } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // First-run setup: null while unknown, true when the API reports no accounts.
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [ownerName, setOwnerName] = useState("");

  // Already signed in (refresh cookie still valid) — skip the form.
  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);

  // Ask the API whether this deployment still has zero accounts.
  useEffect(() => {
    let cancelled = false;
    api
      .get<{ needsSetup: boolean }>("/auth/bootstrap-status")
      .then((result) => {
        if (!cancelled) setNeedsSetup(result.needsSetup);
      })
      .catch(() => {
        // Server unreachable — fall back to the normal login form.
        if (!cancelled) setNeedsSetup(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCreateOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    try {
      const result = await api.post<{ user: SessionUser; accessToken: string }>(
        "/auth/bootstrap",
        { name: ownerName.trim(), email: email.trim().toLowerCase(), password }
      );
      setAccessToken(result.accessToken);
      await refreshUser();
      router.replace("/dashboard");
    } catch (error) {
      // Someone else completed setup first — send them to the login form.
      if (error instanceof ApiError && error.status === 403) setNeedsSetup(false);
      Swal.fire({
        icon: "error",
        title: "Could not create the account",
        text:
          error instanceof ApiError
            ? error.message
            : "Could not reach the server. Please try again.",
        confirmButtonColor: "#fca311",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!email || !password) {
      Swal.fire({
        icon: "warning",
        title: "Missing Information",
        text: "Please enter both your email address and password.",
        confirmButtonColor: "#fca311",
      });
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace("/dashboard");
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Login failed",
        text:
          error instanceof ApiError
            ? error.message
            : "Could not reach the server. Please try again.",
        confirmButtonColor: "#fca311",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      className="relative min-h-screen w-full flex items-center justify-center bg-cover bg-center bg-no-repeat p-4 font-sans"
      style={{
        backgroundImage: "url('/login_Page_assisest/bg_img.png')",
      }}
    >
      {/* Dark Slate Semi-Transparent Overlay */}
      <div className="absolute inset-0 bg-slate-900/60 backdrop-brightness-90 pointer-events-none" />

      <div className="relative z-10 w-full max-w-[460px] flex flex-col items-center">
        {/* Top White Logo Box - Larger Logo */}
        <div className="w-full bg-white rounded-2xl py-5 px-8 flex justify-center items-center shadow-xl mb-5">
          <Image
            src="/login_Page_assisest/logo.png"
            alt="Nickel Bros Logo"
            width={260}
            height={80}
            className="h-14 sm:h-16 w-auto object-contain"
            priority
          />
        </div>

        {/* Translucent Glassmorphism Card */}
        <div className="w-full bg-white/15 backdrop-blur-md border border-white/20 rounded-3xl p-8 sm:p-10 shadow-2xl">
          <h1 className="text-3xl font-extrabold text-white text-center tracking-wider mb-2">
            {needsSetup ? "CREATE OWNER ACCOUNT" : "LOG IN"}
          </h1>
          <p className="text-gray-200 text-xs text-center mb-8 font-medium opacity-90">
            {needsSetup
              ? "No accounts exist yet. The first account becomes the super admin."
              : "Provide your login credentials to login to your account"}
          </p>

          <form
            onSubmit={needsSetup ? handleCreateOwner : handleSubmit}
            className="space-y-6"
          >
            {/* Name — first-run setup only */}
            {needsSetup && (
              <div>
                <label className="block text-white text-xs font-semibold mb-2 tracking-wide">
                  Full Name
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Enter Full Name"
                    required
                    minLength={2}
                    className="w-full bg-white text-gray-800 placeholder-gray-400 text-xs px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 pr-11 shadow-sm font-medium"
                  />
                  <UserIcon className="absolute right-3.5 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
              </div>
            )}

            {/* Email Field */}
            <div>
              <label className="block text-white text-xs font-semibold mb-2 tracking-wide">
                Email Address
              </label>
              <div className="relative flex items-center">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter Email Address"
                  required
                  className="w-full bg-white text-gray-800 placeholder-gray-400 text-xs px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 pr-11 shadow-sm font-medium"
                />
                <Mail className="absolute right-3.5 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-white text-xs font-semibold mb-2 tracking-wide">
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter Password"
                  required
                  minLength={needsSetup ? 10 : undefined}
                  className="w-full bg-white text-gray-800 placeholder-gray-400 text-xs px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 pr-11 shadow-sm font-medium"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {needsSetup ? (
                <p className="mt-2 text-[11px] font-medium text-gray-200/90">
                  At least 10 characters, with an uppercase letter, a lowercase
                  letter and a number.
                </p>
              ) : (
                <div className="flex justify-end mt-2">
                  <Link
                    href="/forgot-password"
                    className="text-xs text-amber-300 hover:text-amber-200 transition-colors font-medium opacity-90 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              )}
            </div>

            {/* Log In Button */}
            <button
              type="submit"
              disabled={submitting}
              aria-busy={submitting}
              className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#fca311] py-3.5 text-sm font-bold tracking-wide text-gray-900 shadow-lg transition duration-200 hover:bg-[#e8950c] active:scale-[0.99] disabled:cursor-wait disabled:bg-[#fca311]/70"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {submitting
                  ? needsSetup
                    ? "Creating account…"
                    : "Signing in…"
                  : needsSetup
                    ? "Create Super Admin"
                    : "Log In"}
              </span>
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
