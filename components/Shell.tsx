"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { ChatSidebar } from "./ChatSidebar";
import { hasSessionKey } from "@/lib/llm";
import { IconMenu, IconPanelLeft } from "./Icons";

const SIDEBAR_KEY = "kryptos.sidebarOpen";

function ShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [keyOk, setKeyOk] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const threadId = search.get("id");
  const isChat = pathname === "/" || pathname.startsWith("/chat");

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
    setKeyOk(hasSessionKey());
    const id = setInterval(() => setKeyOk(hasSessionKey()), 1500);
    return () => clearInterval(id);
  }, []);

  const openSidebar = () => setSidebarOpen(true);
  const closeSidebar = () => setSidebarOpen(false);
  const toggleSidebar = () => setSidebarOpen((v) => !v);

  return (
    <div className={`cg-shell${sidebarOpen ? " sidebar-open" : " sidebar-closed"}`}>
      <ChatSidebar
        open={sidebarOpen}
        onClose={closeSidebar}
        onOpen={openSidebar}
        activeThreadId={isChat ? threadId : null}
      />
      <div className="cg-main">
        <header className="cg-topbar">
          <div className="cg-top-left">
            {!sidebarOpen ? (
              <button
                type="button"
                className="cg-icon-btn huge cg-open-side"
                aria-label="Open sidebar"
                title="Open sidebar"
                onClick={openSidebar}
              >
                <IconPanelLeft size={28} />
              </button>
            ) : (
              <button
                type="button"
                className="cg-menu-mobile"
                aria-label="Toggle sidebar"
                onClick={toggleSidebar}
              >
                <IconMenu size={28} />
              </button>
            )}
            <div className="cg-model">
              Kryptos <span className="caret">▾</span>
            </div>
          </div>
          <div className="cg-top-right">
            {!keyOk ? (
              <>
                <Link href="/settings" className="cg-btn-outline">
                  Add key
                </Link>
                <Link href="/settings" className="cg-btn-solid">
                  Settings
                </Link>
              </>
            ) : (
              <Link href="/settings" className="cg-btn-outline">
                Session secured
              </Link>
            )}
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="cg-shell" />}>
      <ShellInner>{children}</ShellInner>
    </Suspense>
  );
}
