/**
 * Local encrypted-at-rest-ish vault (localStorage).
 * On-chain layer stores only content/cipher/owner hashes via Compact contract.
 */

import { sha256Hex } from "@/lib/conceal";

export type VaultMemory = {
  id: string;
  title: string;
  content: string;
  /** SHA-256 of content */
  contentHash: string;
  nonce: string; // Used for ZK proof commitments
  cipherId: string;
  cipherHash: string;
  createdAt: number;
  /** set when mirrored on Midnight */
  onChainId?: string;
  contractAddress?: string;
  sealed?: boolean;
};

export type VaultSeal = {
  id: string;
  cipherId: string;
  cipherHash: string;
  sessionHash: string;
  createdAt: number;
  onChainId?: string;
  contractAddress?: string;
};

const MEM_KEY = "kryptos.vault.memories.v1";
const SEAL_KEY = "kryptos.vault.seals.v1";
const CONTRACT_KEY = "kryptos.vault.contract.v1";
const SECRET_KEY = "kryptos.vault.secret.v1";

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function loadMemories(): VaultMemory[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(MEM_KEY) ?? "[]") as VaultMemory[];
  } catch {
    return [];
  }
}

export function saveMemories(items: VaultMemory[]) {
  localStorage.setItem(MEM_KEY, JSON.stringify(items));
}

export function loadSeals(): VaultSeal[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(SEAL_KEY) ?? "[]") as VaultSeal[];
  } catch {
    return [];
  }
}

export function saveSeals(items: VaultSeal[]) {
  localStorage.setItem(SEAL_KEY, JSON.stringify(items));
}

export async function addMemory(input: {
  title: string;
  content: string;
  cipherId: string;
  cipherHash: string;
}): Promise<VaultMemory> {
  const contentHash = await sha256Hex(input.content);
  const nonceBytes = new Uint8Array(32);
  crypto.getRandomValues(nonceBytes);
  const nonce = Array.from(nonceBytes, (b) => b.toString(16).padStart(2, "0")).join("");
  
  const item: VaultMemory = {
    id: uid(),
    title: input.title || "Memory",
    content: input.content,
    contentHash,
    nonce,
    cipherId: input.cipherId,
    cipherHash: input.cipherHash,
    createdAt: Date.now(),
  };
  const all = loadMemories();
  all.unshift(item);
  saveMemories(all);
  return item;
}

export function deleteMemory(id: string) {
  saveMemories(loadMemories().filter((m) => m.id !== id));
}

export async function addSeal(input: {
  cipherId: string;
  cipherHash: string;
  sessionHash: string;
}): Promise<VaultSeal> {
  const item: VaultSeal = {
    id: uid(),
    ...input,
    createdAt: Date.now(),
  };
  const all = loadSeals();
  all.unshift(item);
  saveSeals(all);
  return item;
}

/** Memories to inject as private context (simple recency + keyword). */
export function selectContext(
  query: string,
  limit = 3,
): VaultMemory[] {
  const all = loadMemories();
  if (all.length === 0) return [];
  const q = query.toLowerCase();
  const scored = all.map((m) => {
    const hay = `${m.title}\n${m.content}`.toLowerCase();
    let score = 0;
    for (const token of q.split(/\W+/).filter((t) => t.length > 3)) {
      if (hay.includes(token)) score += 1;
    }
    score += Math.max(0, 1 - (Date.now() - m.createdAt) / (1000 * 60 * 60 * 24 * 30));
    return { m, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.m);
}

export function getStoredContractAddress(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(CONTRACT_KEY);
}

export function setStoredContractAddress(addr: string) {
  localStorage.setItem(CONTRACT_KEY, addr);
}

/** Persist 32-byte secret for ownership proofs across reloads. */
export function getOrCreateSecretKey(): Uint8Array {
  if (typeof window === "undefined") return new Uint8Array(32);
  const existing = localStorage.getItem(SECRET_KEY);
  if (existing && /^[0-9a-fA-F]{64}$/.test(existing)) {
    const out = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      out[i] = parseInt(existing.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }
  const out = new Uint8Array(32);
  crypto.getRandomValues(out);
  localStorage.setItem(
    SECRET_KEY,
    Array.from(out, (b) => b.toString(16).padStart(2, "0")).join(""),
  );
  return out;
}
