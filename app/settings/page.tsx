"use client";

import { useEffect, useState } from "react";
import {
  loadLlmSettings,
  saveLlmSettings,
  type LlmProviderId,
} from "@/lib/llm";

export default function SettingsPage() {
  const [provider, setProvider] = useState<LlmProviderId>("mock");
  const [groqKey, setGroqKey] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const s = loadLlmSettings();
    setProvider(s.provider);
    setGroqKey(s.groqKey);
  }, []);

  return (
    <div>
      <h1>Settings</h1>
      <p className="muted">
        Keys stay in your browser localStorage. No Kryptos backend required for MVP.
      </p>

      <div className="card">
        <h3>LLM provider</h3>
        <label>Provider</label>
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value as LlmProviderId)}
        >
          <option value="mock">Mock (offline demo)</option>
          <option value="groq">Groq (free tier key)</option>
        </select>

        {provider === "groq" && (
          <>
            <label style={{ marginTop: "0.75rem" }}>Groq API key</label>
            <input
              type="password"
              value={groqKey}
              onChange={(e) => setGroqKey(e.target.value)}
              placeholder="gsk_…"
              autoComplete="off"
            />
            <p className="muted" style={{ fontSize: "0.8rem" }}>
              Get a free key at console.groq.com — never commit it.
            </p>
          </>
        )}

        <div className="row" style={{ marginTop: "1rem" }}>
          <button
            type="button"
            className="primary"
            onClick={() => {
              saveLlmSettings(provider, groqKey);
              setSaved(true);
              setTimeout(() => setSaved(false), 1500);
            }}
          >
            Save
          </button>
          {saved && <span className="success">Saved</span>}
        </div>
      </div>

      <div className="card">
        <h3>Midnight</h3>
        <p className="muted">
          MVP uses <strong>mock vault mode</strong> so demos work without a proof server.
          Compact source lives in <code>contracts/kryptos-vault</code>. Wire live 1AM +
          preprod using MidSkills patterns when ready (see docs/architecture.md).
        </p>
      </div>
    </div>
  );
}
