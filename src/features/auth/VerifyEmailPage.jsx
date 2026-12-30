import React, { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PageContainer } from "../../components/layout/PageContainer";
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Alert";
import { Spinner } from "../../components/ui/Spinner";
import { verifyEmail } from "../../api/auth";

// Deduplicate verification requests per token (prevents React StrictMode double-submit from
// consuming the single-use token on the first mount and showing an error on the second mount).
const verificationCache = new Map();

export function resetVerificationCacheForTests() {
  verificationCache.clear();
}

function verifyEmailOnce(token) {
  const key = token.trim();
  if (!verificationCache.has(key)) {
    verificationCache.set(key, verifyEmail(key));
  }
  return verificationCache.get(key);
}

export function VerifyEmailPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState("loading"); // "loading" | "success" | "error"
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const trimmedToken = token?.trim();
    if (!trimmedToken) {
      setStatus("error");
      setErrorMessage(t("errors.TOKEN_INVALID"));
      return;
    }

    let isMounted = true;

    async function executeVerification() {
      try {
        await verifyEmailOnce(trimmedToken);
        if (isMounted) {
          setStatus("success");
        }
      } catch (err) {
        if (isMounted) {
          setStatus("error");
          const rawCode = err?.code || "TOKEN_INVALID";
          const code = rawCode === "INVALID_TOKEN" ? "TOKEN_INVALID" : rawCode;
          setErrorMessage(t(`errors.${code}`, { defaultValue: err?.message || t("errors.TOKEN_INVALID") }));
        }
      }
    }

    executeVerification();

    return () => {
      isMounted = false;
    };
  }, [token, t]);

  return (
    <PageContainer maxWidth="max-w-md">
      <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm text-center space-y-5">
        {status === "loading" && (
          <div className="py-8 space-y-4">
            <Spinner size="lg" className="text-civic-primary mx-auto" />
            <p className="text-sm text-slate-600 font-medium">
              {t("auth.verify_in_progress")}
            </p>
          </div>
        )}

        {status === "success" && (
          <>
            <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto text-3xl font-bold">
              ✓
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              {t("auth.verify_success_title")}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t("auth.verify_success_desc")}
            </p>
            <div className="pt-4">
              <Link to="/login">
                <Button size="lg" className="w-full">
                  {t("auth.proceed_to_login")}
                </Button>
              </Link>
            </div>
          </>
        )}

        {status === "error" && (
          <>
            <div className="w-14 h-14 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
              ✕
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              {t("auth.verify_failure_title")}
            </h1>
            <Alert variant="error" className="text-left">
              {errorMessage || t("auth.verify_failure_desc")}
            </Alert>
            <div className="pt-4 flex flex-col space-y-2">
              <Link to="/login">
                <Button variant="secondary" className="w-full">
                  {t("auth.proceed_to_login")}
                </Button>
              </Link>
              <Link to="/">
                <Button variant="ghost" className="w-full">
                  {t("auth.back_to_home")}
                </Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </PageContainer>
  );
}

