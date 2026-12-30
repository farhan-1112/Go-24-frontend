import React from "react";
import { cn } from "../../../lib/utils";

export function Card({ children, muted = false, className = "" }) {
  return (
    <div
      className={cn(
        "rounded-landing-card border p-6 transition-all duration-200 backdrop-blur-md",
        muted
          ? "bg-white/60 border-dashed border-slate-300 text-slate-500"
          : "bg-white/80 border-white/90 ring-1 ring-slate-200/70 shadow-[0_8px_28px_rgba(15,42,92,0.06)] hover:bg-white/95 hover:ring-landing-brand/40 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(15,42,92,0.10)]",
        className
      )}
    >
      {children}
    </div>
  );
}
