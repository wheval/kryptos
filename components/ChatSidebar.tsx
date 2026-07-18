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

type Props = {
  open: boolean;
  onClose: () => void;
  activeThreadId?: string | null;
  onThreadsChange?: () => void;
};

const NAV = [
  { href: "/vault", label: "Vault & Seals" },
  { href: "/profiles", label: "Ciphers" },
  { href: "/settings", label: "Settings" },
];

export function ChatSidebar({
  open,
  onClose,
  activeThreadId,
  onThreadsChange,
}: Props) {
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
    const id = setInterval(refresh, 1500);
    return () => clearInterval(id);
  }, []);

  function newChat() {
    const t = createThread();
    onThreadsChange?.();
    refresh();
    router.push(`/chat?id=${t.id}`);
    onClose();
  }

  return (
    <>
      {open ? (
        <div
          className="gpt-sidebar-backdrop"
          onClick={onClose}
          aria-hidden
        />
      ) : null}
      <aside className={`gpt-sidebar${open ? " open" : ""}`}>
        <div className="gpt-sidebar-top">
          <button type="button" className="gpt-new-chat" onClick={newChat}>
            <span aria-hidden>+</span>
            New chat
          </button>
          <nav className="gpt-nav-links">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`gpt-nav-link${pathname.startsWith(n.href) ? " active" : ""}`}
                onClick={onClose}
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="gpt-thread-list">
          <div className="gpt-thread-label">Chats</div>
          {threads.length === 0 ? (
            <div
              className="muted"
              style={{ fontSize: "0.8rem", padding: "0.5rem 0.65rem" }}
            >
              No chats yet
            </div>
          ) : (
            threads.map((t) => (
              <div
                key={t.id}
                className={`gpt-thread${activeThreadId === t.id ? " active" : ""}`}
                role="button"
                tabIndex={0}
                onClick={() => {
                  router.push(`/chat?id=${t.id}`);
                  onClose();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    router.push(`/chat?id=${t.id}`);
                    onClose();
                  }
                }}
              >
                <span className="gpt-thread-title">{t.title}</span>
                <button
                  type="button"
                  className="gpt-thread-del"
                  title="Delete"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteThread(t.id);
                    refresh();
                    onThreadsChange?.();
                    if (activeThreadId === t.id) router.push("/chat");
                  }}
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>

        <div className="gpt-sidebar-bottom">
          <div
            className={`gpt-key-pill${keyOk ? " ok" : ""}`}
          >
            {keyOk
              ? `Session key · ${keyMask}`
              : "No API key · open Settings"}
          </div>
          <div className="gpt-user-row">
            <div className="gpt-avatar">K</div>
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>Kryptos</div>
              <div className="muted" style={{ fontSize: "0.7rem" }}>
                Privacy layer · Midnight
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
