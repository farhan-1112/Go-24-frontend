import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PageContainer } from "../components/layout/PageContainer";
import { apiClient } from "../api/client";

export function PrivacyPage() {
  const { t } = useTranslation();
  const [aiProvider, setAiProvider] = useState("local");

  useEffect(() => {
    let active = true;
    apiClient
      .get("/readyz")
      .then((res) => {
        if (active && res?.data?.ai?.provider) {
          setAiProvider(String(res.data.ai.provider).toLowerCase());
        }
      })
      .catch(() => {
        // Default keeps local non-external description if readiness endpoint is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PageContainer maxWidth="max-w-2xl">
      <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200 shadow-sm space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t("privacy.title")}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Last updated: November 2026 • Policy Version 1.0
          </p>
        </div>

        <div className="prose prose-slate text-sm text-slate-600 space-y-4 leading-relaxed">
          <p>{t("privacy.summary")}</p>

          <h2 className="text-base font-bold text-slate-800">
            {t("privacy.scope_title")}
          </h2>
          <p>{t("privacy.scope_desc")}</p>

          <h2 className="text-base font-bold text-slate-800">
            {t("privacy.maps_title")}
          </h2>
          <p>{t("privacy.maps_desc")}</p>

          <h2 className="text-base font-bold text-slate-800">
            {t("privacy.evidence_gate_title")}
          </h2>
          <p>{t("privacy.evidence_gate_desc")}</p>

          <h2 className="text-base font-bold text-slate-800">
            {t("privacy.ai_vision_title")}
          </h2>
          <p>
            {aiProvider === "gemini"
              ? t("privacy.ai_vision_gemini_desc")
              : t("privacy.ai_vision_local_desc")}
          </p>
          <p>{t("privacy.ai_feedback_notice")}</p>

          <h2 className="text-base font-bold text-slate-800">
            Information We Collect
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong className="text-slate-700">Identity Data:</strong> Full
              name, email address, and optional gender.
            </li>
            <li>
              <strong className="text-slate-700">Location Data:</strong> Street
              address and 6-digit postal pincode within Mysuru.
            </li>
            <li>
              <strong className="text-slate-700">Civic Reports:</strong> Photo
              evidence, timestamps, and GPS coordinates submitted during complaint
              filing (Phase 2).
            </li>
          </ul>

          <h2 className="text-base font-bold text-slate-800">
            AI Civic Assistant (Google Gemini API)
          </h2>
          <p>
            If you choose to use the optional Go-24 Civic Assistant chat widget,
            your chat messages are sent to Google&apos;s Gemini API solely to
            understand your question and format responses using verified Go-24
            records. Conversation history stays in your browser session only and
            is not permanently saved to our database. Complaint photos, videos,
            emails, and phone numbers are never sent to the chat assistant.
          </p>

          <h2 className="text-base font-bold text-slate-800">
            Data Usage & Security
          </h2>
          <p>
            Your information is stored securely in encrypted databases and used
            strictly by authorized Mysuru City Corporation municipal engineers to
            verify, inspect, and rectify municipal infrastructure issues.
          </p>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <Link
            to="/register"
            className="text-xs font-semibold text-civic-primary hover:underline"
          >
            &larr; Return to Registration
          </Link>
        </div>
      </div>
    </PageContainer>
  );
}

