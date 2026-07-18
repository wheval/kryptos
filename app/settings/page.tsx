"use client";

import { useEffect, useState } from "react";
import {
  clearSessionSecrets,
  hasSessionKey,
  loadPrefs,
  maskKey,
  purgeLegacyKeyStorage,
  savePrefs,
  setSessionSecrets,
  getSessionSecrets,
  type LlmProviderId,
} from "@/lib/llm";

export default function SettingsPage() {
  const [provider, setProvider] = useState<LlmProviderId>("xai");
  const [model, setModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [sessionActive, setSessionActive] = useState(false);
  const [mask, setMask] = useState("");

  useEffect(() => {
    purgeLegacyKeyStorage();
    const prefs = loadPrefs();
    setProvider(prefs.provider);
    setModel(prefs.model ?? "");
    setSessionActive(hasSessionKey());
    const s = getSessionSecrets();
    setMask(s?.apiKey ? maskKey(s.apiKey) : "");
  }, []);

  function onSave() {
    savePrefs({
      provider,
      model: model || undefined,
    });
    if (apiKey.trim()) {
      setSessionSecrets({
        provider,
        apiKey: apiKey.trim(),
        model: model || undefined,
      });
      setApiKey(""); // clear from input DOM state after capture to memory
      setSessionActive(true);
      setMask(maskKey(apiKey.trim()));
      setStatus(
        "Key held in this tab’s memory only. Not written to localStorage, disk, or cookies. Cleared when you close the tab or click Clear.",
      );
    } else if (hasSessionKey()) {
      const prev = getSessionSecrets();
      if (prev) {
        setSessionSecrets({
          provider,
          apiKey: prev.apiKey,
          model: model || undefined,
        });
      }
      setStatus("Preferences saved. Existing session key kept in memory.");
    } else {
      setStatus("Preferences saved. Still need an API key for this session.");
    }
  }

  function onClear() {
    clearSessionSecrets();
    setSessionActive(false);
    setMask("");
    setApiKey("");
    setStatus("Session key cleared from memory.");
  }

  return (
    <div className="gpt-page">
      <div className="gpt-page-inner">
        <h1>Settings</h1>
        <p className="sub">
          API keys are <strong>never</strong> stored in localStorage. They live
          only in RAM for this browser tab and are sent only to our{" "}
          <span className="mono">/api/chat</span> proxy (never logged). Prefer
          server env <span className="mono">XAI_API_KEY</span> in production.
        </p>

        <div className="card stack">
          <h2>API key (session memory)</h2>
          <div className="row">
            <span className={`pill ${sessionActive ? "ok" : "warn"}`}>
              {sessionActive ? `in memory · ${mask}` : "no key in memory"}
            </span>
          </div>

          <label className="field">
            Provider
            <select
              value={provider}
              onChange={(e) => {
                setProvider(e.target.value as LlmProviderId);
                setModel("");
              }}
            >
              <option value="xai">xAI Grok</option>
              <option value="groq">Groq</option>
              <option value="gemini">Google Gemini</option>
            </select>
          </label>

          {provider === "xai" ? (
            <p className="muted" style={{ margin: 0, fontSize: "0.82rem" }}>
              Key from{" "}
              <a href="https://console.x.ai" target="_blank" rel="noreferrer">
                console.x.ai
              </a>
            </p>
          ) : null}
          {provider === "groq" ? (
            <p className="muted" style={{ margin: 0, fontSize: "0.82rem" }}>
              Key from{" "}
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noreferrer"
              >
                console.groq.com
              </a>
            </p>
          ) : null}
          {provider === "gemini" ? (
            <p className="muted" style={{ margin: 0, fontSize: "0.82rem" }}>
              Key from{" "}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
              >
                aistudio.google.com
              </a>
            </p>
          ) : null}

          <label className="field">
            API key (paste once per session)
            <input
              type="password"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                sessionActive
                  ? "•••• leave blank to keep current session key"
                  : provider === "xai"
                    ? "xai-…"
                    : "paste key…"
              }
            />
          </label>

          <label className="field">
            Model (optional)
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={
                provider === "xai"
                  ? "grok-4-1-fast-non-reasoning"
                  : provider === "groq"
                    ? "llama-3.3-70b-versatile"
                    : "gemini-2.0-flash"
              }
            />
          </label>

          <div className="row">
            <button type="button" className="btn btn-primary" onClick={onSave}>
              Save to session
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={onClear}
              disabled={!sessionActive}
            >
              Clear key from memory
            </button>
          </div>

          {status ? <div className="alert info">{status}</div> : null}

          <div className="alert info">
            <strong>Security model:</strong> localStorage only holds provider
            preference (no secrets). Chat history stores message text you
            generate — not API keys. For max safety use server env keys and
            never paste client keys.
          </div>
        </div>
      </div>
    </div>
  );
}
