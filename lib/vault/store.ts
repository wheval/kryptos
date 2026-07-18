import {
  decryptNote,
  encryptNote,
  getOrCreateLocalSecret,
  sha256Hex,
} from "./crypto";

export type VaultNote = {
  id: string;
  title: string;
  /** plaintext available after load */
  body: string;
  ciphertext: string;
  iv: string;
  profileId: string;
  profileHash: string;
  contentCommit: string;
  createdAt: number;
  chainEntryId?: string;
  mockOnChain?: boolean;
};

const VAULT_KEY = "kryptos.vault.notes.v1";

function readAllRaw(): Omit<VaultNote, "body">[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(VAULT_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeAllRaw(notes: Omit<VaultNote, "body">[]) {
  localStorage.setItem(VAULT_KEY, JSON.stringify(notes));
}

export async function listNotes(): Promise<VaultNote[]> {
  const secret = getOrCreateLocalSecret();
  const raw = readAllRaw();
  const out: VaultNote[] = [];
  for (const n of raw) {
    try {
      const body = await decryptNote(n.ciphertext, n.iv, secret);
      out.push({ ...n, body });
    } catch {
      out.push({ ...n, body: "[decrypt failed]" });
    }
  }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

export async function addNote(input: {
  title: string;
  body: string;
  profileId: string;
  profileHash: string;
}): Promise<VaultNote> {
  const secret = getOrCreateLocalSecret();
  const { ciphertext, iv } = await encryptNote(input.body, secret);
  const contentCommit = await sha256Hex(input.body);
  const note: VaultNote = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: input.title,
    body: input.body,
    ciphertext,
    iv,
    profileId: input.profileId,
    profileHash: input.profileHash,
    contentCommit,
    createdAt: Date.now(),
  };

  // Mock chain anchor (real path plugs into midnight module)
  const { mockStoreMemory } = await import("@/lib/midnight/mock");
  const chain = await mockStoreMemory({
    profileHash: input.profileHash,
    contentCommit,
  });
  note.chainEntryId = chain.entryId;
  note.mockOnChain = chain.mock;

  const raw = readAllRaw();
  const { body: _b, ...persist } = note;
  raw.push(persist);
  writeAllRaw(raw);
  return note;
}

export function deleteNote(id: string) {
  writeAllRaw(readAllRaw().filter((n) => n.id !== id));
}

export async function proveNoteOwnership(note: VaultNote): Promise<{
  ok: boolean;
  mock: boolean;
  message: string;
}> {
  const { mockProveOwnership } = await import("@/lib/midnight/mock");
  return mockProveOwnership(note.chainEntryId ?? note.id);
}
