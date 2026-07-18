"use client";

import { useEffect, useState } from "react";
import {
  deleteNote,
  listNotes,
  proveNoteOwnership,
  type VaultNote,
} from "@/lib/vault/store";

export default function VaultPage() {
  const [notes, setNotes] = useState<VaultNote[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function refresh() {
    setNotes(await listNotes());
  }

  useEffect(() => {
    refresh().catch(() => undefined);
  }, []);

  async function onProve(note: VaultNote) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await proveNoteOwnership(note);
      setMsg(res.message);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1>Memory vault</h1>
      <p className="muted">
        Note bodies stay encrypted in your browser. Midnight (or mock ledger) holds
        content commitments + ownership hashes for attestation.
      </p>

      <div className="trust">
        <div>
          <strong>Local</strong>
          AES-GCM encrypted body
        </div>
        <div>
          <strong>Chain</strong>
          contentCommit · profileHash · ownerHash
        </div>
        <div>
          <strong>Mode</strong>
          Mock ZK by default — see docs/architecture
        </div>
      </div>

      {notes.length === 0 ? (
        <div className="card">
          <p className="muted">
            No notes yet. Use <a href="/chat">Protected chat</a> → Save reply to vault.
          </p>
        </div>
      ) : (
        notes.map((n) => (
          <div key={n.id} className="card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <h3 style={{ margin: 0 }}>{n.title}</h3>
              <span className="badge">{n.mockOnChain ? "mock chain" : "chain"}</span>
            </div>
            <p className="muted" style={{ fontSize: "0.85rem" }}>
              entry #{n.chainEntryId} · profile {n.profileId} ·{" "}
              {new Date(n.createdAt).toLocaleString()}
            </p>
            <pre
              style={{
                whiteSpace: "pre-wrap",
                fontFamily: "var(--mono)",
                fontSize: "0.85rem",
                background: "var(--bg)",
                padding: "0.75rem",
                borderRadius: 8,
                border: "1px solid var(--border)",
              }}
            >
              {n.body}
            </pre>
            <p className="muted" style={{ fontSize: "0.75rem" }}>
              contentCommit: {n.contentCommit.slice(0, 24)}… · profileHash:{" "}
              {n.profileHash.slice(0, 16)}…
            </p>
            <div className="row">
              <button type="button" className="primary" disabled={busy} onClick={() => onProve(n)}>
                Prove ownership
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  deleteNote(n.id);
                  refresh();
                }}
              >
                Delete local
              </button>
            </div>
          </div>
        ))
      )}

      {msg && <p className="success">{msg}</p>}
    </div>
  );
}
