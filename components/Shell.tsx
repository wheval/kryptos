"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { ChatSidebar } from "./ChatSidebar";
import { DashboardShell } from "./DashboardShell";
import { fetchHostLlmStatus, hasLlmCredentials } from "@/lib/llm";
import { IconMenu, IconPanelLeft } from "./Icons";

const SIDEBAR_KEY = "kryptos.sidebarOpen";

function ChatShellInner({ children }: { children: ReactNode }) {
  const search = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [ready, setReady] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const threadId = search.get("id");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(SIDEBAR_KEY);
      if (stored === "0") setSidebarOpen(false);
      else if (stored === "1") setSidebarOpen(true);
      else if (window.innerWidth < 768) setSidebarOpen(false);
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(SIDEBAR_KEY, sidebarOpen ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [sidebarOpen, hydrated]);

  useEffect(() => {
    void fetchHostLlmStatus(true).then(() => {
      setReady(hasLlmCredentials());
    });
  }, []);

  return (
    <div className={`cg-shell${sidebarOpen ? " sidebar-open" : " sidebar-closed"}`}>
      <ChatSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onOpen={() => setSidebarOpen(true)}
        activeThreadId={threadId}
      />
      <div className="cg-main">
        <header className="cg-topbar">
          <div className="cg-top-left">
            {!sidebarOpen ? (
              <button
                type="button"
                className="cg-icon-btn cg-open-side"
                aria-label="Open sidebar"
                onClick={() => setSidebarOpen(true)}
              >
                <IconPanelLeft size={20} />
              </button>
            ) : (
              <button
                type="button"
                className="cg-menu-mobile"
                aria-label="Toggle sidebar"
                onClick={() => setSidebarOpen((v) => !v)}
              >
                <IconMenu size={20} />
              </button>
            )}
            <div className="cg-model">
              Test chat <span className="caret">▾</span>
            </div>
          </div>
          <div className="cg-top-right">
            <Link href="/" className="cg-btn-outline">
              Dashboard
            </Link>
            {ready ? (
              <span className="cg-btn-outline" style={{ cursor: "default" }}>
                Host API · ready
              </span>
            ) : null}
            <Link href="/settings" className="cg-btn-solid">
              Settings
            </Link>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}

function ShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isChat = pathname.startsWith("/chat");

  // ChatGPT-style chrome only for /chat — everything else is the product dashboard
  if (isChat) {
    return <ChatShellInner>{children}</ChatShellInner>;
  }
  return <DashboardShell>{children}</DashboardShell>;
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="dash-shell" />}>
      <ShellInner>{children}</ShellInner>
    </Suspense>
  );
}
