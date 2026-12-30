import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Send, MessageSquare, Mail } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { formatIstTime } from "../../../utils/dateTime";

export function OfficerMessageThread({ messages = [], onSendMessage, isSending }) {
  const { t } = useTranslation();
  const [text, setText] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;

    await onSendMessage(text.trim());
    setText("");
  };

  return (
    <div className="glass-panel rounded-3xl border border-white/95 ring-1 ring-slate-200/75 shadow-[0_12px_36px_rgba(15,42,92,0.06)] overflow-hidden flex flex-col">
      <div className="px-5 py-4 border-b border-slate-200/75 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4" />
          </div>
          <h3 className="font-display text-sm sm:text-base font-bold text-landing-navy">
            {t("officer.messages.title", "Official Citizen Communication")}
          </h3>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50/90 border border-emerald-200/90 text-[11px] font-semibold text-emerald-800">
          <Mail className="w-3.5 h-3.5 text-emerald-600" />
          <span>{t("officer.messages.notifies_citizen", "Citizen receives email notifications")}</span>
        </span>
      </div>

      {/* Messages Scroll Area (renders cleanly when messages exist) */}
      {messages.length > 0 && (
        <div className="px-5 py-4 space-y-3 max-h-64 overflow-y-auto border-b border-slate-200/60 bg-slate-50/40">
          {messages.map((m, idx) => {
            const isOfficer = m.from_role === "officer";
            return (
              <div
                key={idx}
                className={`flex flex-col ${isOfficer ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-2xs ${
                    isOfficer
                      ? "bg-[#0B4DA2] text-white rounded-br-sm"
                      : "bg-white/90 text-slate-800 rounded-bl-sm border border-slate-200/80"
                  }`}
                >
                  <div className="font-bold mb-1 opacity-90 text-[10px]">
                    {m.from || (isOfficer ? "Officer" : "Citizen")}
                  </div>
                  <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                </div>
                <span className="text-[10px] text-slate-500 mt-1 px-1 font-mono">
                  {formatIstTime(m.at)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Compose Box */}
      <form
        onSubmit={handleSubmit}
        className="p-4 sm:p-5 bg-white/50 flex flex-col sm:flex-row gap-2.5"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t(
            "officer.messages.input_placeholder",
            "Type an official message to the citizen..."
          )}
          className="flex-1 px-4 py-2.5 border border-slate-200/90 rounded-xl text-xs sm:text-sm bg-white/90 text-slate-800 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-600 focus:outline-none shadow-2xs"
          disabled={isSending}
        />
        <Button
          type="submit"
          variant="primary"
          size="sm"
          disabled={!text.trim() || isSending}
          isLoading={isSending}
          className="rounded-xl px-5 py-2.5 font-display font-semibold text-xs shrink-0"
        >
          <Send className="w-3.5 h-3.5 mr-1.5" />
          {t("officer.messages.send", "Send")}
        </Button>
      </form>
    </div>
  );
}
