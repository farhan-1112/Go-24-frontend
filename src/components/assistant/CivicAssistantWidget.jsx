import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  MessageCircle,
  X,
  Minus,
  Send,
  Sparkles,
  Trash2,
  RotateCcw,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { assistantApi } from "../../api/assistantApi";

const COPY = {
  en: {
    fabLabel: "Ask Go-24",
    title: "Go-24 Civic Assistant",
    subtitle: "Mysuru · English & ಕನ್ನಡ",
    welcome:
      "Hi! I can help you check your own Go-24 complaint status, view anonymized issues in a Mysuru area, or guide you on reporting potholes, garbage, and water leaks.",
    placeholder: "Ask about your complaint or a Mysuru area...",
    send: "Send",
    thinking: "Checking Go-24 records...",
    clear: "Clear chat",
    retry: "Retry",
    footerNote: "Message processed by Go-24 AI model.",
    errorFallback: "Could not reach the Civic Assistant right now. Please try again.",
    starters: [
      "Track my complaint",
      "How do I report a pothole?",
      "Garbage problems near Kuvempunagar",
      "What can I report through Go-24?",
    ],
  },
  kn: {
    fabLabel: "Go-24 ಕೇಳಿ",
    title: "Go-24 ನಾಗರಿಕ ಸಹಾಯಕ",
    subtitle: "ಮೈಸೂರು · ಕನ್ನಡ & English",
    welcome:
      "ನಮಸ್ಕಾರ! ನಿಮ್ಮ Go-24 ದೂರಿನ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಲು, ಮೈಸೂರಿನ ಪ್ರದೇಶದ ಸಮಸ್ಯೆಗಳನ್ನು ನೋಡಲು, ಅಥವಾ ರಸ್ತೆ ಗುಂಡಿ, ಕಸ ಮತ್ತು ನೀರಿನ ಸೋರಿಕೆ ವರದಿ ಮಾಡುವ ವಿಧಾನ ತಿಳಿಯಲು ನಾನು ಸಹಾಯ ಮಾಡಬಲ್ಲೆ.",
    placeholder: "ನಿಮ್ಮ ದೂರು ಅಥವಾ ಮೈಸೂರು ಪ್ರದೇಶದ ಬಗ್ಗೆ ಕೇಳಿ...",
    send: "ಕಳುಹಿಸಿ",
    thinking: "Go-24 ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...",
    clear: "ಚಾಟ್ ಅಳಿಸಿ",
    retry: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    footerNote: "Go-24 AI ಮಾದರಿಯಿಂದ ಸಂದೇಶ ಪ್ರಕ್ರಿಯೆಗೊಳಿಸಲಾಗಿದೆ.",
    errorFallback: "ಸಹಾಯಕ ಸೇವೆಯನ್ನು ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    starters: [
      "ನನ್ನ ದೂರಿನ ಸ್ಥಿತಿ ಏನು?",
      "ರಸ್ತೆ ಗುಂಡಿಯನ್ನು ಹೇಗೆ ವರದಿ ಮಾಡಬಹುದು?",
      "ಕುವೆಂಪುನಗರದಲ್ಲಿ ಬಗೆಹರಿಯದ ಕಸದ ಸಮಸ್ಯೆಗಳಿವೆಯೇ?",
      "Go-24 ಎಂದರೇನು?",
    ],
  },
};

function isSafeInternalRoute(href) {
  return typeof href === "string" && href.startsWith("/") && !href.startsWith("//");
}

