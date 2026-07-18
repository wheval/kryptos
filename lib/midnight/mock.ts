/**
 * Mock Midnight vault for demos without wallet/proof-server.
 * Real integration lives in `session.ts` / contract calls (wire when Compact assets ready).
 */

const CHAIN_KEY = "kryptos.mockChain.v1";

type MockEntry = {
  entryId: string;
  profileHash: string;
  contentCommit: string;
  ownerTag: string;
  createdAt: number;
};

function load(): MockEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(CHAIN_KEY) || "[]");
  } catch {
    return [];
  }
}

function save(entries: MockEntry[]) {
  localStorage.setItem(CHAIN_KEY, JSON.stringify(entries));
}

export async function mockStoreMemory(input: {
  profileHash: string;
  contentCommit: string;
}): Promise<{ entryId: string; mock: boolean }> {
  await delay(350);
  const entries = load();
  const entryId = String(entries.length + 1);
  entries.push({
    entryId,
    profileHash: input.profileHash,
    contentCommit: input.contentCommit,
    ownerTag: "local-owner",
    createdAt: Date.now(),
  });
  save(entries);
  return { entryId, mock: true };
}

export async function mockProveOwnership(entryId: string): Promise<{
  ok: boolean;
  mock: boolean;
  message: string;
}> {
  await delay(500);
  const entries = load();
  const found = entries.find((e) => e.entryId === entryId);
  if (!found) {
    return {
      ok: false,
      mock: true,
      message: "No mock ledger entry for this note.",
    };
  }
  return {
    ok: true,
    mock: true,
    message: `ZK ownership proof simulated for entry #${entryId} (mock mode — not submitted to Midnight). contentCommit=${found.contentCommit.slice(0, 12)}…`,
  };
}

export function getMidnightMode(): "mock" | "live" {
  if (typeof window === "undefined") return "mock";
  return (localStorage.getItem("kryptos.midnight.mode") as "mock" | "live") || "mock";
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
