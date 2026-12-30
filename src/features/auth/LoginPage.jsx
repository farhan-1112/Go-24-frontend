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
  ArrowRight,
  Radar,
  ShieldCheck,
  Camera,
  UserPlus,
  ExternalLink,
} from "lucide-react";

import { Alert } from "../../components/ui/Alert";
import { CaptchaWidget } from "../../components/auth/CaptchaWidget";
import { useCountdown } from "../../hooks/useCountdown";
import { useAuth } from "../../hooks/useAuth";
import { HERO_IMAGE_SRC } from "../../assets/landing/LandingMedia";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export function LoginPage() {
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
    resolver: zodResolver(loginSchema),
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
      await loginUser({
        email: data.email,
        password: data.password,
        role: "citizen",
        captcha_token: captchaToken || undefined,
      });

      const fromPath = location.state?.from?.pathname || "";
      const redirectPath = fromPath.startsWith("/citizen") ? fromPath : "/citizen/dashboard";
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
      {/* Soft ambient glass backdrop glows */}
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
        className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-landing-brand-soft/75 blur-3xl pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-emerald-200/40 blur-3xl pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-[980px] rounded-3xl overflow-hidden bg-white/80 backdrop-blur-xl border border-white/95 shadow-[0_24px_64px_rgba(15,42,92,0.16)] grid grid-cols-1 md:grid-cols-12">
        {/* Left Navy + Glass Highlights + Golden-Hour Mysuru Palace Panel */}
        <div className="md:col-span-5 relative bg-[#0A2C5A] text-white flex flex-col justify-between overflow-hidden min-h-[460px] md:min-h-[590px]">
          {/* Bottom golden-hour Mysuru Palace image blended smoothly upwards into deep navy */}
          {HERO_IMAGE_SRC && (
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[56%] pointer-events-none select-none"
            >
              <img
                src={HERO_IMAGE_SRC}
                alt=""
                className="w-full h-full object-cover object-[center_40%]"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0A2C5A] via-[#0A2C5A]/80 via-35% to-transparent" />
              <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0A2C5A]/60 to-transparent" />
            </div>
          )}

          {/* Foreground Top Pill, Title & 3 Glassmorphic Highlight Cards */}
          <div className="relative z-10 p-6 sm:p-7 pb-48 sm:pb-52 flex flex-col gap-3.5">
            <div className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-emerald-50/95 backdrop-blur-md text-emerald-900 shadow-xs border border-white/60">
              <ShieldCheck className="w-3.5 h-3.5 text-landing-green shrink-0" aria-hidden="true" />
              <span className="font-display text-[11px] font-bold uppercase tracking-wider">
                {t("auth.portal_badge", "CIVIC ACCESS PORTAL")}
              </span>
            </div>

            <div>
              <h2 className="font-display text-2xl sm:text-[1.65rem] font-extrabold text-white tracking-tight leading-tight">
                <Trans
                  i18nKey="auth.welcome_back_rich"
                  components={{ highlight: <span className="text-emerald-400" /> }}
                />
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 mt-1.5 leading-snug">
                {t("auth.mcc_official_system")}
              </p>
            </div>

            <div className="mt-2 flex flex-col gap-2.5">
              <div className="flex items-start gap-3 bg-white/12 backdrop-blur-md border border-white/20 p-3 rounded-xl shadow-xs">
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-lg bg-blue-500/30 border border-blue-300/30 text-blue-100 flex items-center justify-center shrink-0"
                >
                  <Radar className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-white leading-snug">
                    {t("auth.trust_point1_title")}
                  </p>
                  <p className="text-xs text-slate-200/90 mt-0.5 leading-relaxed">
                    {t("auth.trust_point1_desc")}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/12 backdrop-blur-md border border-white/20 p-3 rounded-xl shadow-xs">
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-lg bg-emerald-500/30 border border-emerald-300/30 text-emerald-100 flex items-center justify-center shrink-0"
                >
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-white leading-snug">
                    {t("auth.trust_point2_title")}
                  </p>
                  <p className="text-xs text-slate-200/90 mt-0.5 leading-relaxed">
                    {t("auth.trust_point2_desc")}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/12 backdrop-blur-md border border-white/20 p-3 rounded-xl shadow-xs">
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-lg bg-indigo-400/30 border border-indigo-200/30 text-indigo-100 flex items-center justify-center shrink-0"
                >
                  <Camera className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-white leading-snug">
                    {t("auth.trust_point3_title")}
                  </p>
                  <p className="text-xs text-slate-200/90 mt-0.5 leading-relaxed">
                    {t("auth.trust_point3_desc")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom-right uplifting civic pill over palace sky */}
          <div className="relative z-10 px-5 pb-4 flex justify-end pointer-events-none">
            <p className="text-xs sm:text-sm font-semibold text-white drop-shadow-[0_2px_6px_rgba(10,44,90,0.85)] bg-landing-navy/45 backdrop-blur-sm border border-white/25 rounded-full px-3 py-1">
              {t("auth.tagline_handwritten")}
            </p>
          </div>
        </div>

        {/* Right Frosted White Glass Sign-In Form Card */}
        <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center bg-white/92 backdrop-blur-xl">
          <div className="mb-6">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-landing-navy tracking-tight">
              {t("auth.citizen_login_title")}
            </h1>
            <p className="text-sm text-landing-muted mt-1 leading-relaxed">
              {t("auth.citizen_login_subtitle")}
            </p>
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
                  placeholder={t("auth.email_placeholder")}
                  disabled={isLockedOut}
                  className={`w-full pl-10 pr-3.5 h-11 rounded-xl bg-white/85 backdrop-blur-sm border text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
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
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="font-display text-xs font-bold text-landing-navy"
                >
                  {t("auth.password")} <span className="text-red-500">*</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-landing-brand hover:underline"
                >
                  {t("auth.forgot_password")}
                </Link>
              </div>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 z-10 absolute left-3.5 text-slate-500 pointer-events-none" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("auth.password_placeholder")}
                  disabled={isLockedOut}
                  className={`w-full pl-10 pr-11 h-11 rounded-xl bg-white/85 backdrop-blur-sm border text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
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
              {errors.password?.message && (
                <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>
              )}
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

            {/* Submit Button */}
            <div className="pt-1">
              <button
                type="submit"
                disabled={isLockedOut || isSubmitting}
                className="w-full min-h-[46px] px-5 py-2.5 flex items-center justify-center gap-2 font-display text-sm sm:text-base font-semibold text-white bg-landing-green hover:bg-landing-green-hover disabled:opacity-60 disabled:cursor-not-allowed rounded-xl shadow-landing-btn transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-landing-green"
              >
                <span>
                  {isLockedOut
                    ? t("auth.lockout_warning", { seconds: lockoutSeconds })
                    : t("auth.submit_login")}
                </span>
                {!isLockedOut && !isSubmitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </div>
          </form>

          {/* OR Divider + Alternate Navigation */}
          <div className="mt-5 space-y-3 text-center">
            <div className="flex items-center gap-3" aria-hidden="true">
              <div className="flex-1 h-px bg-slate-200/80" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {t("auth.or_divider")}
              </span>
              <div className="flex-1 h-px bg-slate-200/80" />
            </div>

            <div className="bg-landing-brand-soft/55 backdrop-blur-sm border border-blue-200/75 px-4 py-3 rounded-xl text-xs sm:text-sm text-landing-navy flex flex-wrap items-center justify-center gap-1.5">
              <UserPlus className="w-4 h-4 text-landing-brand shrink-0" aria-hidden="true" />
              <span>{t("auth.dont_have_account")}</span>
              <Link
                to="/register"
                className="font-display font-bold text-landing-brand hover:underline inline-flex items-center gap-1"
              >
                <span>{t("auth.register_link")}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="text-xs sm:text-sm text-slate-600 pt-1">
              <span>{t("auth.officer_switch")} </span>
              <Link
                to="/officer/login"
                className="font-semibold text-landing-green hover:underline"
              >
                {t("auth.officer_switch_btn")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
