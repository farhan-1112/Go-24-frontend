import React, { forwardRef } from "react";
import { cn } from "../../lib/utils";

export const Checkbox = forwardRef(function Checkbox(
  { label, hasError = false, className = "", id, ...props },
  ref
) {
  const inputId = id || (label ? `cb-${label.replace(/\s+/g, "-").toLowerCase()}` : undefined);

  return (
    <div className="flex items-start">
      <div className="flex items-center h-5">
        <input
          id={inputId}
          ref={ref}
          type="checkbox"
          className={cn(
            "w-4 h-4 rounded border-slate-300 text-civic-primary focus:ring-blue-600 transition-colors cursor-pointer",
            hasError && "border-red-500",
            className
          )}
          {...props}
        />
      </div>
      {label && (
        <label
          htmlFor={inputId}
          className="ml-2.5 text-sm text-slate-700 leading-snug cursor-pointer select-none"
        >
          {label}
        </label>
      )}
    </div>
  );
});

