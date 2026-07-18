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
};

export function ChatSidebar({ open, onClose, activeThreadId }: Props) {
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
    onClose();
  }

  return (
    <>
      {open ? (
        <div className="cg-backdrop" onClick={onClose} aria-hidden />
      ) : null}
      <aside className={`cg-sidebar${open ? " open" : ""}`}>
        <div className="cg-side-header">
          <button
            type="button"
            className="cg-logo"
            title="Kryptos"
            onClick={() => {
              router.push("/chat");
              onClose();
            }}
          >
            K
          </button>
          <div className="cg-side-icons">
            <button type="button" className="cg-icon-btn" title="Search" aria-label="Search">
              ⌕
            </button>
            <button
              type="button"
              className="cg-icon-btn"
              title="Close sidebar"
              aria-label="Close sidebar"
              onClick={onClose}
            >
              ⊏
            </button>
          </div>
        </div>

        <div className="cg-side-scroll">
          <button type="button" className="cg-side-item active" onClick={newChat}>
            <span className="ico">✎</span>
            New chat
          </button>
          <Link
            href="/vault"
            className={`cg-side-item${pathname.startsWith("/vault") ? " active" : ""}`}
            onClick={onClose}
          >
            <span className="ico">▣</span>
            Vault
          </Link>
          <Link
            href="/profiles"
            className={`cg-side-item${pathname.startsWith("/profiles") ? " active" : ""}`}
            onClick={onClose}
          >
            <span className="ico">◈</span>
            Ciphers
          </Link>
          <Link
            href="/settings"
            className={`cg-side-item${pathname.startsWith("/settings") ? " active" : ""}`}
            onClick={onClose}
          >
            <span className="ico">⚙</span>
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
                  onClick={() => {
                    router.push(`/chat?id=${t.id}`);
                    onClose();
                  }}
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
                  ×
                </button>
              </div>
            ))
          )}
        </div>

        <div className="cg-side-footer">
          <Link href="/settings" className="cg-side-item" onClick={onClose}>
            <span className="ico">⚙</span>
            Settings
          </Link>
          <div className="cg-promo">
            <strong>
              {keyOk ? "Session key active" : "API key required"}
            </strong>
            <p>
              {keyOk
                ? `Key in memory only · ${keyMask}`
                : "Keys are never saved to disk. Paste a key for this tab in Settings."}
            </p>
            <Link
              href="/settings"
              className={`cg-login-btn${keyOk ? " ok" : ""}`}
              onClick={onClose}
            >
              {keyOk ? keyMask : "Add API key"}
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
