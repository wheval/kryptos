/** Conversation list metadata only — never stores API keys. */

export type ChatThread = {
  id: string;
  title: string;
  updatedAt: number;
};

export type StoredMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  redacted?: string;
  matchCount?: number;
  createdAt: number;
};

const THREADS_KEY = "kryptos.chat.threads.v1";
const msgsKey = (id: string) => `kryptos.chat.msgs.${id}`;

export function loadThreads(): ChatThread[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(THREADS_KEY) ?? "[]") as ChatThread[];
  } catch {
    return [];
  }
}

function saveThreads(threads: ChatThread[]) {
  localStorage.setItem(THREADS_KEY, JSON.stringify(threads));
}

export function loadMessages(threadId: string): StoredMessage[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(msgsKey(threadId)) ?? "[]") as StoredMessage[];
  } catch {
    return [];
  }
}

export function saveMessages(threadId: string, messages: StoredMessage[]) {
  localStorage.setItem(msgsKey(threadId), JSON.stringify(messages));
  const threads = loadThreads();
  const t = threads.find((x) => x.id === threadId);
  if (t) {
    t.updatedAt = Date.now();
    if (t.title === "New chat" && messages[0]?.content) {
      t.title = messages[0].content.slice(0, 48) + (messages[0].content.length > 48 ? "…" : "");
    }
    saveThreads(threads);
  }
}

export function createThread(): ChatThread {
  const t: ChatThread = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    title: "New chat",
    updatedAt: Date.now(),
  };
  const threads = loadThreads();
  threads.unshift(t);
  saveThreads(threads);
  return t;
}

export function deleteThread(id: string) {
  saveThreads(loadThreads().filter((t) => t.id !== id));
  localStorage.removeItem(msgsKey(id));
}

export function renameThread(id: string, title: string) {
  const threads = loadThreads();
  const t = threads.find((x) => x.id === id);
  if (t) {
    t.title = title;
    saveThreads(threads);
  }
}
