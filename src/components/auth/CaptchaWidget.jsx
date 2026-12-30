import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCw, Check } from "lucide-react";

export function CaptchaWidget({ onVerify, hasError }) {
  const { t } = useTranslation();
  const [checked, setChecked] = useState(false);

  // Auto-emit dev token or listen to user click
  const handleCheck = (e) => {
    const isChecked = e.target.checked;
    setChecked(isChecked);
    if (isChecked) {
      // Passes mock token for backend dev verification
      onVerify("dev_mock_captcha_token");
    } else {
      onVerify("");
    }
  };

  return (
    <div
      className={`px-3.5 py-2.5 rounded-xl border bg-white/85 backdrop-blur-sm flex items-center justify-between transition-colors shadow-2xs ${
        hasError ? "border-red-400" : "border-slate-200/90"
      }`}
    >
      <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
        <span className="relative inline-flex items-center justify-center">
          <input
            type="checkbox"
            checked={checked}
            onChange={handleCheck}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="w-5 h-5 rounded border border-slate-300 bg-white peer-checked:bg-landing-green peer-checked:border-landing-green peer-focus-visible:ring-2 peer-focus-visible:ring-landing-brand flex items-center justify-center transition-colors"
          >
            {checked && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
          </span>
        </span>
        <span className="text-sm font-medium text-slate-700 select-none">
          {t("auth.captcha_label")}
        </span>
      </label>

      <div className="flex flex-col items-center shrink-0">
        <div
          aria-hidden="true"
          className="w-7 h-7 rounded-full bg-blue-50 border border-blue-200/80 flex items-center justify-center text-landing-brand"
        >
          <RotateCw className="w-4 h-4" />
        </div>
        <span className="text-[10px] font-medium text-slate-500 mt-0.5 leading-none">
          Go-24 Security
        </span>
      </div>
    </div>
  );
}
