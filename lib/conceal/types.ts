export type ConcealCategory =
  | "env"
  | "api_key"
  | "private_key"
  | "email"
  | "phone"
  | "ssn"
  | "credit_card"
  | "bank_account"
  | "ip"
  | "jwt"
  | "connection_string"
  | "custom"
  | "company";

export type ConcealMatch = {
  category: ConcealCategory;
  original: string;
  replacement: string;
  start: number;
  end: number;
};

export type Depth = "surface" | "balanced" | "deep";

export type CipherConfig = {
  id: string;
  name: string;
  description: string;
  depth: Depth;
  categories: ConcealCategory[];
  /** Always-redact words / phrases (case-insensitive) */
  wordList: string[];
  /** Optional custom regex sources */
  customPatterns: string[];
};
