/**
 * Witnesses for kryptos-vault.
 * Align with MidSkills leaderboard/locker private-state patterns when wiring live deploy.
 */

export type KryptosPrivateState = {
  secretKey: Uint8Array;
};

export const witnesses = {
  localSecretKey: (
    ctx: { privateState: KryptosPrivateState }
  ): [KryptosPrivateState, Uint8Array] => {
    return [ctx.privateState, ctx.privateState.secretKey];
  },
};
