import type { WitnessContext } from "@midnight-ntwrk/compact-runtime";

export type KryptosPrivateState = {
  secretKey: Uint8Array;
  contextNonce: Uint8Array;
  contextHash: Uint8Array;
};

/** Compact witnesses — secret never leaves local private state. */
export const witnesses = {
  localSecretKey: (
    context: WitnessContext<unknown, KryptosPrivateState>,
  ): readonly [KryptosPrivateState, Uint8Array] =>
    [context.privateState, context.privateState.secretKey] as const,
    
  contextNonce: (
    context: WitnessContext<unknown, KryptosPrivateState>,
  ): readonly [KryptosPrivateState, Uint8Array] =>
    [context.privateState, context.privateState.contextNonce] as const,
    
  contextHashWitness: (
    context: WitnessContext<unknown, KryptosPrivateState>,
  ): readonly [KryptosPrivateState, Uint8Array] =>
    [context.privateState, context.privateState.contextHash] as const,
};
