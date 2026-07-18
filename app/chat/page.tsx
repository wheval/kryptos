"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { conceal, sha256Hex, type ConcealResult } from "@/lib/conceal";
import {
  getActiveCipher,
  getActiveCipherId,
  loadCiphers,
  setActiveCipherId,
} from "@/lib/profiles/ciphers";
import {
  chatCompletion,
  hasLlmCredentials,
  loadLlmSettings,
  missingLlmMessage,
  purgeLegacyKeyStorage,
  type LlmMessage,
} from "@/lib/llm";
import {
  addMemory,
  addSeal,
  selectContext,
} from "@/lib/vault/local";
import {
  createThread,
  loadMessages,
  saveMessages,
  type StoredMessage,
} from "@/lib/chat/history";

const SUGGESTIONS = [
  "Help me prepare talking points without exposing client emails or phone numbers.",
  "Summarize this situation while keeping personal identifiers private.",
  "Draft a follow-up email — I'll paste details that may contain PII.",
  "Explain a concept clearly; I'll share work context you should redact.",
];

function ChatInner() {
  const router = useRouter();
  const search = useSearchParams();
  const threadId = search.get("id");

  const [ciphers, setCiphers] = useState(loadCiphers());
  const [cipherId, setCipherId] = useState("everyday");
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<StoredMessage[]>([]);
  const [preview, setPreview] = useState<ConcealResult | null>(null);
  const [useVault, setUseVault] = useState(true);
  const [autoSeal, setAutoSeal] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [llmReady, setLlmReady] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  const cipher = useMemo(
    () => ciphers.find((c) => c.id === cipherId) ?? getActiveCipher(),
    [ciphers, cipherId],
  );

  const ensureThread = useCallback(() => {
    if (threadId) return threadId;
    const t = createThread();
    router.replace(`/chat?id=${t.id}`);
    return t.id;
  }, [threadId, router]);

  useEffect(() => {
    purgeLegacyKeyStorage();
    setCiphers(loadCiphers());
    setCipherId(getActiveCipherId());
    setLlmReady(hasLlmCredentials(loadLlmSettings()));
  }, []);

  useEffect(() => {
    if (!threadId) {
      setMessages([]);
      return;
    }
    setMessages(loadMessages(threadId));
  }, [threadId]);

  useEffect(() => {
    if (prompt.trim()) setPreview(conceal(prompt, cipher));
    else setPreview(null);
  }, [prompt, cipher]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  function resizeTa() {
    const el = taRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }

  async function onSend(text?: string) {
    const raw = (text ?? prompt).trim();
    if (!raw || busy) return;

    setBusy(true);
    setError(null);
    try {
      const llm = loadLlmSettings();
      if (!hasLlmCredentials(llm)) {
        throw new Error(missingLlmMessage(llm));
      }

      const id = ensureThread();
      const result = conceal(raw, cipher);
      setPreview(result);

      let systemExtra = "";
      if (useVault) {
        const ctx = selectContext(result.redacted, 3);
        if (ctx.length) {
          systemExtra =
            "\n\nPrivate vault context (user-owned):\n" +
            ctx.map((m, i) => `${i + 1}. [${m.title}] ${m.content}`).join("\n");
        }
      }

      const llmMessages: LlmMessage[] = [
        {
          role: "system",
          content:
            "You are a helpful assistant. The user prompt was privacy-filtered by Kryptos. Placeholders like [KRYPTOS:…] hide sensitive data. Do not ask for raw secrets." +
            systemExtra,
        },
        { role: "user", content: result.redacted },
      ];

      const userMsg: StoredMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: raw,
        redacted: result.redacted,
        matchCount: result.matches.length,
        createdAt: Date.now(),
      };

      const next = [...loadMessages(id), userMsg];
      setMessages(next);
      saveMessages(id, next);
      setPrompt("");
      if (taRef.current) {
        taRef.current.style.height = "auto";
      }

      const reply = await chatCompletion(llmMessages, llm);
      const asst: StoredMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: reply,
        createdAt: Date.now(),
      };
      const withAsst = [...next, asst];
      setMessages(withAsst);
      saveMessages(id, withAsst);

      if (autoSeal) {
        const sessionHash = await sha256Hex(
          result.redacted + "|" + result.cipherHashPreview + "|" + Date.now(),
        );
        await addSeal({
          cipherId: cipher.id,
          cipherHash: result.cipherHashPreview,
          sessionHash,
        });
      }
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
      setLlmReady(hasLlmCredentials(loadLlmSettings()));
    }
  }

  async function saveLastToVault() {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    const lastAsst = [...messages].reverse().find((m) => m.role === "assistant");
    if (!lastUser) return;
    setBusy(true);
    try {
      const content = `Q: ${lastUser.redacted ?? lastUser.content}\nA: ${lastAsst?.content ?? ""}`;
      await addMemory({
        title: `Chat ${new Date().toLocaleString()}`,
        content: content.slice(0, 4000),
        cipherId: cipher.id,
        cipherHash: preview?.cipherHashPreview ?? cipher.id,
      });
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  const empty = messages.length === 0;

  return (
    <>
      <div className="gpt-messages">
        {empty ? (
          <div className="gpt-empty">
            <div
              className="gpt-avatar"
              style={{ width: 48, height: 48, fontSize: "1.1rem" }}
            >
              K
            </div>
            <h1>What can I help with?</h1>
            <p>
              Kryptos conceals sensitive details on your device before the model
              sees them. API keys stay in memory only — never localStorage.
            </p>
            {!llmReady ? (
              <div className="gpt-alert error" style={{ maxWidth: "28rem" }}>
                {missingLlmMessage()}{" "}
                <a href="/settings" style={{ textDecoration: "underline" }}>
                  Settings
                </a>
              </div>
            ) : null}
            <div className="gpt-suggestions">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="gpt-suggestion"
                  onClick={() => void onSend(s)}
                  disabled={busy || !llmReady}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="gpt-messages-inner">
            {messages.map((m) => (
              <div key={m.id} className={`gpt-msg ${m.role}`}>
                <div className="gpt-msg-avatar">
                  {m.role === "user" ? "You" : "K"}
                </div>
                <div>
                  <div className="gpt-msg-body">
                    {m.role === "user" && m.redacted ? m.redacted : m.content}
                  </div>
                  {m.role === "user" && m.matchCount != null ? (
                    <div className="gpt-msg-meta">
                      {m.matchCount} field(s) concealed · cipher {cipher.name}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            {busy ? (
              <div className="gpt-msg assistant">
                <div className="gpt-msg-avatar">K</div>
                <div className="gpt-msg-body muted">Thinking…</div>
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="gpt-composer-wrap">
        {error ? <div className="gpt-alert error">{error}</div> : null}

        <div className="gpt-toolbar">
          <label className="gpt-chip active">
            <select
              value={cipherId}
              onChange={(e) => {
                setCipherId(e.target.value);
                setActiveCipherId(e.target.value);
              }}
            >
              {ciphers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={`gpt-chip${useVault ? " active" : ""}`}
            onClick={() => setUseVault((v) => !v)}
          >
            Vault context {useVault ? "on" : "off"}
          </button>
          <button
            type="button"
            className={`gpt-chip${autoSeal ? " active" : ""}`}
            onClick={() => setAutoSeal((v) => !v)}
          >
            Auto-seal {autoSeal ? "on" : "off"}
          </button>
          {messages.length > 0 ? (
            <button
              type="button"
              className="gpt-chip"
              disabled={busy}
              onClick={() => void saveLastToVault()}
            >
              Save to vault
            </button>
          ) : null}
          {preview && preview.matches.length > 0 ? (
            <span className="gpt-chip" style={{ cursor: "default" }}>
              {preview.matches.length} to conceal
            </span>
          ) : null}
        </div>

        <div className="gpt-composer">
          <textarea
            ref={taRef}
            rows={1}
            placeholder="Message Kryptos…"
            value={prompt}
            disabled={busy}
            onChange={(e) => {
              setPrompt(e.target.value);
              resizeTa();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void onSend();
              }
            }}
          />
          <button
            type="button"
            className="gpt-send"
            disabled={busy || !prompt.trim() || !llmReady}
            aria-label="Send"
            onClick={() => void onSend()}
          >
            ↑
          </button>
        </div>
        <p className="gpt-footer-note">
          Kryptos can make mistakes. Sensitive data is redacted locally before
          the model. Keys are session-only (not stored on disk).
        </p>
      </div>
    </>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="gpt-messages" />}>
      <ChatInner />
    </Suspense>
  );
}
