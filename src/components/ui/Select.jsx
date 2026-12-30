import React, { forwardRef } from "react";
import { cn } from "../../lib/utils";

export const Select = forwardRef(function Select(
  { options = [], hasError = false, className = "", disabled = false, children, ...props },
  ref
) {
  return (
    <select
      ref={ref}
      disabled={disabled}
      className={cn(
        "w-full px-3.5 py-2.5 rounded-lg border text-sm transition-colors bg-white",
        "focus:outline-none focus:ring-2 focus:ring-offset-1",
        hasError
          ? "border-red-500 focus:border-red-500 focus:ring-red-400 bg-red-50/20"
          : "border-slate-300 focus:border-blue-600 focus:ring-blue-600/20",
        disabled && "bg-slate-100 text-slate-500 cursor-not-allowed",
        className
      )}
      {...props}
    >
      {options.length > 0
        ? options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))
        : children}
    </select>
  );
});

