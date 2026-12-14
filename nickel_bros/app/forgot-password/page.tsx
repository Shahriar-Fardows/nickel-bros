"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail, Eye, EyeOff, Loader2, Check, ArrowLeft } from "lucide-react";
import Swal from "sweetalert2";
import { api, ApiError } from "@/lib/api";

type Step = "email" | "otp" | "new_password" | "success";

export default function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState<string[]>(["", "", "", ""]);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(300); // 5 minutes (300 seconds)

  const otpInputRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  // Timer countdown logic for OTP step
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === "otp" && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [step, timeLeft]);

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  // OTP input handlers
  const handleOtpChange = (index: number, value: string) => {
    // Only accept numbers
    if (value && !/^\d+$/.test(value)) return;

    const newOtp = [...otp];
    // Take only the last character typed
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    // Auto-focus next input field
    if (value && index < 3) {
      otpInputRefs[index + 1].current?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpInputRefs[index - 1].current?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").trim();
    if (/^\d{4}$/.test(pastedData)) {
      const digits = pastedData.split("");
      setOtp(digits);
      otpInputRefs[3].current?.focus();
    }
  };

  // Step 1: Request OTP
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!email) {
      Swal.fire({
        icon: "warning",
        title: "Missing Email",
        text: "Please enter your email address.",
        confirmButtonColor: "#fca311",
      });
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/auth/forgot-password", { email: email.trim().toLowerCase() });
      setStep("otp");
      setTimeLeft(300); // Reset 5-min timer
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Request Failed",
        text: error instanceof ApiError ? error.message : "Something went wrong.",
        confirmButtonColor: "#fca311",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Step 2: Verify OTP
  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const otpCode = otp.join("");
    if (otpCode.length !== 4) {
      Swal.fire({
        icon: "warning",
        title: "Incomplete Code",
        text: "Please enter the full 4-digit verification code.",
        confirmButtonColor: "#fca311",
      });
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/auth/verify-otp", {
        email: email.trim().toLowerCase(),
        otp: otpCode,
      });
      setStep("new_password");
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Verification Failed",
        text: error instanceof ApiError ? error.message : "Invalid or expired verification code.",
        confirmButtonColor: "#fca311",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Resend OTP Code
  const handleResendCode = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await api.post("/auth/forgot-password", { email: email.trim().toLowerCase() });
      setTimeLeft(300);
      setOtp(["", "", "", ""]);
      Swal.fire({
        icon: "success",
        title: "Code Resent",
        text: "A new 4-digit code has been sent to your email.",
        confirmButtonColor: "#fca311",
        timer: 3000,
      });
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Could not resend code",
        text: error instanceof ApiError ? error.message : "Failed to resend code.",
        confirmButtonColor: "#fca311",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Step 3: Update Password
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!newPassword || !confirmPassword) {
      Swal.fire({
        icon: "warning",
        title: "Missing Fields",
        text: "Please fill in both password fields.",
        confirmButtonColor: "#fca311",
      });
      return;
    }

    if (newPassword.length < 8) {
      Swal.fire({
        icon: "warning",
        title: "Password Too Short",
        text: "Password must be at least 8 characters long.",
        confirmButtonColor: "#fca311",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      Swal.fire({
        icon: "error",
        title: "Passwords Do Not Match",
        text: "The new password and confirm password fields do not match.",
        confirmButtonColor: "#fca311",
      });
      return;
    }

    setSubmitting(true);
    try {
      const otpCode = otp.join("");
      await api.post("/auth/reset-password", {
        email: email.trim().toLowerCase(),
        otp: otpCode,
        newPassword,
      });
      setStep("success");
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Reset Failed",
        text: error instanceof ApiError ? error.message : "Failed to update password.",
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
        {/* Step 4: Success card has its own clean design as in screenshot */}
        {step === "success" ? (
          <div className="w-full bg-white rounded-3xl p-8 sm:p-10 shadow-2xl flex flex-col items-center animate-in fade-in zoom-in-95 duration-200">
            {/* Scalloped badge / checkmark circle icon */}
            <div className="w-20 h-20 bg-[#e0f2fe] rounded-full flex items-center justify-center mb-6 shadow-sm">
              <div className="w-12 h-12 bg-[#00a6ff] rounded-full flex items-center justify-center text-white shadow">
                <Check className="w-7 h-7 stroke-[3]" />
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 text-center tracking-tight mb-3">
              Password Reset Successfully!
            </h1>
            <p className="text-gray-500 text-sm text-center mb-8 font-normal leading-relaxed max-w-xs">
              You have successfully updated your new password.You can proceed to log in.
            </p>

            <Link
              href="/login"
              className="w-full bg-[#fca311] hover:bg-[#e8950c] active:scale-[0.99] text-gray-900 font-bold py-3.5 rounded-xl shadow-lg transition duration-200 text-base text-center block"
            >
              Log in
            </Link>
          </div>
        ) : (
          <>
            {/* Top White Logo Box */}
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
              {/* STEP 1: FORGOT PASSWORD */}
              {step === "email" && (
                <div>
                  <h1 className="text-3xl font-extrabold text-white text-center tracking-wide mb-2">
                    Forgot password
                  </h1>
                  <p className="text-gray-200 text-xs text-center mb-8 font-medium opacity-90 leading-relaxed max-w-sm mx-auto">
                    Enter your email for the verification process,we will send 4 digits code to your email.
                  </p>

                  <form onSubmit={handleEmailSubmit} className="space-y-6">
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

                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#fca311] py-3.5 text-sm font-bold tracking-wide text-gray-900 shadow-lg transition duration-200 hover:bg-[#e8950c] active:scale-[0.99] disabled:cursor-wait disabled:bg-[#fca311]/70"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>{submitting ? "Sending Code…" : "Continue"}</span>
                    </button>
                  </form>

                  <div className="mt-6 text-center">
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-1.5 text-xs text-gray-200 hover:text-white transition-colors font-medium"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Back to Log In
                    </Link>
                  </div>
                </div>
              )}

              {/* STEP 2: VERIFICATION */}
              {step === "otp" && (
                <div>
                  <h1 className="text-3xl font-extrabold text-white text-center tracking-wide mb-2">
                    Verification
                  </h1>
                  <p className="text-gray-200 text-xs text-center mb-8 font-medium opacity-90 leading-relaxed max-w-xs mx-auto">
                    Enter your 4 digits code that you received on your email.
                  </p>

                  <form onSubmit={handleOtpSubmit}>
                    {/* 4 OTP Digits Input Boxes */}
                    <div className="grid grid-cols-4 gap-3 mb-6">
                      {otp.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={otpInputRefs[idx]}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          onPaste={idx === 0 ? handleOtpPaste : undefined}
                          className="w-full h-14 bg-slate-900/40 border border-white/30 text-white font-bold text-center text-xl rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-transparent shadow-inner transition-all"
                        />
                      ))}
                    </div>

                    {/* Expiry Timer */}
                    <div className="text-center text-xs font-semibold text-gray-200 mb-6">
                      Expires in{" "}
                      <span className="text-[#f87171] font-bold">{formatTimer(timeLeft)}</span>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#fca311] py-3.5 text-sm font-bold tracking-wide text-gray-900 shadow-lg transition duration-200 hover:bg-[#e8950c] active:scale-[0.99] disabled:cursor-wait disabled:bg-[#fca311]/70"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>{submitting ? "Verifying…" : "Continue"}</span>
                    </button>
                  </form>

                  {/* Resend option */}
                  <p className="text-center text-xs text-gray-200 font-medium mt-6">
                    If you didn&apos;t receive a code!{" "}
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={submitting}
                      className="text-amber-400 font-bold hover:underline focus:outline-none"
                    >
                      Resend
                    </button>
                  </p>
                </div>
              )}

              {/* STEP 3: NEW PASSWORD */}
              {step === "new_password" && (
                <div>
                  <h1 className="text-3xl font-extrabold text-white text-center tracking-wide mb-2">
                    New Password
                  </h1>
                  <p className="text-gray-200 text-xs text-center mb-8 font-medium opacity-90 leading-relaxed max-w-xs mx-auto">
                    Set the new password for your account so you can login and access all featuress.
                  </p>

                  <form onSubmit={handlePasswordSubmit} className="space-y-5">
                    {/* Enter New Password */}
                    <div>
                      <label className="block text-white text-xs font-semibold mb-2 tracking-wide">
                        Enter New Password
                      </label>
                      <div className="relative flex items-center">
                        <input
                          type={showNewPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Enter Password"
                          required
                          minLength={8}
                          className="w-full bg-white text-gray-800 placeholder-gray-400 text-xs px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 pr-11 shadow-sm font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3.5 text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                        >
                          {showNewPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Confirm New Password */}
                    <div>
                      <label className="block text-white text-xs font-semibold mb-2 tracking-wide">
                        Confirm New Password
                      </label>
                      <div className="relative flex items-center">
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Enter Password"
                          required
                          minLength={8}
                          className="w-full bg-white text-gray-800 placeholder-gray-400 text-xs px-4 py-3.5 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 pr-11 shadow-sm font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3.5 text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#fca311] py-3.5 text-sm font-bold tracking-wide text-gray-900 shadow-lg transition duration-200 hover:bg-[#e8950c] active:scale-[0.99] disabled:cursor-wait disabled:bg-[#fca311]/70"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>{submitting ? "Updating…" : "Update New Password"}</span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
