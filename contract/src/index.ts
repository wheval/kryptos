/**
 * Barrel for compiled Kryptos vault.
 * After `npm run compact`, managed/ exports Contract + ledger.
 * Until compiled, browser demo mode uses local vault only.
 */

export { witnesses, type KryptosPrivateState } from "./witnesses.js";

export const ZK_CONFIG_RELATIVE = "managed/kryptos-vault";
export const CONTRACT_NAME = "kryptos-vault";
