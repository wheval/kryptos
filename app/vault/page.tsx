"use client";

import { useCallback, useEffect, useState } from "react";
import {
  deleteMemory,
  getStoredContractAddress,
  loadMemories,
  loadSeals,
  setStoredContractAddress,
  type VaultMemory,
  type VaultSeal,
} from "@/lib/vault/local";
import {
  detectWallet,
  createConnectedSession,
  type ConnectedSession,
} from "@/lib/midnight/session";
import {
  deployVault,
  probeZkAssets,
  sealSessionOnChain,
  storeMemoryOnChain,
} from "@/lib/vault/chain";
import { sha256Hex } from "@/lib/conceal";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function VaultPage() {
  const [memories, setMemories] = useState<VaultMemory[]>([]);
  const [seals, setSeals] = useState<VaultSeal[]>([]);
  const [session, setSession] = useState<ConnectedSession | null>(null);
  const [contract, setContract] = useState<string | null>(null);
  const [zkReady, setZkReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setMemories(loadMemories());
    setSeals(loadSeals());
    setContract(getStoredContractAddress());
  }, []);

  useEffect(() => {
    refresh();
    void probeZkAssets().then(setZkReady);
  }, [refresh]);

  async function onConnect() {
    setBusy(true);
    setError(null);
    try {
      const wallet = await detectWallet();
      if (!wallet) {
        throw new Error(
          "No Midnight wallet found. Install 1AM (https://1am.dev) and unlock it.",
        );
      }
      const api = await wallet.connect("preprod");
      const sess = await createConnectedSession(api);
      setSession(sess);
      setInfo(`Connected · ${sess.unshieldedAddress.slice(0, 18)}…`);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  async function onDeploy() {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const addr = await deployVault(session);
      setStoredContractAddress(addr);
      setContract(addr);
      setInfo(`Vault deployed: ${addr}`);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  async function mirrorMemory(m: VaultMemory) {
    if (!session || !contract) {
      setError("Connect wallet and deploy vault first");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const cipherHash = await sha256Hex(m.cipherHash || m.cipherId);
      await storeMemoryOnChain(
        session,
        contract,
        m.contentHash,
        cipherHash,
        BigInt(Math.floor(m.createdAt / 1000)),
      );
      setInfo(`storeMemory submitted for ${m.id}`);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  async function mirrorSeal(s: VaultSeal) {
    if (!session || !contract) {
      setError("Connect wallet and deploy vault first");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const cipherHash = await sha256Hex(s.cipherHash || s.cipherId);
      await sealSessionOnChain(
        session,
        contract,
        cipherHash,
        s.sessionHash,
        BigInt(Math.floor(s.createdAt / 1000)),
      );
      setInfo(`sealSession submitted for ${s.id}`);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cg-page">
      <div className="cg-page-inner">
      <h1>Vault & Seals</h1>
      <p className="sub">
        Your private AI memory. Local vault works without a wallet. Midnight is
        optional: only connect 1AM if you want on-chain commitments. The
        contract is not pre-deployed — you deploy after compiling Compact.
      </p>

      <div className="card stack" style={{ marginBottom: "1rem" }}>
        <h2>Midnight</h2>
        <div className="row">
          <Badge variant={session ? "success" : "warning"}>
            {session ? "wallet connected" : "wallet offline"}
          </Badge>
          <Badge variant={zkReady ? "success" : "warning"}>
            {zkReady ? "ZK assets present" : "compile contract for on-chain"}
          </Badge>
          {contract ? (
            <Badge variant="outline" className="font-mono">
              {contract.slice(0, 12)}…
            </Badge>
          ) : null}
        </div>
        <div className="row">
          <Button
            type="button"
            disabled={busy || !!session}
            onClick={() => void onConnect()}
          >
            Connect 1AM
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy || !session}
            onClick={() => void onDeploy()}
          >
            Deploy vault contract
          </Button>
        </div>
        {!zkReady ? (
          <div className="alert info">
            On-chain mode needs Compact compile:{" "}
            <span className="mono">npm run compact && npm run sync:assets</span>
            . Local vault + seals work without it.
          </div>
        ) : null}
        {error ? <div className="alert error">{error}</div> : null}
        {info ? <div className="alert info">{info}</div> : null}
      </div>

      <div className="grid-2">
        <div className="card stack">
          <h2>Memories ({memories.length})</h2>
          {memories.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              Save from Protected Chat to populate the vault.
            </p>
          ) : (
            memories.map((m) => (
              <div key={m.id} className="cipher-card" style={{ cursor: "default" }}>
                <h4>{m.title}</h4>
                <p className="mono" style={{ marginBottom: "0.5rem" }}>
                  {m.contentHash.slice(0, 16)}… · {m.cipherId}
                </p>
                <p style={{ maxHeight: 72, overflow: "hidden" }}>{m.content}</p>
                <div className="row" style={{ marginTop: "0.6rem" }}>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busy || !session || !contract}
                    onClick={() => void mirrorMemory(m)}
                  >
                    Commit hash on-chain
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      deleteMemory(m.id);
                      refresh();
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="card stack">
          <h2>Seals ({seals.length})</h2>
          {seals.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              Seals are created when you chat with auto-seal on.
            </p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Cipher</th>
                  <th>Session</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {seals.map((s) => (
                  <tr key={s.id}>
                    <td>{new Date(s.createdAt).toLocaleString()}</td>
                    <td className="mono">{s.cipherId}</td>
                    <td className="mono">{s.sessionHash.slice(0, 12)}…</td>
                    <td>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={busy || !session || !contract}
                        onClick={() => void mirrorSeal(s)}
                      >
                        On-chain
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
