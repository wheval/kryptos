"use client";

import { useEffect, useState } from "react";
import {
  clearSessionSecrets,
  fetchHostLlmStatus,
  getSessionSecrets,
  hasSessionKey,
  loadPrefs,
  maskKey,
  purgeLegacyKeyStorage,
  savePrefs,
  setSessionSecrets,
  type HostLlmStatus,
  type LlmProviderId,
} from "@/lib/llm";

export default function SettingsPage() {
  const [provider, setProvider] = useState<LlmProviderId>("xai");
  const [model, setModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [host, setHost] = useState<HostLlmStatus | null>(null);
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
    void fetchHostLlmStatus(true).then(setHost);
  }, []);

  function onSavePrefs() {
    savePrefs({ provider, model: model || undefined });
    if (apiKey.trim()) {
      setSessionSecrets({
        provider,
        apiKey: apiKey.trim(),
        model: model || undefined,
      });
      setApiKey("");
      setSessionActive(true);
      setMask(maskKey(apiKey.trim()));
      setStatus(
        "Optional session override saved in memory only. Host .env still preferred when present.",
      );
    } else {
      setStatus("Provider preference saved. Chat uses host .env keys by default.");
    }
  }

  function onClear() {
    clearSessionSecrets();
    setSessionActive(false);
    setMask("");
    setApiKey("");
    setStatus("Session override cleared. Host .env keys still work.");
  }

  return (
    <div className="cg-page">
      <div className="cg-page-inner">
        <h1>Settings</h1>
        <p className="sub">
          <strong>Hackathon mode:</strong> everyone chats with keys from the
          server <span className="mono">.env</span> file. Visitors never paste a
          key. Keys never go to the browser.
        </p>

        <div className="card stack">
          <h2>Host API (your .env)</h2>
          <div className="row">
            <span className={`pill ${host?.hostKeyConfigured ? "ok" : "warn"}`}>
              {host?.hostKeyConfigured
                ? `ready · ${host.providers.join(", ")}`
                : "not configured"}
            </span>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: "0.85rem", lineHeight: 1.5 }}>
            Detected on this machine:{" "}
            {host?.hostKeyConfigured
              ? `default provider ${host.defaultProvider}. Set LLM_PROVIDER=xai|groq|gemini in .env to pick which model stack to use.`
              : "Add XAI_API_KEY, GROQ_API_KEY, or GEMINI_API_KEY to .env then restart npm run dev."}
          </p>
          <div className="alert info">
            Your project already loads server env. After editing{" "}
            <span className="mono">.env</span>, restart the Next.js server so
            keys apply.
          </div>
        </div>

        <div className="card stack">
          <h2>Preferred provider (optional)</h2>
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
          <label className="field">
            Model override (optional)
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="leave blank for server default"
            />
          </label>
          <button type="button" className="btn btn-primary" onClick={onSavePrefs}>
            Save preference
          </button>
        </div>

        <div className="card stack">
          <h2>Optional personal override (not required)</h2>
          <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
            Only if you want to try your own key in this tab. Session memory only
            — never localStorage. Host .env still wins when set.
          </p>
          <div className="row">
            <span className={`pill ${sessionActive ? "ok" : "warn"}`}>
              {sessionActive ? `override · ${mask}` : "no override"}
            </span>
          </div>
          <label className="field">
            Session API key
            <input
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="optional"
            />
          </label>
          <div className="row">
            <button type="button" className="btn" onClick={onSavePrefs}>
              Save override
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={onClear}
              disabled={!sessionActive}
            >
              Clear override
            </button>
          </div>
          {status ? <div className="alert info">{status}</div> : null}
        </div>
      </div>
    </div>
  );
}
