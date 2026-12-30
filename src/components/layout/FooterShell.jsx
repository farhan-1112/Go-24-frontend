import React from "react";

/**
 * Clean deep-navy footer shell with a subtle top accent line matching the navbar.
 */
export function FooterShell({ children }) {
  return (
    <footer className="mt-auto w-full bg-gradient-to-b from-[#0C254B] to-[#081A38] text-white">
      <div
        aria-hidden="true"
        className="h-[2.5px] w-full bg-gradient-to-r from-[#0F2A5C] via-[#2563EB] to-[#10B981]"
      />
      {children}
    </footer>
  );
}

