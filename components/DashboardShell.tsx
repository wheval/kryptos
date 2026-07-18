"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  IconCiphers,
  IconKey,
  IconKryptos,
  IconNewChat,
  IconSettings,
  IconVault,
} from "./Icons";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Dashboard", icon: IconKryptos, exact: true },
  { href: "/vault", label: "Vault & Seals", icon: IconVault },
  { href: "/profiles", label: "Ciphers", icon: IconCiphers },
  { href: "/settings", label: "Settings", icon: IconSettings },
  { href: "/chat", label: "Test chat", icon: IconNewChat },
];

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="dash-shell">
      <aside className="dash-sidebar">
        <div className="dash-brand">
          <IconKryptos size={28} />
          <div>
            <div className="dash-brand-name">Kryptos</div>
            <div className="dash-brand-tag">Privacy for the AI you already use</div>
          </div>
        </div>

        <nav className="dash-nav">
          {NAV.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn("dash-nav-item", active && "active")}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="dash-side-foot">
          <div className="dash-side-foot-title">
            <IconKey size={16} />
            Product surface
          </div>
          <p>
            Install the browser extension to protect ChatGPT, Claude, and Gemini.
            This dashboard is for ciphers, vault, and Midnight — not a chat wrapper.
          </p>
          <Link href="/extension" className="dash-link">
            Extension install →
          </Link>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-top-title">Control center</div>
          <div className="dash-top-actions">
            <Link href="/chat" className="cg-btn-outline">
              Open test chat
            </Link>
            <Link href="/settings" className="cg-btn-solid">
              Settings
            </Link>
          </div>
        </header>
        <div className="dash-content">{children}</div>
      </div>
    </div>
  );
}
