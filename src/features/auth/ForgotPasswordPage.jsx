import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useTranslation } from "react-i18next";

import { PageContainer } from "../../components/layout/PageContainer";
import { FormField } from "../../components/ui/FormField";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Alert";
import { PasswordStrength } from "../../components/auth/PasswordStrength";
import { useCountdown } from "../../hooks/useCountdown";
import { requestPasswordReset, resetPassword } from "../../api/auth";

const stage1Schema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

const stage2Schema = z.object({
  otp: z
    .string()
    .length(6, "OTP must be exactly 6 digits")
    .regex(/^\d{6}$/, "OTP must contain digits only"),
  new_password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Requires an uppercase letter")
    .regex(/[a-z]/, "Requires a lowercase letter")
    .regex(/[0-9]/, "Requires a number")
    .regex(/[@$!%*?&#]/, "Requires a special character (@$!%*?&#)"),
});

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [stage, setStage] = useState(1); // 1 = request email, 2 = enter otp & new pwd, 3 = success
  const [targetEmail, setTargetEmail] = useState("");
  const [serverError, setServerError] = useState(null);
  const [infoAlert, setInfoAlert] = useState(null);

  const { seconds: resendSeconds, isActive: canResend, startCountdown } = useCountdown(0);

  // Form 1: Email Request
  const {
    register: registerEmail,
    handleSubmit: handleEmailSubmit,
    formState: { errors: emailErrors, isSubmitting: isSubmittingEmail },
  } = useForm({
    resolver: zodResolver(stage1Schema),
    defaultValues: { email: "" },
  });

  // Form 2: OTP & New Password
  const {
    register: registerReset,
    handleSubmit: handleResetSubmit,
    watch: watchReset,
    formState: { errors: resetErrors, isSubmitting: isSubmittingReset },
  } = useForm({
    resolver: zodResolver(stage2Schema),
    defaultValues: { otp: "", new_password: "" },
  });

  const watchedNewPassword = watchReset("new_password");

  const onEmailSubmit = async (data) => {
    setServerError(null);
    try {
      await requestPasswordReset(data.email);
      setTargetEmail(data.email);
      setStage(2);
      startCountdown(60);
      setInfoAlert(t("auth.otp_sent_alert"));
    } catch (err) {
      const code = err.code || "UNEXPECTED_ERROR";
      setServerError(t(`errors.${code}`, { defaultValue: err.message }));
    }
  };

  const handleResendOtp = async () => {
    if (canResend || !targetEmail) return;
    setServerError(null);
    try {
      await requestPasswordReset(targetEmail);
      startCountdown(60);
      setInfoAlert(t("auth.otp_sent_alert"));
    } catch (err) {
      const code = err.code || "UNEXPECTED_ERROR";
      setServerError(t(`errors.${code}`, { defaultValue: err.message }));
    }
  };

  const onResetSubmit = async (data) => {
    setServerError(null);
    try {
      await resetPassword({
        email: targetEmail,
        otp: data.otp,
        new_password: data.new_password,
      });
      setStage(3);
    } catch (err) {
      const code = err.code || "TOKEN_INVALID";
      setServerError(t(`errors.${code}`, { defaultValue: err.message }));
    }
  };

  return (
    <PageContainer maxWidth="max-w-md">
      <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200 shadow-sm space-y-6">
        {stage === 1 && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {t("auth.forgot_title")}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {t("auth.forgot_subtitle")}
              </p>
            </div>

            {serverError && <Alert variant="error">{serverError}</Alert>}

            <form
              onSubmit={handleEmailSubmit(onEmailSubmit)}
              className="space-y-4"
              noValidate
            >
              <FormField
                label={t("auth.email")}
                error={emailErrors.email?.message}
                required
                id="email"
              >
                <Input
                  id="email"
                  type="email"
                  placeholder={t("auth.email_placeholder")}
                  hasError={Boolean(emailErrors.email)}
                  {...registerEmail("email")}
                />
              </FormField>

              <div className="pt-2">
                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  isLoading={isSubmittingEmail}
                >
                  {t("auth.send_otp")}
                </Button>
              </div>
            </form>

            <div className="pt-2 text-center text-xs">
              <Link
                to="/login"
                className="font-medium text-slate-600 hover:text-civic-primary"
              >
                &larr; {t("auth.back_to_login")}
              </Link>
            </div>
          </>
        )}

        {stage === 2 && (
          <>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                {t("auth.reset_title")}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {t("auth.reset_subtitle", { email: targetEmail })}
              </p>
            </div>

            {infoAlert && <Alert variant="info">{infoAlert}</Alert>}
            {serverError && <Alert variant="error">{serverError}</Alert>}

            <form
              onSubmit={handleResetSubmit(onResetSubmit)}
              className="space-y-4"
              noValidate
            >
              {/* OTP */}
              <FormField
                label={t("auth.otp_label")}
                error={resetErrors.otp?.message}
                required
                id="otp"
              >
                <Input
                  id="otp"
                  maxLength={6}
                  placeholder={t("auth.otp_placeholder")}
                  hasError={Boolean(resetErrors.otp)}
                  className="tracking-widest font-mono text-center text-lg"
                  {...registerReset("otp")}
                />
              </FormField>

              {/* New Password */}
              <FormField
                label={t("auth.new_password")}
                error={resetErrors.new_password?.message}
                required
                id="new_password"
              >
                <Input
                  id="new_password"
                  type="password"
                  placeholder={t("auth.new_password_placeholder")}
                  hasError={Boolean(resetErrors.new_password)}
                  {...registerReset("new_password")}
                />
                <PasswordStrength password={watchedNewPassword || ""} />
              </FormField>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  disabled={canResend}
                  onClick={handleResendOtp}
                  className="text-civic-primary hover:underline font-medium disabled:text-slate-400 disabled:no-underline"
                >
                  {canResend
                    ? t("auth.resend_countdown", { seconds: resendSeconds })
                    : t("auth.resend_otp")}
                </button>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  isLoading={isSubmittingReset}
                >
                  {t("auth.submit_reset")}
                </Button>
              </div>
            </form>
          </>
        )}

        {stage === 3 && (
          <div className="text-center space-y-4 py-4">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
              ✓
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              {t("auth.reset_success_title")}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t("auth.reset_success_desc")}
            </p>
            <div className="pt-4">
              <Link to="/login">
                <Button size="lg" className="w-full">
                  {t("auth.proceed_to_login")}
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </PageContainer>
  );
}

