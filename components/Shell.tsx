"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { ChatSidebar } from "./ChatSidebar";
import { hasSessionKey } from "@/lib/llm";
import { useEffect } from "react";

function ShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [keyOk, setKeyOk] = useState(false);
  const threadId = search.get("id");
  const isChat = pathname === "/" || pathname.startsWith("/chat");

  useEffect(() => {
    setKeyOk(hasSessionKey());
    const id = setInterval(() => setKeyOk(hasSessionKey()), 1500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    // Desktop: sidebar open; mobile closed by default handled via CSS
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, []);

  return (
    <div className="cg-shell">
      <ChatSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeThreadId={isChat ? threadId : null}
      />
      <div className="cg-main">
        <header className="cg-topbar">
          <div className="cg-top-left">
            <button
              type="button"
              className="cg-menu-mobile"
              aria-label="Open sidebar"
              onClick={() => setSidebarOpen(true)}
            >
              ☰
            </button>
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
