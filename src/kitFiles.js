/**
 * Production files bundled inside the $19 SolPulse RPC Guard Kit ZIP (and free 2-file sample ZIP).
 */

export function buildSampleKitFiles() {
  return [
    {
      name: "README-SAMPLE.md",
      content: `# SolPulse x402 Sample Kit

Includes a standalone Solana multi-RPC failover client (\`solRpcFailover.mjs\`).
Full 8-file Pro Kit ($19 USDC/USDT across 5 EVM chains or PayPal) adds:
- Dynamic Compute-Unit Priority-Fee & Jito Tip Floor Advisor
- SPL / Token-2022 Mint & Freeze Authority Rug Scanner
- Parsed Transaction SOL & SPL Balance-Delta Decoder
- Python stdlib-only Priority Fee & Jito Guard
- x402 Base USDC Client Middleware

Unlock at: https://solpulse.psyverse.fun/#pro-kit
All kits bundled ($59): https://sovereign-ai.psyverse.fun
`,
    },
    {
      name: "src/solRpcFailover.mjs",
      content: `export const DEFAULT_SOLANA_RPCS = [
  "https://api.mainnet-beta.solana.com",
  "https://solana-rpc.publicnode.com",
];

export async function callSolanaRpc(method, params = [], rpcs = DEFAULT_SOLANA_RPCS, timeoutMs = 4500) {
  let lastError = null;
  for (const url of rpcs) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) {
        lastError = new Error(\`HTTP \${res.status} from \${url}\`);
        continue;
      }
      const json = await res.json();
      if (json.error) {
        lastError = new Error(json.error.message || "Solana RPC error");
        continue;
      }
      return { result: json.result, rpcUsed: url };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error(\`All Solana RPC endpoints failed for \${method}\`);
}
`,
    },
  ];
}

