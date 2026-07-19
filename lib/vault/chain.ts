/**
 * On-chain vault ops — requires compiled Compact + synced ZK assets.
 * Falls back with clear errors if assets are missing (demo still works offline).
 */

import type { ConnectedSession } from "@/lib/midnight/session";
import { ZK_ASSET_PATH } from "@/lib/midnight/session";
import { getOrCreateSecretKey } from "@/lib/vault/local";
import { hexToBytes32 } from "@/lib/conceal";

const PRIVATE_STATE_ID = "KryptosVaultPrivateState";

export async function probeZkAssets(): Promise<boolean> {
  try {
    const res = await fetch(`${ZK_ASSET_PATH}/keys/storeMemory.prover`, {
      method: "HEAD",
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function loadCompiledContract(): Promise<any> {
  // Managed output exists only after `npm run compact`.
  // Use Function-based import so TypeScript does not require the path at compile time.
  try {
    // Use standard dynamic import so Webpack bundles it for the frontend
    const mod = await import("../../contract/src/managed/kryptos-vault/contract/index.js");
    // CompiledContract may live on compact-runtime or compact-js depending on version
    let CompiledContract: any;
    try {
      const runtime = await import("@midnight-ntwrk/compact-runtime");
      CompiledContract = (runtime as any).CompiledContract;
    } catch {
      /* ignore */
    }
    if (!CompiledContract) {
      try {
        const compactJs = await import("@midnight-ntwrk/compact-js");
        CompiledContract = (compactJs as any).CompiledContract;
      } catch {
        /* ignore */
      }
    }
    if (!CompiledContract) {
      throw new Error(
        "CompiledContract not available — check @midnight-ntwrk/compact-runtime version",
      );
    }

    const { witnesses } = await import("../../contract/src/witnesses");
    return CompiledContract.make("kryptos-vault", mod.Contract).pipe(
      CompiledContract.withWitnesses(witnesses as any),
      CompiledContract.withCompiledFileAssets(ZK_ASSET_PATH),
    ) as any;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(
      `Compiled contract not ready (${msg}). Run: npm run compact && npm run sync:assets`,
    );
  }
}

export async function deployVault(session: ConnectedSession): Promise<string> {
  const {
    createUnprovenDeployTx,
    submitTxAsync,
  } = await import("@midnight-ntwrk/midnight-js-contracts");
  const { sampleSigningKey } = await import("@midnight-ntwrk/compact-runtime");

  const compiledContract = await loadCompiledContract();
  const secretKey = getOrCreateSecretKey();
  const initialPrivateState = { secretKey };

  const deployTxData = await (createUnprovenDeployTx as any)(
    {
      zkConfigProvider: session.providers.zkConfigProvider,
      walletProvider: session.providers.walletProvider,
    },
    {
      compiledContract,
      args: [],
      privateStateId: PRIVATE_STATE_ID,
      initialPrivateState,
      signingKey: sampleSigningKey(),
    },
  );

  const contractAddress = deployTxData.public.contractAddress as string;
  await (submitTxAsync as any)(session.providers, {
    unprovenTx: deployTxData.private.unprovenTx,
  });

  await session.providers.privateStateProvider.setContractAddress(contractAddress);
  await session.providers.privateStateProvider.set(
    PRIVATE_STATE_ID,
    initialPrivateState,
  );
  await session.providers.privateStateProvider.setSigningKey(
    contractAddress,
    deployTxData.private.signingKey,
  );

  return contractAddress;
}

export async function storeMemoryOnChain(
  session: ConnectedSession,
  contractAddress: string,
  contentHashHex: string,
  nonceHex: string,
): Promise<void> {
  const { submitCallTxAsync } = await import(
    "@midnight-ntwrk/midnight-js-contracts"
  );
  const compiledContract = await loadCompiledContract();
  
  // Update private state with the specific memory's hash and nonce
  const currentState = await session.providers.privateStateProvider.get(PRIVATE_STATE_ID) || { secretKey: getOrCreateSecretKey() };
  await session.providers.privateStateProvider.set(PRIVATE_STATE_ID, {
    ...currentState,
    contextHash: hexToBytes32(contentHashHex),
    contextNonce: hexToBytes32(nonceHex),
  });

  await (submitCallTxAsync as any)(session.providers, {
    compiledContract,
    contractAddress,
    circuitId: "storeMemory",
    args: [],
    privateStateId: PRIVATE_STATE_ID,
  });
}

export async function sealSessionOnChain(
  session: ConnectedSession,
  contractAddress: string,
  cipherHashHex: string,
  sessionHashHex: string,
  timestampSec: bigint,
): Promise<void> {
  const { submitCallTxAsync } = await import(
    "@midnight-ntwrk/midnight-js-contracts"
  );
  const compiledContract = await loadCompiledContract();
  await (submitCallTxAsync as any)(session.providers, {
    compiledContract,
    contractAddress,
    circuitId: "sealSession",
    args: [
      { bytes: hexToBytes32(cipherHashHex) },
      { bytes: hexToBytes32(sessionHashHex) },
      timestampSec,
    ],
    privateStateId: PRIVATE_STATE_ID,
  });
}

export async function verifyContextOnChain(
  session: ConnectedSession,
  contractAddress: string,
  entryId: bigint,
  contentHashHex: string,
  nonceHex: string,
): Promise<void> {
  const { submitCallTxAsync } = await import(
    "@midnight-ntwrk/midnight-js-contracts"
  );
  const compiledContract = await loadCompiledContract();
  
  // Update private state
  const currentState = await session.providers.privateStateProvider.get(PRIVATE_STATE_ID) || { secretKey: getOrCreateSecretKey() };
  await session.providers.privateStateProvider.set(PRIVATE_STATE_ID, {
    ...currentState,
    contextHash: hexToBytes32(contentHashHex),
    contextNonce: hexToBytes32(nonceHex),
  });

  await (submitCallTxAsync as any)(session.providers, {
    compiledContract,
    contractAddress,
    circuitId: "verifyContext",
    args: [entryId],
    privateStateId: PRIVATE_STATE_ID,
  });
}
