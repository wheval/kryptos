import type { WitnessContext } from "@midnight-ntwrk/compact-runtime";

export type KryptosPrivateState = {
  secretKey: Uint8Array;
};

/** Compact witnesses — secret never leaves local private state. */
export const witnesses = {
  localSecretKey: (
    context: WitnessContext<unknown, KryptosPrivateState>,
  ): readonly [KryptosPrivateState, Uint8Array] =>
    [context.privateState, context.privateState.secretKey] as const,
};
