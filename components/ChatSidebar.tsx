"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createThread,
  deleteThread,
  loadThreads,
  type ChatThread,
} from "@/lib/chat/history";
import {
  fetchHostLlmStatus,
  getCachedHostStatus,
  hasLlmCredentials,
} from "@/lib/llm";
import { useEffect, useState } from "react";
import {
  IconCiphers,
  IconKey,
  IconNewChat,
  IconPanelLeft,
  IconSearch,
  IconSettings,
  IconTrash,
  IconVault,
} from "./Icons";
import { KryptosLogo } from "./KryptosLogo";

type Props = {
  open: boolean;
  onClose: () => void;
  onOpen: () => void;
  activeThreadId?: string | null;
};

const ICON = 18;

export function ChatSidebar({ open, onClose, onOpen, activeThreadId }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [hostReady, setHostReady] = useState(false);
  const [providers, setProviders] = useState<string[]>([]);

  const refresh = () => {
    setThreads(loadThreads());
    const h = getCachedHostStatus();
    setHostReady(Boolean(h?.hostKeyConfigured) || hasLlmCredentials());
    setProviders(h?.providers ?? []);
  };

  useEffect(() => {
    refresh();
    void fetchHostLlmStatus(true).then((h) => {
      setHostReady(h.hostKeyConfigured);
      setProviders(h.providers);
    });
    const id = setInterval(() => {
      refresh();
      void fetchHostLlmStatus().then((h) => {
        setHostReady(h.hostKeyConfigured);
        setProviders(h.providers);
      });
    }, 5000);
    return () => clearInterval(id);
  }, []);

  function newChat() {
    const t = createThread();
    refresh();
    router.push(`/chat?id=${t.id}`);
  }

  return (
    <>
      {open ? (
        <div className="cg-backdrop" onClick={onClose} aria-hidden />
      ) : null}

      {!open ? (
        <div className="cg-sidebar-rail">
          <button
            type="button"
            className="cg-icon-btn"
            title="Open sidebar"
            aria-label="Open sidebar"
            onClick={onOpen}
          >
            <IconPanelLeft size={20} />
          </button>
          <button
            type="button"
            className="cg-icon-btn"
            title="New chat"
            aria-label="New chat"
            onClick={newChat}
          >
            <IconNewChat size={20} />
          </button>
          <button
            type="button"
            className="cg-icon-btn"
            title="Kryptos dashboard"
            aria-label="Home"
            onClick={() => router.push("/")}
          >
            <KryptosLogo size={22} />
          </button>
        </div>
      ) : null}

      <aside
        className={`cg-sidebar${open ? " open" : " closed"}`}
        aria-hidden={!open}
      >
        <div className="cg-side-header">
          <button
            type="button"
            className="cg-logo"
            title="Kryptos"
            onClick={() => router.push("/")}
          >
            <KryptosLogo size={28} />
          </button>
          <div className="cg-side-icons">
            <button
              type="button"
              className="cg-icon-btn"
              title="Search chats"
              aria-label="Search"
            >
              <IconSearch size={18} />
            </button>
            <button
              type="button"
              className="cg-icon-btn"
              title="Close sidebar"
              aria-label="Close sidebar"
              onClick={onClose}
            >
              <IconPanelLeft size={18} />
            </button>
          </div>
        </div>

        <div className="cg-side-scroll">
          <Link href="/" className="cg-side-item">
            <span className="ico">
              <KryptosLogo size={ICON} />
            </span>
            Dashboard
          </Link>
          <button type="button" className="cg-side-item active" onClick={newChat}>
            <span className="ico">
              <IconNewChat size={ICON} />
            </span>
            New chat
          </button>
          <Link
            href="/vault"
            className={`cg-side-item${pathname.startsWith("/vault") ? " active" : ""}`}
          >
            <span className="ico">
              <IconVault size={ICON} />
            </span>
            Vault
          </Link>
          <Link
            href="/profiles"
            className={`cg-side-item${pathname.startsWith("/profiles") ? " active" : ""}`}
          >
            <span className="ico">
              <IconCiphers size={ICON} />
            </span>
            Ciphers
          </Link>
          <Link
            href="/settings"
            className={`cg-side-item${pathname.startsWith("/settings") ? " active" : ""}`}
          >
            <span className="ico">
              <IconSettings size={ICON} />
            </span>
            Settings
          </Link>

          <div className="cg-side-section">Chats</div>
          {threads.length === 0 ? (
            <div
              className="muted"
              style={{ fontSize: "0.8rem", padding: "8px 12px" }}
            >
              No chats yet
            </div>
          ) : (
            threads.map((t) => (
              <div
                key={t.id}
                className={`cg-thread${activeThreadId === t.id ? " active" : ""}`}
              >
                <button
                  type="button"
                  className="title"
                  onClick={() => router.push(`/chat?id=${t.id}`)}
                >
                  {t.title}
                </button>
                <button
                  type="button"
                  className="del"
                  title="Delete"
                  onClick={() => {
                    deleteThread(t.id);
                    refresh();
                    if (activeThreadId === t.id) router.push("/chat");
                  }}
                >
                  <IconTrash size={16} />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="cg-side-footer">
          <Link href="/settings" className="cg-side-item">
            <span className="ico">
              <IconKey size={ICON} />
            </span>
            {hostReady ? "Host API" : "No host key"}
          </Link>
          <div className="cg-promo">
            <strong>
              {hostReady ? "Using host API key" : "Add keys to .env"}
            </strong>
            <p>
              {hostReady
                ? `Server .env · ${providers.join(", ") || "ready"}. Visitors never enter a key.`
                : "Set XAI_API_KEY / GROQ_API_KEY / GEMINI_API_KEY in .env and restart dev."}
            </p>
            <Link
              href="/settings"
              className={`cg-login-btn${hostReady ? " ok" : ""}`}
            >
              {hostReady ? "Hackathon mode on" : "How to configure"}
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
