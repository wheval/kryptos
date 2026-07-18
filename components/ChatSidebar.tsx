"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createThread,
  deleteThread,
  loadThreads,
  type ChatThread,
} from "@/lib/chat/history";
import { hasSessionKey, maskKey, getSessionSecrets } from "@/lib/llm";
import { useEffect, useState } from "react";
import {
  IconCiphers,
  IconKey,
  IconKryptos,
  IconNewChat,
  IconPanelLeft,
  IconSearch,
  IconSettings,
  IconTrash,
  IconVault,
} from "./Icons";

type Props = {
  open: boolean;
  onClose: () => void;
  onOpen: () => void;
  activeThreadId?: string | null;
};

const ICON = 26;

export function ChatSidebar({ open, onClose, onOpen, activeThreadId }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [keyOk, setKeyOk] = useState(false);
  const [keyMask, setKeyMask] = useState("");

  const refresh = () => {
    setThreads(loadThreads());
    setKeyOk(hasSessionKey());
    const s = getSessionSecrets();
    setKeyMask(s?.apiKey ? maskKey(s.apiKey) : "");
  };

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 2000);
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

      {/* Collapsed rail — reopen control */}
      {!open ? (
        <div className="cg-sidebar-rail">
          <button
            type="button"
            className="cg-icon-btn huge"
            title="Open sidebar"
            aria-label="Open sidebar"
            onClick={onOpen}
          >
            <IconPanelLeft size={28} />
          </button>
          <button
            type="button"
            className="cg-icon-btn huge"
            title="New chat"
            aria-label="New chat"
            onClick={newChat}
          >
            <IconNewChat size={28} />
          </button>
          <button
            type="button"
            className="cg-icon-btn huge"
            title="Kryptos home"
            aria-label="Home"
            onClick={() => router.push("/chat")}
          >
            <IconKryptos size={30} />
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
            onClick={() => router.push("/chat")}
          >
            <IconKryptos size={34} />
          </button>
          <div className="cg-side-icons">
            <button
              type="button"
              className="cg-icon-btn huge"
              title="Search chats"
              aria-label="Search"
            >
              <IconSearch size={26} />
            </button>
            <button
              type="button"
              className="cg-icon-btn huge"
              title="Close sidebar"
              aria-label="Close sidebar"
              onClick={onClose}
            >
              <IconPanelLeft size={26} />
            </button>
          </div>
        </div>

        <div className="cg-side-scroll">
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
                  <IconTrash size={20} />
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
            {keyOk ? "Session key" : "API key"}
          </Link>
          <div className="cg-promo">
            <strong>
              {keyOk ? "Session key active" : "API key required"}
            </strong>
            <p>
              {keyOk
                ? `In memory only · ${keyMask}`
                : "Never saved to disk. Add a key for this tab."}
            </p>
            <Link
              href="/settings"
              className={`cg-login-btn${keyOk ? " ok" : ""}`}
            >
              {keyOk ? keyMask : "Add API key"}
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
