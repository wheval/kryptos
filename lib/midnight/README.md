# Midnight integration

## Current MVP

- **Mock mode (default):** `mock.ts` simulates `storeMemory` + `proveOwnership` so the UI demos without 1AM / proof server.
- **Contract source:** `contracts/kryptos-vault/src/kryptos-vault.compact` — compile when Compact toolchain is available.

## Live mode (next)

Wire following MidSkills `example-leaderboard-dapp` / `example-locker-dapp`:

1. Detect 1AM → connect `preprod`
2. Proof server `http://localhost:6300`
3. Deploy with low-level `createUnprovenDeployTx` + `submitTxAsync`
4. Call `storeMemory` / `proveOwnership`
5. Sync ZK assets to `public/zk/kryptos-vault/`

See `docs/architecture.md`.
