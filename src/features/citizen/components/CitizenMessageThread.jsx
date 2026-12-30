import React from "react";
import { useTranslation } from "react-i18next";
import { MessageSquare, Shield } from "lucide-react";
import { formatIstDateTime } from "../../../utils/dateTime";

export function CitizenMessageThread({ messages = [] }) {
  const { t } = useTranslation();

  if (!messages || messages.length === 0) {
    return (
      <div className="text-center py-7 px-4 bg-white/60 border border-dashed border-slate-200/90 rounded-2xl">
        <div className="w-9 h-9 rounded-xl bg-slate-100/90 border border-slate-200/70 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
          <MessageSquare className="w-4 h-4" />
        </div>
        <p className="text-xs text-slate-500 font-medium">
          {t("citizen.tracking.no_messages", "No official messages from the department yet.")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 max-h-72 overflow-y-auto pr-1">
      {messages.map((msg, index) => {
        const timeStr = msg.at
          ? formatIstDateTime(msg.at, { year: undefined })
          : "";

        return (
          <div key={index} className="flex flex-col items-start space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
              <Shield className="w-3.5 h-3.5 text-blue-600" />
              <span className="font-semibold text-blue-700">MCC Ward Officer</span>
              {timeStr && <span>• {timeStr}</span>}
            </div>
            <div className="w-full bg-white/85 border border-slate-200/80 p-3.5 rounded-2xl rounded-tl-sm text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap shadow-2xs">
              {msg.text}
            </div>
          </div>
        );
      })}
    </div>
  );
}
