import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Trans, useTranslation } from "react-i18next";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  Clock,
  Users,
  ArrowRight,
} from "lucide-react";

import { Alert } from "../../components/ui/Alert";
import { CaptchaWidget } from "../../components/auth/CaptchaWidget";
import { useCountdown } from "../../hooks/useCountdown";
import { useAuth } from "../../hooks/useAuth";
import { HERO_IMAGE_SRC } from "../../assets/landing/LandingMedia";

const officerLoginSchema = z.object({
  email: z.string().email("Please enter a valid municipal officer email"),
  password: z.string().min(1, "Password is required"),
});

function OfficerAvatarEmblem() {
  return (
    <div
      aria-hidden="true"
      className="w-16 h-16 rounded-full bg-gradient-to-br from-emerald-100 via-emerald-50 to-teal-100 border border-emerald-200/90 shadow-xs flex items-center justify-center shrink-0 text-landing-green"
    >
      <svg viewBox="0 0 40 40" fill="none" className="w-9 h-9">
        <path
          d="M12 13.5L20 10.5L28 13.5L26.5 16.5H13.5L12 13.5Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="19.5" r="4.5" stroke="currentColor" strokeWidth="2" />
        <path
          d="M11 31.5C11.8 27 15.4 25 20 25C24.6 25 28.2 27 29 31.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M18.2 25.5L20 29L21.8 25.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function OfficerLoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { loginUser } = useAuth();

  const [serverError, setServerError] = useState(null);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaError, setCaptchaError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const { seconds: lockoutSeconds, isActive: isLockedOut, startCountdown } = useCountdown(0);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(officerLoginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data) => {
    setServerError(null);
    if (!captchaToken) {
      setCaptchaError(
        t("auth.captcha_required", "Please complete the human verification check before signing in.")
      );
      return;
    }
    setCaptchaError(null);
    try {
      const loggedInUser = await loginUser({
        email: data.email,
        password: data.password,
        role: "officer",
        captcha_token: captchaToken || undefined,
      });

      const fromPath = location.state?.from?.pathname || "";
      const isAllowedRedirect =
        loggedInUser?.role === "admin"
          ? fromPath.startsWith("/admin") || fromPath.startsWith("/officer")
          : fromPath.startsWith("/officer") || fromPath.startsWith("/admin/clusters");
      const fallback = loggedInUser?.role === "admin" ? "/admin/dashboard" : "/officer/dashboard";
      const redirectPath = isAllowedRedirect ? fromPath : fallback;
      navigate(redirectPath, { replace: true });
    } catch (err) {
      if (err.status === 429 || err.code === "RATE_LIMIT_EXCEEDED") {
        const cooldown = err.retryAfter || 60;
        startCountdown(cooldown);
        setServerError(t("auth.lockout_warning", { seconds: cooldown }));
        return;
      }

      const errCode = err.code || "INVALID_CREDENTIALS";
      setServerError(t(`errors.${errCode}`, { defaultValue: err.message }));
    }
  };

  return (
    <main className="relative flex-1 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#DCEBFA] via-[#EEF5FC] to-[#E6F1FC] px-4 py-8 sm:py-12">
      {/* Soft ambient blurred palace backdrop */}
      {HERO_IMAGE_SRC && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          <img
            src={HERO_IMAGE_SRC}
            alt=""
            className="w-full h-full object-cover object-center scale-110 blur-2xl opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-white/75 via-[#EEF5FC]/70 to-[#DCEBFA]/85" />
        </div>
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sky-200/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-emerald-200/40 blur-3xl"
      />

      {/* Decorative bottom wave accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-tr from-[#0A2C5A]/15 via-emerald-200/25 to-transparent blur-2xl"
      />

      {/* Centered Frosted Glass Split Card */}
      <div className="relative z-10 w-full max-w-[960px] rounded-3xl overflow-hidden bg-white/85 backdrop-blur-xl border border-white/95 shadow-[0_24px_64px_rgba(15,42,92,0.16)] grid grid-cols-1 md:grid-cols-12">
        {/* Left Navy + Golden-Hour Mysuru Palace Panel */}
        <div className="md:col-span-5 relative bg-[#0A2C5A] text-white flex flex-col justify-between overflow-hidden min-h-[430px] md:min-h-[580px]">
          {HERO_IMAGE_SRC && (
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-[24%] bottom-0 pointer-events-none select-none"
            >
              <img
                src={HERO_IMAGE_SRC}
                alt=""
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0A2C5A] via-[#0A2C5A]/45 via-30% to-[#0A2C5A]/80" />
            </div>
          )}

          {/* Top Header */}
          <div className="relative z-10 p-6 sm:p-8 space-y-3">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[11px] font-display font-bold tracking-wide text-emerald-300">
              Mysuru City Corporation
            </span>

            <h2 className="font-display text-3xl sm:text-[2rem] font-extrabold text-white leading-[1.12] tracking-tight">
              <Trans
                i18nKey="auth.officer_hero_title_rich"
                components={{ highlight: <span className="block text-emerald-400" /> }}
                defaults="Municipal Officer <highlight>Login</highlight>"
              />
            </h2>

            <p className="text-sm text-sky-100/95 leading-relaxed max-w-xs">
              {t(
                "auth.officer_hero_subtitle",
                "Manage, verify and resolve citizen grievances across Mysuru."
              )}
            </p>
          </div>

          {/* Bottom 3-Pillar Frosted Governance Strip */}
          <div className="relative z-10 mt-auto">
            <div className="mx-4 mb-4 rounded-2xl bg-[#0A2C5A]/70 backdrop-blur-md border border-white/20 px-3 py-3.5 grid grid-cols-3 divide-x divide-white/20 text-center">
              <div className="px-2 flex flex-col items-center gap-1.5">
                <div className="w-8 h-8 rounded-full bg-white/10 border border-white/25 flex items-center justify-center text-sky-200">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                </div>
                <span className="text-[11px] font-display font-semibold text-white leading-tight">
                  {t("auth.officer_pillar_1", "Transparent Process")}
                </span>
              </div>

              <div className="px-2 flex flex-col items-center gap-1.5">
                <div className="w-8 h-8 rounded-full bg-white/10 border border-white/25 flex items-center justify-center text-emerald-300">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                </div>
                <span className="text-[11px] font-display font-semibold text-white leading-tight">
                  {t("auth.officer_pillar_2", "Timely Resolution")}
                </span>
              </div>

              <div className="px-2 flex flex-col items-center gap-1.5">
                <div className="w-8 h-8 rounded-full bg-white/10 border border-white/25 flex items-center justify-center text-sky-200">
                  <Users className="w-4 h-4" aria-hidden="true" />
                </div>
                <span className="text-[11px] font-display font-semibold text-white leading-tight">
                  {t("auth.officer_pillar_3", "Better Mysuru")}
                </span>
              </div>
            </div>

            <div className="h-2 bg-gradient-to-r from-emerald-400 via-teal-400 to-[#0D3873]" />
          </div>
        </div>

        {/* Right Frosted White Glass Form Card */}
        <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center bg-white/92 backdrop-blur-xl">
          {/* Header with circular officer emblem */}
          <div className="flex items-center gap-4 mb-6">
            <OfficerAvatarEmblem />
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-[1.75rem] font-extrabold text-landing-navy leading-tight tracking-tight">
                {t("auth.officer_login_title", "Municipal Officer Sign In")}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-snug">
                {t(
                  "auth.officer_login_subtitle",
                  "Restricted to authorized Mysuru City Corporation officers"
                )}
              </p>
            </div>
          </div>

          {serverError && (
            <div className="mb-4">
              <Alert variant="error">{serverError}</Alert>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="block font-display text-xs font-bold text-landing-navy mb-1.5"
              >
                {t("auth.email")} <span className="text-red-500">*</span>
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 z-10 absolute left-3.5 text-slate-500 pointer-events-none" />
                <input
                  id="email"
                  type="email"
                  placeholder={t("auth.officer_email_placeholder", "officer@mysurucity.gov.in")}
                  disabled={isLockedOut}
                  className={`w-full pl-10 pr-3.5 h-11 rounded-xl bg-white border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                    errors.email
                      ? "border-red-400 focus:ring-red-500/30"
                      : "border-slate-200/90 focus:border-landing-green focus:ring-landing-green/25"
                  }`}
                  {...register("email")}
                />
              </div>
              {errors.email?.message && (
                <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block font-display text-xs font-bold text-landing-navy mb-1.5"
              >
                {t("auth.password")} <span className="text-red-500">*</span>
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 z-10 absolute left-3.5 text-slate-500 pointer-events-none" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("auth.password_placeholder")}
                  disabled={isLockedOut}
                  className={`w-full pl-10 pr-11 h-11 rounded-xl bg-white border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                    errors.password
                      ? "border-red-400 focus:ring-red-500/30"
                      : "border-slate-200/90 focus:border-landing-green focus:ring-landing-green/25"
                  }`}
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide entered characters" : "Reveal entered characters"}
                  className="absolute right-1.5 w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:text-landing-navy hover:bg-slate-100/70 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex items-center justify-between mt-1.5">
                {errors.password?.message ? (
                  <p className="text-xs text-red-600">{errors.password.message}</p>
                ) : (
                  <span />
                )}
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-landing-green hover:underline"
                >
                  {t("auth.forgot_password")}
                </Link>
              </div>
            </div>

            {/* Captcha Verification */}
            <div>
              <CaptchaWidget
                onVerify={(tok) => {
                  setCaptchaToken(tok);
                  if (tok) setCaptchaError(null);
                }}
                hasError={Boolean(captchaError)}
              />
              {captchaError && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {captchaError}
                </p>
              )}
            </div>

            {/* Dark Navy Submit Button */}
            <div className="pt-1">
              <button
                type="submit"
                disabled={isLockedOut || isSubmitting}
                className="w-full min-h-[48px] px-5 py-2.5 flex items-center justify-center gap-2 font-display text-sm sm:text-base font-semibold text-white bg-[#0A2C5A] hover:bg-[#0D3873] disabled:opacity-60 disabled:cursor-not-allowed rounded-xl shadow-[0_10px_24px_rgba(10,44,90,0.22)] transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0A2C5A]"
              >
                {!isLockedOut && !isSubmitting && <LogIn className="w-4 h-4" />}
                <span>
                  {isLockedOut
                    ? t("auth.lockout_warning", { seconds: lockoutSeconds })
                    : t("auth.submit_login")}
                </span>
              </button>
            </div>
          </form>

          {/* OR Divider + Citizen Switch Link */}
          <div className="mt-5 space-y-3 text-center">
            <div className="flex items-center gap-3" aria-hidden="true">
              <div className="flex-1 h-px bg-slate-200/80" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {t("auth.or_divider")}
              </span>
              <div className="flex-1 h-px bg-slate-200/80" />
            </div>

            <div className="text-xs sm:text-sm text-slate-600">
              <span>{t("auth.citizen_switch", "Looking for citizen sign in?")} </span>
              <Link
                to="/login"
                className="inline-flex items-center gap-1 font-display font-bold text-landing-green hover:underline"
              >
                <span>{t("auth.citizen_switch_btn", "Citizen Sign In")}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
