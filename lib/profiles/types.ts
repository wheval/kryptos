export type ProfileId = "developer" | "customer" | "custom";

export type ConcealMode = "review" | "auto" | "block";

export type DetectorKind = "env" | "pii" | "custom";

export interface CipherProfile {
  id: ProfileId;
  name: string;
  description: string;
  detectors: DetectorKind[];
  customWords: string[];
  mode: ConcealMode;
}

export const PROFILE_STORAGE_KEY = "kryptos.profiles.v1";
export const ACTIVE_PROFILE_KEY = "kryptos.activeProfile";
