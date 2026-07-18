export type FindingSeverity = "high" | "medium" | "low";

export interface Finding {
  id: string;
  kind: string;
  label: string;
  severity: FindingSeverity;
  start: number;
  end: number;
  original: string;
  cryptonym: string;
}

export interface ConcealResult {
  cleaned: string;
  findings: Finding[];
  profileId: string;
  profileHash: string;
  original: string;
}
