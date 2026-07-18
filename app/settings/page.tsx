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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
            <Badge variant={host?.hostKeyConfigured ? "success" : "warning"}>
              {host?.hostKeyConfigured
                ? `ready · ${host.providers.join(", ")}`
                : "not configured"}
            </Badge>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: "0.85rem", lineHeight: 1.5 }}>
            Detected on this machine:{" "}
            {host?.hostKeyConfigured
              ? `default provider ${host.defaultProvider}. Set LLM_PROVIDER=xai|groq|gemini in .env to pick which model stack to use.`
              : "Add XAI_API_KEY, GROQ_API_KEY, or GEMINI_API_KEY to .env then restart npm run dev."}
          </p>
          <div className="alert info">
            After editing <span className="mono">.env</span>, restart Next.js so
            keys apply.
          </div>
        </div>

        <div className="card stack">
          <h2>Preferred provider (optional)</h2>
          <div className="space-y-2">
            <Label htmlFor="provider">Provider</Label>
            <Select
              value={provider}
              onValueChange={(v) => {
                setProvider(v as LlmProviderId);
                setModel("");
              }}
            >
              <SelectTrigger id="provider" className="w-full">
                <SelectValue placeholder="Select provider" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="xai">xAI Grok</SelectItem>
                <SelectItem value="groq">Groq</SelectItem>
                <SelectItem value="gemini">Google Gemini</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="model">Model override (optional)</Label>
            <Input
              id="model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="leave blank for server default"
            />
          </div>
          <Button type="button" onClick={onSavePrefs}>
            Save preference
          </Button>
        </div>

        <div className="card stack">
          <h2>Optional personal override (not required)</h2>
          <p className="muted" style={{ margin: 0, fontSize: "0.85rem" }}>
            Only if you want to try your own key in this tab. Session memory only
            — never localStorage. Host .env still wins when set.
          </p>
          <div className="row">
            <Badge variant={sessionActive ? "success" : "warning"}>
              {sessionActive ? `override · ${mask}` : "no override"}
            </Badge>
          </div>
          <div className="space-y-2">
            <Label htmlFor="session-key">Session API key</Label>
            <Input
              id="session-key"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="optional"
            />
          </div>
          <div className="row">
            <Button type="button" variant="secondary" onClick={onSavePrefs}>
              Save override
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={onClear}
              disabled={!sessionActive}
            >
              Clear override
            </Button>
          </div>
          {status ? <div className="alert info">{status}</div> : null}
        </div>
      </div>
    </div>
  );
}
