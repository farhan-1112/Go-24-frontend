import React from "react";
import { cn } from "../../../lib/utils";

export function IconBadge({ icon: Icon, className = "", iconClassName = "" }) {
  return (
    <div
      className={cn(
        "inline-flex items-center justify-center rounded-xl shrink-0",
        className
      )}
      aria-hidden="true"
    >
      <Icon className={cn("w-6 h-6", iconClassName)} />
    </div>
  );
}
