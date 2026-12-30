import React from "react";
import { cn } from "../../lib/utils";

export function PageContainer({ children, className = "", maxWidth = "max-w-xl" }) {
  return (
    <main className="flex-1 w-full flex flex-col items-center justify-start py-8 px-4 sm:px-6">
      <div className={cn("w-full mx-auto", maxWidth, className)}>
        {children}
      </div>
    </main>
  );
}

