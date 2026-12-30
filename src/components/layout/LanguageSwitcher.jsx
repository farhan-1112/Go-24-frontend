import React from "react";
import { useTranslation } from "react-i18next";

export function LanguageSwitcher({ className = "" }) {
  const { i18n } = useTranslation();
  const currentLang = i18n.language?.startsWith("kn") ? "kn" : "en";

  const handleToggle = (lang) => {
    i18n.changeLanguage(lang);
    try {
      localStorage.setItem("go24_language", lang);
    } catch {
      // Ignore if localStorage is blocked
    }
  };

  return (
    <div
      role="group"
      aria-label="Language selection"
      className={`inline-flex items-center rounded-full border border-slate-200/90 bg-slate-100/80 backdrop-blur-md p-0.5 text-xs font-semibold shadow-inner ${className}`}
    >
      <button
        type="button"
        onClick={() => handleToggle("en")}
        className={`px-2.5 py-1 rounded-full transition-all duration-150 whitespace-nowrap ${
          currentLang === "en"
            ? "bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] text-white shadow-[0_2px_6px_rgba(15,42,92,0.28)]"
            : "text-slate-600 hover:text-[#0F2A5C] hover:bg-white/70"
        }`}
        aria-pressed={currentLang === "en"}
      >
        English
      </button>
      <button
        type="button"
        onClick={() => handleToggle("kn")}
        className={`px-2.5 py-1 rounded-full transition-all duration-150 font-sans whitespace-nowrap ${
          currentLang === "kn"
            ? "bg-gradient-to-r from-[#0F2A5C] to-[#1D4ED8] text-white shadow-[0_2px_6px_rgba(15,42,92,0.28)]"
            : "text-slate-600 hover:text-[#0F2A5C] hover:bg-white/70"
        }`}
        aria-pressed={currentLang === "kn"}
      >
        ಕನ್ನಡ
      </button>
    </div>
  );
}

