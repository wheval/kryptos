"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { ChatSidebar } from "./ChatSidebar";

function ShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const threadId = search.get("id");
  const isChat = pathname === "/" || pathname.startsWith("/chat");

  return (
    <div className="gpt-shell">
      <ChatSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeThreadId={isChat ? threadId : null}
      />
      <div className="gpt-main">
        <div className="gpt-topbar">
          <button
            type="button"
            className="gpt-menu-btn"
            aria-label="Open menu"
            onClick={() => setSidebarOpen(true)}
          >
            ☰
          </button>
          <span className="gpt-model-label">Kryptos</span>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="gpt-shell" />}>
      <ShellInner>{children}</ShellInner>
    </Suspense>
  );
}
