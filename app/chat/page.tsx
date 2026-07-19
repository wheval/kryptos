"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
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
  fetchHostLlmStatus,
  hasLlmCredentials,
  loadLlmSettings,
  missingLlmMessage,
  purgeLegacyKeyStorage,
  type LlmMessage,
} from "@/lib/llm";
import { addMemory, addSeal, selectContext } from "@/lib/vault/local";
import {
  createThread,
  loadMessages,
  saveMessages,
  type StoredMessage,
} from "@/lib/chat/history";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
    void fetchHostLlmStatus(true).then(() => {
      setLlmReady(hasLlmCredentials(loadLlmSettings()));
    });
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
      await fetchHostLlmStatus();
      const llm = loadLlmSettings();
      // Host .env keys are enough — no browser key required

      const id = ensureThread();
      const result = conceal(raw, cipher);
      setPreview(result);

      let systemExtra = "";
      if (useVault) {
        const ctx = selectContext(result.redacted, 3);
        if (ctx.length) {
          systemExtra =
            "\n\nPrivate vault context:\n" +
            ctx.map((m, i) => `${i + 1}. [${m.title}] ${m.content}`).join("\n");
        }
      }

      const llmMessages: LlmMessage[] = [
        {
          role: "system",
          content:
            "You are Kryptos, a helpful assistant. The user prompt was privacy-filtered. Placeholders like [KRYPTOS:…] hide sensitive data. Do not ask for raw secrets." +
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
      if (taRef.current) taRef.current.style.height = "auto";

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

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* ignore */
    }
  }

  async function saveLastToVault() {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    const lastAsst = [...messages].reverse().find((m) => m.role === "assistant");
    if (!lastUser) return;
    try {
      await addMemory({
        title: `Chat ${new Date().toLocaleString()}`,
        content: `Q: ${lastUser.redacted ?? lastUser.content}\nA: ${lastAsst?.content ?? ""}`.slice(
          0,
          4000,
        ),
        cipherId: cipher.id,
        cipherHash: preview?.cipherHashPreview ?? cipher.id,
      });
    } catch (e) {
      setError(String(e));
    }
  }

  const empty = messages.length === 0;

  const composer = (
    <div className="cg-composer-center">
      {error ? <div className="cg-alert error">{error}</div> : null}
      <div className="cg-chips">
        <Select
          value={cipherId}
          onValueChange={(v) => {
            setCipherId(v);
            setActiveCipherId(v);
          }}
        >
          <SelectTrigger className="h-8 w-[140px] rounded-full border-border bg-transparent text-xs">
            <SelectValue placeholder="Cipher" />
          </SelectTrigger>
          <SelectContent>
            {ciphers.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="button"
          size="sm"
          variant={useVault ? "secondary" : "outline"}
          className="h-8 text-xs"
          onClick={() => setUseVault((v) => !v)}
        >
          Vault {useVault ? "on" : "off"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant={autoSeal ? "secondary" : "outline"}
          className="h-8 text-xs"
          onClick={() => setAutoSeal((v) => !v)}
        >
          Seal {autoSeal ? "on" : "off"}
        </Button>
        {preview && preview.matches.length > 0 ? (
          <Badge variant="outline">{preview.matches.length} concealed</Badge>
        ) : null}
      </div>
      <div className="cg-composer">
        <button
          type="button"
          className="cg-plus"
          title="Options"
          aria-label="Options"
          onClick={() => void saveLastToVault()}
        >
          +
        </button>
        <textarea
          ref={taRef}
          rows={1}
          placeholder="Ask anything"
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
        <div className="cg-composer-actions">
          {prompt.trim() ? (
            <button
              type="button"
              className="cg-send"
              disabled={busy}
              aria-label="Send"
              onClick={() => void onSend()}
            >
              ↑
            </button>
          ) : (
            <button type="button" className="cg-voice" disabled title="Voice (soon)">
              ⌖ Voice
            </button>
          )}
        </div>
      </div>
      <p className="cg-disclaimer">
        Kryptos is AI and can make mistakes. Sensitive data is redacted on-device
        before the model. API keys stay in session memory only.
      </p>
    </div>
  );

  return (
    <>
      <div className="cg-scroll">
        {empty ? (
          <div className="cg-hero">
            <h1>Start prompting privately</h1>
            {!llmReady ? (
              <div className="cg-alert" style={{ marginBottom: 20 }}>
                {missingLlmMessage()}
              </div>
            ) : null}
            {/* Composer sits under hero on empty state, like ChatGPT */}
            <div style={{ width: "100%", maxWidth: "48rem" }}>{composer}</div>
          </div>
        ) : (
          <div className="cg-scroll-inner">
            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="cg-turn user">
                  <div>
                    <div className="cg-user-bubble">
                      {m.redacted ?? m.content}
                    </div>
                    {m.matchCount != null && m.matchCount > 0 ? (
                      <div className="cg-user-meta">
                        {m.matchCount} field(s) concealed
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="cg-turn assistant">
                  <div>
                    <div className="cg-assistant-text">{m.content}</div>
                    <div className="cg-assistant-meta">
                      <button
                        type="button"
                        title="Copy"
                        onClick={() => void copyText(m.content)}
                      >
                        ⎘
                      </button>
                    </div>
                  </div>
                </div>
              ),
            )}
            {busy ? (
              <div className="cg-turn assistant">
                <div className="cg-thinking">Thinking…</div>
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {!empty ? (
        <div className="cg-composer-dock">{composer}</div>
      ) : null}
    </>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={<div className="cg-scroll" />}>
      <ChatInner />
    </Suspense>
  );
}
