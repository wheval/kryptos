"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchHostLlmStatus, type HostLlmStatus } from "@/lib/llm";
import { loadMemories, loadSeals } from "@/lib/vault/local";
import { getActiveCipher, loadCiphers } from "@/lib/profiles/ciphers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  IconCiphers,
  IconNewChat,
  IconSettings,
  IconVault,
} from "@/components/Icons";

export default function DashboardPage() {
  const [host, setHost] = useState<HostLlmStatus | null>(null);
  const [stats, setStats] = useState({
    memories: 0,
    seals: 0,
    ciphers: 0,
    activeCipher: "—",
  });

  useEffect(() => {
    void fetchHostLlmStatus(true).then(setHost);
    const cipher = getActiveCipher();
    setStats({
      memories: loadMemories().length,
      seals: loadSeals().length,
      ciphers: loadCiphers().length,
      activeCipher: cipher.name,
    });
  }, []);

  return (
    <div className="dash-page">
      <div className="dash-hero">
        <Badge variant="success">Dashboard</Badge>
        <h1>Protect the AI you already use</h1>
        <p>
          Kryptos is a privacy layer for ChatGPT, Claude, Gemini, Grok, and DeepSeek — not a
          replacement chatbot. Install the extension, define ciphers, keep private
          memory, and seal it securely on Midnight.
        </p>
        <div className="dash-hero-actions">
          <Button asChild>
            <Link href="/extension">Setup Guide</Link>
          </Button>
          <Button asChild variant="default">
            <a href="/kryptos-extension.zip" download>Download Extension (ZIP)</a>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/profiles">Configure ciphers</Link>
          </Button>
        </div>
      </div>

      <div className="dash-stats">
        <div className="dash-stat">
          <div className="n">{stats.activeCipher}</div>
          <div className="l">Active cipher</div>
        </div>
        <div className="dash-stat">
          <div className="n">{stats.memories}</div>
          <div className="l">Vault memories</div>
        </div>
        <div className="dash-stat">
          <div className="n">{stats.seals}</div>
          <div className="l">Privacy seals</div>
        </div>
        <div className="dash-stat">
          <div className="n">
            {host?.hostKeyConfigured ? "Ready" : "—"}
          </div>
          <div className="l">
            Host API {host?.defaultProvider ? `· ${host.defaultProvider}` : ""}
          </div>
        </div>
      </div>

      <div className="dash-grid">
        <Link href="/extension" className="dash-card">
          <div className="dash-card-icon">
            <IconNewChat size={22} />
          </div>
          <h2>Browser extension</h2>
          <p>
            Redact secrets on chatgpt.com, claude.ai, gemini.google.com, grok.com, and chat.deepseek.com before
            send. No API key required for protection.
          </p>
          <span className="dash-card-cta">Setup guide →</span>
        </Link>

        <Link href="/profiles" className="dash-card">
          <div className="dash-card-icon">
            <IconCiphers size={22} />
          </div>
          <h2>Ciphers</h2>
          <p>
            Everyday, Work, Sensitive, Builder, Custom — define what privacy means
            for your AI usage.
          </p>
          <span className="dash-card-cta">Edit profiles →</span>
        </Link>

        <Link href="/vault" className="dash-card">
          <div className="dash-card-icon">
            <IconVault size={22} />
          </div>
          <h2>Vault & Seals</h2>
          <p>
            Local private memory and policy seals. Deploy your vault on Midnight for
            verifiable zero-knowledge context injection.
          </p>
          <span className="dash-card-cta">Open vault →</span>
        </Link>

        <Link href="/settings" className="dash-card">
          <div className="dash-card-icon">
            <IconSettings size={22} />
          </div>
          <h2>Settings</h2>
          <p>
            Host .env keys for optional test chat. Visitors never paste keys in
            hackathon mode.
          </p>
          <span className="dash-card-cta">Open settings →</span>
        </Link>
      </div>

      <div className="dash-note">
        <strong>Test chat</strong> under the sidebar is only for verifying host
        API keys during development. The product surface is the{" "}
        <Link href="/extension">extension</Link> + this control center.
      </div>
    </div>
  );
}
