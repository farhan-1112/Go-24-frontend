import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Trans, useTranslation } from "react-i18next";
import {
  UserPlus,
  User,
  Mail,
  Lock,
  MapPin,
  Building2,
  Eye,
  EyeOff,
  ArrowRight,
  ExternalLink,
  MailCheck,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Megaphone,
  BarChart3,
  Users,
} from "lucide-react";

import { Checkbox } from "../../components/ui/Checkbox";
import { Alert } from "../../components/ui/Alert";
import { Input } from "../../components/ui/Input";
import { PasswordStrength } from "../../components/auth/PasswordStrength";
import { useCountdown } from "../../hooks/useCountdown";
import { registerCitizen, resendSignupOtp, verifySignupOtp } from "../../api/auth";
import { HERO_IMAGE_SRC } from "../../assets/landing/LandingMedia";

const registerSchema = z.object({
  full_name: z.string().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Requires an uppercase letter")
    .regex(/[a-z]/, "Requires a lowercase letter")
    .regex(/[0-9]/, "Requires a number")
    .regex(/[@$!%*?&#]/, "Requires a special character (@$!%*?&#)"),
  gender: z.enum(["male", "female", "other", "prefer_not_to_say", ""]).optional(),
  address: z.string().min(5, "Address must be at least 5 characters").max(300),
  pincode: z
    .string()
    .regex(/^\d{6}$/, "Pincode must be exactly 6 digits")
    .refine((val) => val.startsWith("570"), "Pincode must be in Mysuru (starts with 570)"),
  language: z.enum(["en", "kn"]),
  consent: z.literal(true, {
    errorMap: () => ({ message: "You must agree to the privacy policy" }),
  }),
});

export function RegisterPage() {
  const { t, i18n } = useTranslation();
  const [serverError, setServerError] = useState(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      gender: "",
      address: "",
      pincode: "",
      language: i18n.language?.startsWith("kn") ? "kn" : "en",
      consent: false,
    },
  });

  const watchedPassword = watch("password");
  const watchedPincode = watch("pincode") || "";
  const watchedLanguage = watch("language") || "en";
  const watchedEmail = watch("email") || "";

  const isMysuruPincodeValid = /^5700(0[1-9]|[12]\d|30)$/.test(watchedPincode);

  const [signupOtp, setSignupOtp] = useState("");
  const [otpSubmitting, setOtpSubmitting] = useState(false);
  const [otpError, setOtpError] = useState(null);
  const [otpInfo, setOtpInfo] = useState(null);
  const [otpVerified, setOtpVerified] = useState(false);
  const {
    seconds: secondsLeft,
    isActive: isCooldownActive,
    startCountdown,
  } = useCountdown(0);

  const onSubmit = async (data) => {
    setServerError(null);
    try {
      const payload = {
        full_name: data.full_name,
        email: data.email,
        password: data.password,
        address: data.address,
        pincode: data.pincode,
        language: data.language,
        consent: true,
      };
      if (data.gender) {
        payload.gender = data.gender;
      }

      await registerCitizen(payload);
      setSubmittedEmail(data.email);
      setSignupOtp("");
      setOtpError(null);
      setOtpInfo(null);
      setOtpVerified(false);
      startCountdown(60);
      setIsSuccess(true);
    } catch (err) {
      const errCode = err.code || "UNEXPECTED_ERROR";
      const message = t(`errors.${errCode}`, { defaultValue: err.message });
      setServerError(message);
    }
  };

  const handleVerifySignupOtp = async (e) => {
    e.preventDefault();
    const cleaned = signupOtp.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setOtpError(t("auth.signup_otp_invalid", "Please enter the 6-digit OTP sent to your email."));
      return;
    }
    setOtpSubmitting(true);
    setOtpError(null);
    setOtpInfo(null);
    try {
      await verifySignupOtp({ email: submittedEmail, otp: cleaned });
      setOtpVerified(true);
    } catch (err) {
      const errCode = err.code || "INVALID_OTP";
      setOtpError(t(`errors.${errCode}`, { defaultValue: err.message }));
    } finally {
      setOtpSubmitting(false);
    }
  };

  const handleResendSignupOtp = async () => {
    setOtpError(null);
    setOtpInfo(null);
    try {
      await resendSignupOtp(submittedEmail);
      setOtpInfo(t("auth.otp_sent_alert"));
      startCountdown(60);
    } catch (err) {
      const errCode = err.code || "UNEXPECTED_ERROR";
      setOtpError(t(`errors.${errCode}`, { defaultValue: err.message }));
    }
  };

  if (isSuccess) {
    if (otpVerified) {
      return (
        <main className="relative flex-1 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#DCEBFA] via-[#EEF5FC] to-[#E6F1FC] px-4 py-12">
          <div className="relative z-10 max-w-md w-full bg-white/85 backdrop-blur-xl p-8 rounded-3xl border border-white/95 shadow-[0_24px_64px_rgba(15,42,92,0.14)] text-center space-y-5">
            <div className="w-14 h-14 bg-emerald-100 text-landing-green rounded-2xl flex items-center justify-center mx-auto border border-emerald-200">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-extrabold text-landing-navy">
                {t("auth.verify_success_title")}
              </h1>
              <p className="text-sm text-landing-muted leading-relaxed">
                {t("auth.verify_success_desc")}
              </p>
            </div>
            <div className="pt-2">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 w-full min-h-[46px] px-5 py-3 text-sm sm:text-base font-semibold text-white bg-landing-green hover:bg-landing-green-hover rounded-xl shadow-landing-btn transition-all"
              >
                <span>{t("auth.proceed_to_login")}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </main>
      );
    }

    return (
      <main className="relative flex-1 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#DCEBFA] via-[#EEF5FC] to-[#E6F1FC] px-4 py-12">
        <div className="relative z-10 max-w-md w-full bg-white/85 backdrop-blur-xl p-8 rounded-3xl border border-white/95 shadow-[0_24px_64px_rgba(15,42,92,0.14)] text-center space-y-5">
          <div className="w-14 h-14 bg-emerald-100 text-landing-green rounded-2xl flex items-center justify-center mx-auto border border-emerald-200">
            <MailCheck className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-extrabold text-landing-navy">
              {t("auth.verify_otp_title", "Verify Your Email")}
            </h1>
            <p className="text-sm text-landing-muted leading-relaxed">
              {t("auth.signup_otp_sent_desc", "Enter the 6-digit OTP sent to")}{" "}
              <span className="font-mono font-semibold text-landing-brand">{submittedEmail}</span>
              {" "}
              {t("auth.signup_otp_or_link", "or click the verification link in your inbox.")}
            </p>
          </div>

          {otpInfo && <Alert variant="info" className="text-left">{otpInfo}</Alert>}
          {otpError && <Alert variant="error" className="text-left">{otpError}</Alert>}

          <form onSubmit={handleVerifySignupOtp} className="space-y-4 text-left" noValidate>
            <div>
              <label htmlFor="signup-otp" className="block text-xs font-semibold text-landing-navy mb-1.5">
                {t("auth.otp_label")}
              </label>
              <Input
                id="signup-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={signupOtp}
                onChange={(e) => setSignupOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder={t("auth.otp_placeholder")}
                className="tracking-widest font-mono text-center text-lg"
              />
            </div>

            <button
              type="submit"
              disabled={otpSubmitting}
              className="inline-flex items-center justify-center gap-2 w-full min-h-[46px] px-5 py-3 text-sm sm:text-base font-semibold text-white bg-landing-green hover:bg-landing-green-hover disabled:opacity-60 rounded-xl shadow-landing-btn transition-all"
            >
              <span>
                {otpSubmitting
                  ? t("common.loading", "Verifying...")
                  : t("auth.verify_otp_btn", "Verify OTP")}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                type="button"
                disabled={isCooldownActive}
                onClick={handleResendSignupOtp}
                className="font-semibold text-landing-brand hover:underline disabled:text-slate-400 disabled:no-underline"
              >
                {isCooldownActive
                  ? t("auth.resend_countdown", { seconds: secondsLeft })
                  : t("auth.resend_otp")}
              </button>
              <Link to="/login" className="font-semibold text-slate-600 hover:text-landing-navy">
                {t("auth.proceed_to_login")}
              </Link>
            </div>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="relative flex-1 flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#DCEBFA] via-[#EEF5FC] to-[#E6F1FC] px-4 py-7 sm:py-10">
      {/* Subtle atmospheric palace wash behind glass panels */}
      {HERO_IMAGE_SRC && (
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
          <img
            src={HERO_IMAGE_SRC}
            alt=""
            className="w-full h-full object-cover object-center scale-110 blur-2xl opacity-15"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-white/75 via-[#EEF5FC]/75 to-[#DCEBFA]/85" />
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

      <div className="relative z-10 w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Navy + Glass Highlights + Mysuru Palace Panel (3 cols) */}
        <aside className="lg:col-span-3 relative rounded-3xl overflow-hidden bg-[#0A2C5A] text-white border border-white/25 shadow-[0_20px_50px_rgba(15,42,92,0.18)] flex flex-col justify-between min-h-[380px] lg:min-h-full">
          {/* Illuminated Mysuru Palace rising cleanly along the bottom edge */}
          {HERO_IMAGE_SRC && (
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[44%] pointer-events-none select-none"
            >
              <img
                src={HERO_IMAGE_SRC}
                alt=""
                className="w-full h-full object-cover object-[center_45%]"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#0A2C5A] via-[#0A2C5A]/85 via-38% to-transparent" />
            </div>
          )}

          <div className="relative z-10 p-6 sm:p-7 pb-44 lg:pb-52 flex flex-col gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-[1.6rem] font-extrabold text-white tracking-tight leading-tight">
                <Trans
                  i18nKey="auth.reg_headline_rich"
                  components={{ highlight: <span className="text-emerald-400" /> }}
                />
              </h2>
              <p className="text-xs sm:text-sm text-slate-200/95 mt-2.5 leading-relaxed">
                {t("auth.reg_side_subtitle")}
              </p>
            </div>

            <div className="mt-2 flex flex-col gap-3.5">
              <div className="flex items-start gap-3">
                <div
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-emerald-300 flex items-center justify-center shrink-0"
                >
                  <Megaphone className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-white leading-snug">
                    {t("auth.reg_side_1_title")}
                  </p>
                  <p className="text-xs text-slate-200/90 mt-0.5 leading-snug">
                    {t("auth.reg_side_1_desc")}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-sky-300 flex items-center justify-center shrink-0"
                >
                  <BarChart3 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-white leading-snug">
                    {t("auth.reg_side_2_title")}
                  </p>
                  <p className="text-xs text-slate-200/90 mt-0.5 leading-snug">
                    {t("auth.reg_side_2_desc")}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-blue-200 flex items-center justify-center shrink-0"
                >
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-white leading-snug">
                    {t("auth.reg_side_3_title")}
                  </p>
                  <p className="text-xs text-slate-200/90 mt-0.5 leading-snug">
                    {t("auth.reg_side_3_desc")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Center Main Registration Glass Card (6 cols) */}
        <section className="lg:col-span-6 rounded-3xl bg-white/90 backdrop-blur-xl border border-white/95 shadow-[0_20px_56px_rgba(15,42,92,0.12)] p-6 sm:p-8 flex flex-col gap-5">
          {/* Header Block with Circular Green User Badge */}
          <div className="flex items-start gap-3.5">
            <div
              aria-hidden="true"
              className="w-12 h-12 rounded-full bg-landing-green text-white shadow-landing-btn flex items-center justify-center shrink-0 mt-0.5"
            >
              <UserPlus className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-[1.75rem] font-extrabold text-landing-navy tracking-tight leading-tight">
                {t("auth.register_title")}
              </h1>
              <p className="text-xs sm:text-sm text-landing-muted mt-1 leading-snug">
                {t("auth.register_subtitle")}
              </p>
            </div>
          </div>

          {serverError && <Alert variant="error">{serverError}</Alert>}

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Name */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="full_name"
                  className="font-display text-xs font-bold text-landing-navy"
                >
                  {t("auth.full_name")} <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 z-10 absolute left-3.5 text-slate-500 pointer-events-none" />
                  <input
                    id="full_name"
                    type="text"
                    placeholder={t("auth.full_name_placeholder")}
                    className={`w-full h-11 bg-white/85 backdrop-blur-sm border pl-10 pr-3.5 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                      errors.full_name
                        ? "border-red-400 focus:ring-red-500/30"
                        : "border-slate-200/90 focus:border-landing-green focus:ring-landing-green/25"
                    }`}
                    {...register("full_name")}
                  />
                </div>
                {errors.full_name?.message && (
                  <p className="text-xs text-red-600">{errors.full_name.message}</p>
                )}
              </div>

              {/* Email Address */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="email"
                  className="font-display text-xs font-bold text-landing-navy"
                >
                  {t("auth.email")} <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 z-10 absolute left-3.5 text-slate-500 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    placeholder={t("auth.email_placeholder")}
                    className={`w-full h-11 bg-white/85 backdrop-blur-sm border pl-10 pr-3.5 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                      errors.email
                        ? "border-red-400 focus:ring-red-500/30"
                        : "border-slate-200/90 focus:border-landing-green focus:ring-landing-green/25"
                    }`}
                    {...register("email")}
                  />
                </div>
                {errors.email?.message && (
                  <p className="text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              {/* Gender (Optional) */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="gender"
                  className="font-display text-xs font-bold text-landing-navy"
                >
                  {t("auth.gender")}{" "}
                  <span className="font-normal text-slate-500">{t("auth.gender_optional")}</span>
                </label>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 z-10 absolute left-3.5 text-slate-500 pointer-events-none" />
                  <select
                    id="gender"
                    className="w-full h-11 bg-white/85 backdrop-blur-sm border border-slate-200/90 pl-10 pr-3.5 rounded-xl text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:border-landing-green focus:ring-landing-green/25 transition-all"
                    {...register("gender")}
                  >
                    <option value="">{t("auth.gender_select")}</option>
                    <option value="male">{t("auth.gender_male")}</option>
                    <option value="female">{t("auth.gender_female")}</option>
                    <option value="other">{t("auth.gender_other")}</option>
                    <option value="prefer_not_to_say">{t("auth.gender_prefer_not")}</option>
                  </select>
                </div>
                {errors.gender?.message && (
                  <p className="text-xs text-red-600">{errors.gender.message}</p>
                )}
              </div>

              {/* Preferred Language Segmented Pill Toggle */}
              <div className="flex flex-col gap-1.5">
                <span className="font-display text-xs font-bold text-landing-navy">
                  {t("auth.pref_language")} <span className="text-red-500">*</span>
                </span>
                <div
                  role="radiogroup"
                  aria-label={t("auth.pref_language")}
                  className="grid grid-cols-2 h-11 p-1 bg-slate-100/80 border border-slate-200/90 rounded-xl select-none"
                >
                  <button
                    type="button"
                    onClick={() => setValue("language", "en", { shouldValidate: true })}
                    className={`rounded-lg text-xs sm:text-sm font-display font-semibold transition-all ${
                      watchedLanguage === "en"
                        ? "bg-emerald-50 border border-emerald-300/80 text-landing-green shadow-2xs"
                        : "text-slate-600 hover:text-landing-navy"
                    }`}
                    aria-pressed={watchedLanguage === "en"}
                  >
                    {t("auth.lang_en")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setValue("language", "kn", { shouldValidate: true })}
                    className={`rounded-lg text-xs sm:text-sm font-display font-semibold transition-all truncate px-1 ${
                      watchedLanguage === "kn"
                        ? "bg-emerald-50 border border-emerald-300/80 text-landing-green shadow-2xs"
                        : "text-slate-600 hover:text-landing-navy"
                    }`}
                    aria-pressed={watchedLanguage === "kn"}
                  >
                    {t("auth.lang_kn")}
                  </button>
                </div>
                <input type="hidden" {...register("language")} />
              </div>

              {/* Street Address / Landmark */}
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label
                  htmlFor="address"
                  className="font-display text-xs font-bold text-landing-navy"
                >
                  {t("auth.address")} <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <MapPin className="w-4 h-4 z-10 absolute left-3.5 text-slate-500 pointer-events-none" />
                  <input
                    id="address"
                    type="text"
                    placeholder={t("auth.address_placeholder")}
                    className={`w-full h-11 bg-white/85 backdrop-blur-sm border pl-10 pr-3.5 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                      errors.address
                        ? "border-red-400 focus:ring-red-500/30"
                        : "border-slate-200/90 focus:border-landing-green focus:ring-landing-green/25"
                    }`}
                    {...register("address")}
                  />
                </div>
                {errors.address?.message && (
                  <p className="text-xs text-red-600">{errors.address.message}</p>
                )}
              </div>

              {/* City (Fixed) & Pincode */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="city" className="font-display text-xs font-bold text-landing-navy">
                  {t("auth.city")}
                </label>
                <div className="relative flex items-center">
                  <Building2 className="w-4 h-4 z-10 absolute left-3.5 text-slate-500 pointer-events-none" />
                  <input
                    id="city"
                    value={t("auth.city_fixed")}
                    readOnly
                    disabled
                    className="w-full h-11 bg-slate-100/90 border border-slate-200/90 pl-10 pr-3.5 rounded-xl text-sm text-slate-600 cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="pincode"
                  className="font-display text-xs font-bold text-landing-navy"
                >
                  {t("auth.pincode")} <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <MapPin
                    className={`w-4 h-4 z-10 absolute left-3.5 pointer-events-none ${
                      isMysuruPincodeValid ? "text-landing-green" : "text-slate-500"
                    }`}
                  />
                  <input
                    id="pincode"
                    type="text"
                    maxLength={6}
                    placeholder={t("auth.pincode_placeholder")}
                    className={`w-full h-11 bg-white/85 backdrop-blur-sm border pl-10 pr-3.5 rounded-xl text-sm font-mono placeholder:font-sans text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                      errors.pincode
                        ? "border-red-400 focus:ring-red-500/30"
                        : "border-slate-200/90 focus:border-landing-green focus:ring-landing-green/25"
                    }`}
                    {...register("pincode")}
                  />
                </div>
                {errors.pincode?.message && (
                  <p className="text-xs text-red-600">{errors.pincode.message}</p>
                )}
              </div>

              {/* Dynamic Mysuru Jurisdiction Feedback Banner */}
              {isMysuruPincodeValid && (
                <div className="sm:col-span-2 flex flex-wrap items-center gap-3 p-3.5 rounded-xl bg-emerald-50/85 border border-emerald-200/80 text-landing-navy">
                  <div className="w-9 h-9 rounded-lg bg-landing-green text-white flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="font-display text-[11px] font-bold uppercase tracking-wider text-landing-green">
                      {t("auth.pincode_valid_banner", "Valid Mysuru MCC Jurisdiction")}
                    </span>
                    <span className="font-display text-sm font-bold text-landing-navy truncate">
                      {`Mysuru City Corporation Zone (${watchedPincode})`}
                    </span>
                  </div>
                  <span className="sm:ml-auto font-mono text-xs text-emerald-800 bg-white/90 border border-emerald-200 px-2.5 py-1 rounded-md font-semibold shrink-0">
                    24–48 hrs
                  </span>
                </div>
              )}

              {/* Password + Strength Meter */}
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label
                  htmlFor="password"
                  className="font-display text-xs font-bold text-landing-navy"
                >
                  {t("auth.password")} <span className="text-red-500">*</span>
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 z-10 absolute left-3.5 text-slate-500 pointer-events-none" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder={t("auth.password_placeholder")}
                    className={`w-full h-11 bg-white/85 backdrop-blur-sm border pl-10 pr-11 rounded-xl text-sm font-mono placeholder:font-sans text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                      errors.password
                        ? "border-red-400 focus:ring-red-500/30"
                        : "border-slate-200/90 focus:border-landing-green focus:ring-landing-green/25"
                    }`}
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide entered characters" : "Reveal entered characters"
                    }
                    className="z-10 absolute right-1.5 w-9 h-9 flex items-center justify-center rounded-lg text-slate-500 hover:text-landing-navy hover:bg-slate-100/70 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password?.message && (
                  <p className="text-xs text-red-600">{errors.password.message}</p>
                )}
                <PasswordStrength password={watchedPassword || ""} />
              </div>
            </div>

            {/* Privacy Consent */}
            <div className="p-3.5 rounded-xl bg-white/75 border border-slate-200/80">
              <Checkbox
                id="consent"
                hasError={Boolean(errors.consent)}
                {...register("consent")}
                label={
                  <span className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {t("auth.consent_prefix")}{" "}
                    <Link
                      to="/privacy"
                      target="_blank"
                      className="text-landing-brand font-semibold hover:underline"
                    >
                      {t("auth.consent_privacy")}
                    </Link>{" "}
                    {t("auth.consent_suffix")}
                  </span>
                }
              />
              {errors.consent && (
                <p className="text-xs text-red-600 mt-1.5 font-medium">{errors.consent.message}</p>
              )}
            </div>

            {/* Primary Green Submit CTA Button */}
            <div className="pt-1 space-y-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] px-5 py-3 flex items-center justify-center gap-2 font-display text-sm sm:text-base font-semibold text-white bg-landing-green hover:bg-landing-green-hover disabled:opacity-60 disabled:cursor-not-allowed rounded-xl shadow-landing-btn transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-landing-green"
              >
                <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t("auth.submit_register")}</span>
                {!isSubmitting && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm text-slate-600 pt-0.5">
                <span>{t("auth.already_registered")}</span>
                <Link
                  to="/login"
                  className="text-landing-brand hover:underline font-semibold inline-flex items-center gap-0.5"
                >
                  <span>{t("auth.login_link")}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </form>
        </section>

        {/* Right 3 Stacked Glassmorphic Guidance & Coverage Cards (3 cols) */}
        <aside className="lg:col-span-3 flex flex-col gap-4">
          {/* Card 1: Next Step Email Activation */}
          <div className="rounded-3xl bg-white/85 backdrop-blur-xl border border-white/95 shadow-[0_12px_36px_rgba(15,42,92,0.08)] p-5 flex flex-col gap-3.5">
            <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-800 font-display text-[11px] font-bold uppercase tracking-wider">
              <MailCheck className="w-3.5 h-3.5 text-landing-brand shrink-0" aria-hidden="true" />
              <span>{t("auth.activation_step_badge", "NEXT STEP: EMAIL ACTIVATION")}</span>
            </span>

            <div className="flex items-start gap-3">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200/70 flex items-center justify-center text-landing-brand shrink-0"
              >
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold text-landing-navy leading-snug">
                  {t("auth.activation_title", "Verify Your Email")}
                </h2>
                <p className="text-xs text-landing-muted mt-1 leading-relaxed">
                  {t(
                    "auth.activation_desc",
                    "After submitting, we send a secure activation link to your inbox. Click it once to unlock grievance filing."
                  )}
                </p>
                {watchedEmail && (
                  <p className="font-mono text-xs text-landing-brand font-semibold truncate mt-2">
                    {watchedEmail}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Your Account Benefits (Mint Glass) */}
          <div className="rounded-3xl bg-emerald-50/80 backdrop-blur-xl border border-emerald-200/75 shadow-[0_12px_36px_rgba(1,135,91,0.06)] p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <div
                aria-hidden="true"
                className="w-9 h-9 rounded-full bg-emerald-100 border border-emerald-300/70 text-landing-green flex items-center justify-center shrink-0"
              >
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h2 className="font-display text-base font-bold text-landing-navy">
                {t("auth.reg_benefits_title")}
              </h2>
            </div>

            <ul className="space-y-2 text-xs text-slate-700">
              {[
                "reg_benefit_1",
                "reg_benefit_2",
                "reg_benefit_3",
                "reg_benefit_4",
                "reg_benefit_5",
              ].map((key) => (
                <li key={key} className="flex items-start gap-2">
                  <CheckCircle2
                    className="w-4 h-4 text-landing-green shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="leading-snug">{t(`auth.${key}`)}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Card 3: Service Coverage (Soft Blue Glass) */}
          <div className="rounded-3xl bg-blue-50/80 backdrop-blur-xl border border-blue-200/75 shadow-[0_12px_36px_rgba(37,99,235,0.06)] p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <div
                aria-hidden="true"
                className="w-9 h-9 rounded-full bg-blue-100 border border-blue-300/70 text-landing-brand flex items-center justify-center shrink-0"
              >
                <MapPin className="w-4 h-4" />
              </div>
              <h2 className="font-display text-base font-bold text-landing-navy">
                {t("auth.reg_coverage_title")}
              </h2>
            </div>

            <div className="rounded-2xl bg-white/85 backdrop-blur-sm border border-white/95 p-3.5 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-bold text-landing-navy">
                  {t("auth.zone_intel_title", "Zone Boundary Intelligence")}
                </span>
                <span
                  aria-hidden="true"
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    isMysuruPincodeValid ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">
                    {t("auth.zone_jurisdiction_label", "City Jurisdiction")}
                  </span>
                  <span className="font-semibold text-landing-navy text-right">
                    {"Mysuru (570001 - 570030)"}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">
                    {t("auth.zone_sla_label", "Standard SLA Target")}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-landing-green">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    24 - 48 hrs
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-slate-600 text-[11px] font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-landing-brand shrink-0" aria-hidden="true" />
                <span>{t("auth.protected_charter", "PROTECTED UNDER MCC CIVIC GOVERNANCE")}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
