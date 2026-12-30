import React from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Circle } from "lucide-react";

export function evaluatePasswordRules(password = "") {
  return [
    { key: "pwd_rule_length", valid: password.length >= 8 },
    { key: "pwd_rule_upper", valid: /[A-Z]/.test(password) },
    { key: "pwd_rule_lower", valid: /[a-z]/.test(password) },
    { key: "pwd_rule_number", valid: /[0-9]/.test(password) },
    { key: "pwd_rule_special", valid: /[@$!%*?&#]/.test(password) },
  ];
}

export function PasswordStrength({ password = "" }) {
  const { t } = useTranslation();
  const rules = evaluatePasswordRules(password);
  const passedCount = rules.filter((r) => r.valid).length;

  // Map 5 rules into 4 strength segments matching Stitch's visual meter
  const filledSegments =
    passedCount === 0 ? 0 : passedCount <= 2 ? 1 : passedCount === 3 ? 2 : passedCount === 4 ? 3 : 4;

  const strengthColor =
    filledSegments <= 1
      ? "bg-red-500"
      : filledSegments === 2
      ? "bg-telemetry-warning"
      : filledSegments === 3
      ? "bg-primary-container"
      : "bg-telemetry-success";

  return (
    <div className="mt-2.5 p-3.5 bg-white/75 backdrop-blur-sm border border-slate-200/80 rounded-xl text-xs space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="font-display text-[11px] font-bold uppercase tracking-wider text-text-muted">
          {t("auth.pwd_rules_heading")}
        </span>
        <span className="font-mono text-[11px] font-semibold text-on-surface-variant">
          {passedCount}/5
        </span>
      </div>

      {/* 4-Segment Strength Bar */}
      <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`rounded-full h-full transition-colors duration-200 ${
              idx < filledSegments ? strengthColor : "bg-surface-container-highest"
            }`}
          />
        ))}
      </div>

      {/* Rules Checklist */}
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
        {rules.map((rule) => (
          <li
            key={rule.key}
            className={`flex items-center gap-1.5 transition-colors ${
              rule.valid ? "text-telemetry-success-text font-medium" : "text-text-muted"
            }`}
          >
            {rule.valid ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-telemetry-success shrink-0" />
            ) : (
              <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            )}
            <span>{t(`auth.${rule.key}`)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
