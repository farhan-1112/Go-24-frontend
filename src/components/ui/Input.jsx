import React, { forwardRef } from "react";
import { cn } from "../../lib/utils";

export const Input = forwardRef(function Input(
  {
    type = "text",
    hasError = false,
    className = "",
    disabled = false,
    readOnly = false,
    ...props
  },
  ref
) {
  return (
    <input
      ref={ref}
      type={type}
      disabled={disabled}
      readOnly={readOnly}
      className={cn(
        "w-full px-3.5 py-2.5 rounded-lg border text-sm transition-colors",
        "focus:outline-none focus:ring-2 focus:ring-offset-1",
        hasError
          ? "border-red-500 focus:border-red-500 focus:ring-red-400 bg-red-50/20"
          : "border-slate-300 focus:border-blue-600 focus:ring-blue-600/20 bg-white",
        disabled && "bg-slate-100 text-slate-500 cursor-not-allowed",
        readOnly && "bg-slate-50 text-slate-600 cursor-default",
        className
      )}
      {...props}
    />
  );
});