export function CivicAssistantWidget() {
  const { i18n } = useTranslation();
  const navigate = useNavigate();
  const initialLang = (i18n?.language || "en").startsWith("kn") ? "kn" : "en";

  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [lang, setLang] = useState(initialLang);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lastErrorMsg, setLastErrorMsg] = useState(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState("");

  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  const c = COPY[lang] || COPY.en;

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, isOpen]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      inputRef.current?.focus();
    }
  }, [isOpen, isMinimized]);

  const sendMessage = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text || loading) return;

    setLastErrorMsg(null);
    setLastFailedPrompt("");
    setInput("");

    const userMsg = { id: `u-${Date.now()}`, role: "user", content: text };
    const nextHistory = [...messages, userMsg]
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await assistantApi.chat({
        message: text,
        language: lang,
        history: nextHistory.slice(0, -1),
      });
      const safeLinks = Array.isArray(res?.links)
        ? res.links.filter((l) => l?.label && isSafeInternalRoute(l?.href))
        : [];
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: res?.reply || c.errorFallback,
          links: safeLinks,
          status: res?.status || "ok",
        },
      ]);
      if (res?.language === "kn" || res?.language === "en") {
        setLang(res.language);
      }
      if (res?.action === "navigate" && isSafeInternalRoute(res?.navigate_to)) {
        navigate(res.navigate_to);
      }
    } catch (err) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        err?.message ||
        c.errorFallback;
      setLastErrorMsg(msg);
      setLastFailedPrompt(text);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleClear = () => {
    setMessages([]);
    setLastErrorMsg(null);
    setLastFailedPrompt("");
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2.5">
      {/* Compact Floating Chat Window */}
      {isOpen && !isMinimized && (
        <section
          role="dialog"
          aria-label={c.title}
          className="w-[calc(100vw-2rem)] sm:w-[370px] h-[min(540px,calc(100vh-6rem))] rounded-2xl overflow-hidden flex flex-col bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-[0_20px_54px_rgba(10,43,102,0.22)]"
        >
          {/* Header */}
          <header className="bg-gradient-to-r from-[#0A2B66] via-[#124395] to-[#0D3878] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-emerald-300" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold leading-tight truncate">
                  {c.title}
                </h2>
                <p className="text-[10px] text-blue-100/85 truncate">{c.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* Language Switcher */}
              <div className="inline-flex rounded-lg bg-white/12 border border-white/20 p-0.5 mr-1">
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                    lang === "en" ? "bg-white text-[#0A2B66]" : "text-blue-100 hover:text-white"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang("kn")}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                    lang === "kn" ? "bg-white text-[#0A2B66]" : "text-blue-100 hover:text-white"
                  }`}
                >
                  ಕನ್ನಡ
                </button>
              </div>

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClear}
                  title={c.clear}
                  aria-label={c.clear}
                  className="p-1.5 rounded-lg text-blue-100 hover:text-white hover:bg-white/15 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsMinimized(true)}
                title="Minimize"
                aria-label="Minimize assistant"
                className="p-1.5 rounded-lg text-blue-100 hover:text-white hover:bg-white/15 transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsMinimized(false);
                }}
                title="Close"
                aria-label="Close assistant"
                className="p-1.5 rounded-lg text-blue-100 hover:text-white hover:bg-white/15 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Messages Area */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3 bg-[linear-gradient(180deg,#F5F9FF_0%,#FFFFFF_100%)]"
          >
            {/* Welcome Bubble */}
            <div className="rounded-2xl rounded-tl-sm bg-white border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-700 leading-relaxed shadow-2xs">
              {c.welcome}
            </div>

            {/* Starter Chips when empty */}
            {messages.length === 0 && !loading && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {c.starters.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="text-left text-[11px] font-medium px-2.5 py-1.5 rounded-xl bg-blue-50/90 hover:bg-blue-100 border border-blue-200/80 text-[#0F2A5C] transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Chat Turns */}
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap break-words shadow-2xs ${
                    m.role === "user"
                      ? "rounded-tr-sm bg-[#0F2A5C] text-white"
                      : m.status === "error" || m.status === "unavailable"
                      ? "rounded-tl-sm bg-amber-50 border border-amber-200 text-amber-950"
                      : "rounded-tl-sm bg-white border border-slate-200/80 text-slate-800"
                  }`}
                >
                  {m.content}
                </div>

                {Array.isArray(m.links) && m.links.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5 max-w-[90%]">
                    {m.links.map((ln) => (
                      <Link
                        key={ln.href}
                        to={ln.href}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white hover:bg-blue-50 border border-blue-200 text-[11px] font-display font-semibold text-blue-800 shadow-2xs transition-colors"
                      >
                        <span>{ln.label}</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 px-2 py-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                <span>{c.thinking}</span>
              </div>
            )}

            {lastErrorMsg && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800 flex items-center justify-between gap-2">
                <span className="truncate">{lastErrorMsg}</span>
                {lastFailedPrompt && (
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastFailedPrompt)}
                    className="inline-flex items-center gap-1 font-bold text-rose-900 shrink-0 hover:underline"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {c.retry}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Input Footer */}
          <div className="border-t border-slate-200/80 bg-white px-3 py-2.5 shrink-0 space-y-1.5">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                maxLength={800}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={c.placeholder}
                disabled={loading}
                className="flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label={c.send}
                className="h-9 w-9 rounded-xl bg-[#0F2A5C] hover:bg-[#1D4ED8] text-white flex items-center justify-center shrink-0 transition-colors disabled:opacity-45"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
            <p className="text-[10px] text-slate-400 leading-tight text-center">{c.footerNote}</p>
          </div>
        </section>
      )}

      {/* Floating Circular Trigger Button */}
      <button
        type="button"
        onClick={() => {
          if (isOpen && isMinimized) {
            setIsMinimized(false);
          } else {
            setIsOpen((v) => !v);
            setIsMinimized(false);
          }
        }}
        aria-label={c.fabLabel}
        className="inline-flex items-center gap-2 h-12 px-4 rounded-full bg-gradient-to-r from-[#0A2B66] to-[#1D4ED8] hover:from-[#0D3878] hover:to-[#2563EB] text-white border border-white/25 shadow-[0_12px_28px_rgba(10,43,102,0.32)] transition-all hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center shrink-0">
          <MessageCircle className="w-4 h-4" />
        </span>
        <span className="font-display text-xs sm:text-sm font-bold whitespace-nowrap">
          {c.fabLabel}
        </span>
      </button>
    </div>
  );
}
