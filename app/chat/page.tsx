"use client";

import { useEffect, useMemo, useState } from "react";
import { conceal, hasHighFindings } from "@/lib/conceal/pipeline";
import type { ConcealResult } from "@/lib/conceal/types";
import { PRESET_PROFILES } from "@/lib/profiles/presets";
import type { CipherProfile, ProfileId } from "@/lib/profiles/types";
import {
  ACTIVE_PROFILE_KEY,
  PROFILE_STORAGE_KEY,
} from "@/lib/profiles/types";
import {
  getProvider,
  loadLlmSettings,
  type ChatMessage,
} from "@/lib/llm";
import { addNote, listNotes, type VaultNote } from "@/lib/vault/store";

const SAMPLE = `Debug my app. Here's my .env:

OPENAI_API_KEY=sk-abc1234567890xyzabcdefghij
DATABASE_URL=postgres://admin:s3cret@db.internal:5432/app

Also email the customer alice@acme-demo.com at +1 555-123-4567 about CUS-99821.
Project Nightshade launch is confidential.`;

export default function ChatPage() {
  const [profiles, setProfiles] = useState<CipherProfile[]>(PRESET_PROFILES);
  const [profileId, setProfileId] = useState<ProfileId>("developer");
  const [draft, setDraft] = useState(SAMPLE);
  const [result, setResult] = useState<ConcealResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [vaultNotes, setVaultNotes] = useState<VaultNote[]>([]);
  const [injectIds, setInjectIds] = useState<string[]>([]);
  const [saveTitle, setSaveTitle] = useState("Session note");
  const [status, setStatus] = useState<string | null>(null);

  const profile = useMemo(
    () => profiles.find((p) => p.id === profileId) ?? profiles[0],
    [profiles, profileId]
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) setProfiles(JSON.parse(raw));
      const active = localStorage.getItem(ACTIVE_PROFILE_KEY) as ProfileId | null;
      if (active) setProfileId(active);
    } catch {
      /* ignore */
    }
    listNotes().then(setVaultNotes).catch(() => undefined);
  }, []);

  async function runConceal() {
    setError(null);
    setStatus(null);
    const r = await conceal(draft, profile);
    setResult(r);
  }

  async function send() {
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const r = result ?? (await conceal(draft, profile));
      setResult(r);
      if (profile.mode === "block" && hasHighFindings(r)) {
        setError("Block mode: approve/remove high findings before send.");
        setBusy(false);
        return;
      }

      let userContent = r.cleaned;
      if (injectIds.length) {
        const selected = vaultNotes.filter((n) => injectIds.includes(n.id));
        if (selected.length) {
          const block = selected
            .map((n) => `### ${n.title}\n${n.body}`)
            .join("\n\n");
          userContent =
            `[Private vault context — user-allowed notes]\n${block}\n\n---\n\n${userContent}`;
        }
      }

      const nextMessages: ChatMessage[] = [
        ...messages,
        {
          role: "system",
          content:
            "You are a helpful assistant. The user may send cryptonyms like [CRYPTO:…]. Do not ask them to reveal the originals.",
        },
        { role: "user", content: userContent },
      ];

      const settings = loadLlmSettings();
      const provider = getProvider(settings.provider, settings.groqKey);
      const reply = await provider.complete(nextMessages);
      setMessages([
        ...messages,
        { role: "user", content: userContent },
        { role: "assistant", content: reply },
      ]);
      setStatus(`Sent via ${provider.label}. Model only saw the cleaned prompt.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function saveToVault() {
    if (!result) {
      setError("Run Conceal first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // Prefer a short sanitized summary, not the full original
      const body =
        messages.filter((m) => m.role === "assistant").slice(-1)[0]?.content ||
        result.cleaned.slice(0, 500);
      const note = await addNote({
        title: saveTitle || "Note",
        body,
        profileId: profile.id,
        profileHash: result.profileHash,
      });
      const notes = await listNotes();
      setVaultNotes(notes);
      setStatus(
        `Saved to vault (entry #${note.chainEntryId}${note.mockOnChain ? ", mock chain" : ""}).`
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1>Protected chat</h1>
      <p className="muted">
        Conceal runs locally. The model only receives cleaned text (+ optional vault notes you
        allow).
      </p>

      <div className="card">
        <div className="row">
          <div style={{ flex: 1, minWidth: 180 }}>
            <label>Cipher profile</label>
            <select
              value={profileId}
              onChange={(e) => {
                const id = e.target.value as ProfileId;
                setProfileId(id);
                localStorage.setItem(ACTIVE_PROFILE_KEY, id);
                setResult(null);
              }}
            >
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div style={{ flex: 2 }}>
            <label className="muted">{profile.description}</label>
            <div className="row">
              <span className="badge">{profile.mode} mode</span>
              {profile.detectors.map((d) => (
                <span key={d} className="badge">
                  {d}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {vaultNotes.length > 0 && (
        <div className="card">
          <h3>Inject vault context</h3>
          <p className="muted">Select notes to attach after concealment.</p>
          {vaultNotes.map((n) => (
            <label key={n.id} style={{ display: "flex", gap: 8, marginBottom: 6 }}>
              <input
                type="checkbox"
                checked={injectIds.includes(n.id)}
                onChange={(e) => {
                  setInjectIds((ids) =>
                    e.target.checked ? [...ids, n.id] : ids.filter((x) => x !== n.id)
                  );
                }}
                style={{ width: "auto" }}
              />
              <span>
                {n.title}{" "}
                <span className="badge">{n.mockOnChain ? "mock" : "chain"}</span>
              </span>
            </label>
          ))}
        </div>
      )}

      <div className="card">
        <label>Your prompt (may contain secrets)</label>
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} />
        <div className="row" style={{ marginTop: "0.75rem" }}>
          <button type="button" onClick={runConceal}>
            Conceal
          </button>
          <button type="button" className="primary" disabled={busy} onClick={send}>
            {busy ? "Working…" : "Conceal & send"}
          </button>
          <button type="button" className="ghost" onClick={() => setDraft(SAMPLE)}>
            Load sample
          </button>
        </div>
      </div>

      {result && (
        <div className="card">
          <h3>
            Findings{" "}
            <span className="badge">{result.findings.length}</span>
          </h3>
          {result.findings.length === 0 ? (
            <p className="muted">No matches for this profile.</p>
          ) : (
            <div className="findings">
              {result.findings.map((f) => (
                <div key={f.id} className="finding">
                  <span className={`badge ${f.severity}`}>{f.severity}</span> {f.label}:{" "}
                  <code>{f.original.slice(0, 48)}</code> → {f.cryptonym}
                </div>
              ))}
            </div>
          )}
          <h3 style={{ marginTop: "1rem" }}>Cleaned prompt (model will see this)</h3>
          <textarea readOnly value={result.cleaned} />
          <p className="muted" style={{ fontSize: "0.8rem" }}>
            profileHash: {result.profileHash.slice(0, 16)}…
          </p>
        </div>
      )}

      {messages.length > 0 && (
        <div className="card">
          <h3>Conversation</h3>
          <div className="messages">
            {messages
              .filter((m) => m.role !== "system")
              .map((m, i) => (
                <div key={i} className={`msg ${m.role}`}>
                  <div className="role">{m.role}</div>
                  {m.content}
                </div>
              ))}
          </div>
          <div className="row" style={{ marginTop: "0.75rem" }}>
            <input
              style={{ maxWidth: 220 }}
              value={saveTitle}
              onChange={(e) => setSaveTitle(e.target.value)}
              placeholder="Note title"
            />
            <button type="button" disabled={busy} onClick={saveToVault}>
              Save reply to vault
            </button>
          </div>
        </div>
      )}

      {error && <p className="error">{error}</p>}
      {status && <p className="success">{status}</p>}
    </div>
  );
}