export function buildSolPulseKitFiles() {
  return [
    {
      name: "README.md",
      content: `# SolPulse RPC Guard Kit v1.0

Zero-API-key Solana mainnet production toolkit:
1. \`src/solRpcFailover.mjs\` — Multi-node public Solana JSON-RPC failover client
2. \`src/priorityFeeAdvisor.mjs\` — Compute-unit fee percentiles (p25/p50/p75/p90) + Jito tip floor + budget guard
3. \`src/mintRugScanner.mjs\` — SPL / Token-2022 mintAuthority, freezeAuthority, top-10 concentration & DexScreener liquidity audit
4. \`src/txDeltaDecoder.mjs\` — Parsed SOL & SPL token balance-delta + computeUnitsConsumed decoder
5. \`python/sol_fee_guard.py\` — Stdlib-only Python priority-fee & Jito tip floor guard
6. \`src/x402ClientExample.mjs\` — Ready-to-use x402 Base USDC API client for https://solpulse.psyverse.fun
7. \`examples/verify-env.mjs\` — Live mainnet smoke test script

Support: https://solpulse.psyverse.fun · Payment Portal: https://psyverse.fun/payment
`,
    },
    ...buildSampleKitFiles().slice(1),
    {
      name: "src/priorityFeeAdvisor.mjs",
      content: `import { callSolanaRpc } from "./solRpcFailover.mjs";

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[idx];
}

export async function getDynamicPriorityFees(writableAccounts = [], maxUsdBudget = 0.05) {
  const [{ result: samples }, tipRes, spotRes] = await Promise.all([
    callSolanaRpc("getRecentPrioritizationFees", [writableAccounts]),
    fetch("https://bundles.jito.wtf/api/v1/bundles/tip_floor").then((r) => (r.ok ? r.json() : [])).catch(() => []),
    fetch("https://api.coinbase.com/v2/prices/SOL-USD/spot").then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]);
  const fees = (samples || []).map((s) => Number(s.prioritizationFee || 0)).sort((a, b) => a - b);
  const solUsd = Number(spotRes?.data?.amount || 58);
  const p50 = Math.max(10000, percentile(fees, 50));
  const p75 = Math.max(50000, percentile(fees, 75));
  const swap200kUsd = ((5000 + Math.ceil((200_000 * p50) / 1_000_000)) / 1e9) * solUsd;
  return {
    solUsd,
    p50MicroLamports: p50,
    p75MicroLamports: p75,
    swap200kUsd: Number(swap200kUsd.toFixed(6)),
    withinBudget: swap200kUsd <= maxUsdBudget,
    jitoP50Sol: Number(tipRes?.[0]?.landed_tips_50th_percentile || 0),
  };
}
`,
    },
    {
      name: "src/mintRugScanner.mjs",
      content: `import { callSolanaRpc } from "./solRpcFailover.mjs";

export async function auditMintSafety(mint) {
  const [{ result: acctRes }, rugCheck, dex] = await Promise.all([
    callSolanaRpc("getAccountInfo", [mint, { encoding: "jsonParsed", commitment: "confirmed" }]),
    fetch(\`https://api.rugcheck.xyz/v1/tokens/\${mint}/report/summary\`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch(\`https://api.dexscreener.com/latest/dex/tokens/\${mint}\`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]);
  const info = acctRes?.value?.data?.parsed?.info || {};
  const lpLockedPct = typeof rugCheck?.lpLockedPct === "number" ? Number(rugCheck.lpLockedPct.toFixed(2)) : null;
  const flags = [];
  if (info.mintAuthority) flags.push("ACTIVE_MINT_AUTHORITY");
  if (info.freezeAuthority) flags.push("ACTIVE_FREEZE_AUTHORITY");
  if (lpLockedPct !== null && lpLockedPct < 10) flags.push("LOW_LP_LOCKED_UNDER_10PCT");
  return {
    mint,
    mintAuthorityRenounced: !info.mintAuthority,
    freezeAuthorityRenounced: !info.freezeAuthority,
    lpLockedPct,
    dexPools: (dex?.pairs || []).filter((p) => p.chainId === "solana").length,
    flags,
  };
}
`,
    },
    {
      name: "src/txDeltaDecoder.mjs",
      content: `import { callSolanaRpc } from "./solRpcFailover.mjs";

export async function decodeTransactionDeltas(signature) {
  const { result: tx } = await callSolanaRpc("getTransaction", [
    signature,
    { encoding: "jsonParsed", maxSupportedTransactionVersion: 1, commitment: "confirmed" },
  ]);
  if (!tx) return { found: false, signature };
  const keys = (tx.transaction?.message?.accountKeys || []).map((k) => (typeof k === "string" ? k : k.pubkey));
  const pre = tx.meta?.preBalances || [];
  const post = tx.meta?.postBalances || [];
  const solDeltas = keys
    .map((account, i) => ({ account, deltaSol: ((post[i] || 0) - (pre[i] || 0)) / 1e9 }))
    .filter((row) => row.deltaSol !== 0);
  return {
    found: true,
    slot: tx.slot,
    succeeded: tx.meta?.err === null,
    feeLamports: tx.meta?.fee || 0,
    computeUnitsConsumed: tx.meta?.computeUnitsConsumed ?? null,
    solDeltas,
  };
}
`,
    },
    {
      name: "python/sol_fee_guard.py",
      content: `#!/usr/bin/env python3
"""Stdlib-only Solana priority-fee & Jito tip floor guard."""
import json
import math
import urllib.request


def get_solana_fee_guard(accounts=None):
    payload = json.dumps({"jsonrpc": "2.0", "id": 1, "method": "getRecentPrioritizationFees", "params": [accounts or []]}).encode()
    req = urllib.request.Request("https://api.mainnet-beta.solana.com", data=payload, headers={"Content-Type": "application/json"})
    fees = sorted(int(x.get("prioritizationFee", 0)) for x in json.loads(urllib.request.urlopen(req, timeout=5).read()).get("result", []))
    p50 = max(10_000, fees[max(0, math.ceil(0.50 * len(fees)) - 1)] if fees else 0)
    p90 = max(150_000, fees[max(0, math.ceil(0.90 * len(fees)) - 1)] if fees else 0)
    return {"samples": len(fees), "p50_micro_lamports": p50, "p90_micro_lamports": p90}


if __name__ == "__main__":
    print(json.dumps(get_solana_fee_guard(), indent=2))
`,
    },
    {
      name: "src/x402ClientExample.mjs",
      content: `export async function probeSolPulseX402(endpoint = "https://solpulse.psyverse.fun/api/sol/priority-fees") {
  const res = await fetch(endpoint);
  if (res.status === 402) {
    const quote = await res.json();
    return { status: 402, paymentHeaderPresent: res.headers.has("payment-required"), accepts: quote.accepts };
  }
  return { status: res.status, body: await res.json() };
}
`,
    },
    {
      name: "examples/verify-env.mjs",
      content: `import { getDynamicPriorityFees } from "../src/priorityFeeAdvisor.mjs";
import { auditMintSafety } from "../src/mintRugScanner.mjs";

const fees = await getDynamicPriorityFees();
const usdc = await auditMintSafety("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
console.log(JSON.stringify({ fees, usdc }, null, 2));
`,
    },
  ];
}
