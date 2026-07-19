"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function ExtensionPage() {
  return (
    <div className="dash-page">
      <Badge variant="outline">Browser extension</Badge>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">
        Install Kryptos in Chrome / Edge / Brave
      </h1>
      <p className="sub mt-2 max-w-2xl">
        Protects prompts <strong>inside</strong> ChatGPT, Claude, Gemini, Grok, and DeepSeek. No
        second chat UI. No API key needed for redaction.
      </p>

      <div className="mt-4 mb-2">
        <Button asChild>
          <a href="/kryptos-extension.zip" download>Download Unpacked Extension (ZIP)</a>
        </Button>
      </div>

      <div className="card stack mt-6">
        <h2>Steps</h2>
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-muted-foreground">
          <li>
            Open <span className="mono text-foreground">chrome://extensions</span>
          </li>
          <li>Turn on <strong className="text-foreground">Developer mode</strong></li>
          <li>
            Click <strong className="text-foreground">Load unpacked</strong>
          </li>
          <li>
            Select the unzipped <span className="mono text-foreground">kryptos-extension</span> folder you just downloaded.
          </li>
          <li>
            <a className="underline" href="https://chatgpt.com" target="_blank" rel="noreferrer">chatgpt.com</a>,{" "}
            <a className="underline" href="https://claude.ai" target="_blank" rel="noreferrer">claude.ai</a>,{" "}
            <a className="underline" href="https://gemini.google.com" target="_blank" rel="noreferrer">gemini.google.com</a>,{" "}
            <a className="underline" href="https://grok.com" target="_blank" rel="noreferrer">grok.com</a>, or{" "}
            <a className="underline" href="https://chat.deepseek.com" target="_blank" rel="noreferrer">chat.deepseek.com</a>
          </li>
          <li>
            Paste a prompt with an email/API key → press Enter, or use the green{" "}
            <strong className="text-foreground">Kryptos</strong> badge
          </li>
        </ol>
      </div>

      <div className="card stack mt-4">
        <h2>What it does</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>Redacts emails, phones, API keys, JWTs, .env values, private keys</li>
          <li>Runs fully on-device in the page — no model API call for protection</li>
          <li>Toggle on/off from the extension popup or floating badge</li>
        </ul>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Button asChild variant="secondary">
          <Link href="/">Back to dashboard</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/profiles">Tune ciphers</Link>
        </Button>
      </div>
    </div>
  );
}
