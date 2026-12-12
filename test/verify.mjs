import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { PAY_TO_ADDRESS } from "../src/config.js";
import { buildX402Catalog } from "../src/discovery.js";
import { handleMcpRequest } from "../src/mcp.js";
import { routeRequest } from "../src/router.js";
import {
  auditSolanaMint,
  getSolanaPriorityFees,
  inspectSolanaTransaction,
  validateAccountsParam,
  validateBase58Pubkey,
  validateBase58Signature,
} from "../src/solEngine.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  extractMatchingStablecoinTransfer,
  getKitManifest,
  issueKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

async function testValidation() {
  assert.equal(validateBase58Pubkey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"), null);
  assert.notEqual(validateBase58Pubkey("invalid-0x-key"), null);
  assert.equal(validateBase58Signature("5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW"), null);
  assert.notEqual(validateBase58Signature("short"), null);
  assert.equal(validateAccountsParam("JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4"), null);
  console.log("PASS testValidation");
}

async function testMockedEngine() {
  const mockFetch = async (url, init = {}) => {
    if (String(url).includes("coinbase")) {
      return new Response(JSON.stringify({ data: { amount: "60.00" } }), { status: 200 });
    }
    if (String(url).includes("jito.wtf")) {
      return new Response(
        JSON.stringify([{ time: "2026-12-12T00:00:00Z", landed_tips_25th_percentile: 1e-6, landed_tips_50th_percentile: 2e-6, landed_tips_75th_percentile: 5e-6, landed_tips_95th_percentile: 1e-5 }]),
        { status: 200 }
      );
    }
    if (String(url).includes("dexscreener")) {
      return new Response(
        JSON.stringify({
          pairs: [{ chainId: "solana", dexId: "raydium", pairAddress: "Pair111", priceUsd: "0.25", liquidity: { usd: 85000 }, fdv: 2500000, volume: { h24: 120000 }, txns: { h24: { buys: 400, sells: 320 } }, pairCreatedAt: Date.now() - 86400000 * 5, baseToken: { symbol: "TEST", name: "Test Token" } }],
        }),
        { status: 200 }
      );
    }
    const body = JSON.parse(init.body || "{}");
    if (body.method === "getRecentPrioritizationFees") {
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: [{ slot: 1, prioritizationFee: 5000 }, { slot: 2, prioritizationFee: 20000 }, { slot: 3, prioritizationFee: 80000 }, { slot: 4, prioritizationFee: 200000 }] }), { status: 200 });
    }
    if (body.method === "getSlot") {
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: 480477700 }), { status: 200 });
    }
    if (body.method === "getTransaction") {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            slot: 480477650,
            blockTime: 1797051100,
            version: 0,
            meta: {
              err: null,
              fee: 15000,
              computeUnitsConsumed: 120000,
              preBalances: [2000000000, 1000000000],
              postBalances: [1899985000, 1100000000],
              preTokenBalances: [{ accountIndex: 1, owner: "Owner111", mint: "Mint111", uiTokenAmount: { uiAmountString: "10", decimals: 6 } }],
              postTokenBalances: [{ accountIndex: 1, owner: "Owner111", mint: "Mint111", uiTokenAmount: { uiAmountString: "25", decimals: 6 } }],
            },
            transaction: {
              message: {
                accountKeys: [{ pubkey: "Signer111", signer: true }, { pubkey: "Pool111", signer: false }],
                instructions: [{ programId: "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4" }],
              },
            },
          },
        }),
        { status: 200 }
      );
    }
    if (body.method === "getSignatureStatuses") {
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: { value: [{ confirmationStatus: "finalized" }] } }), { status: 200 });
    }
    if (body.method === "getAccountInfo") {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            value: {
              owner: "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
              data: { parsed: { type: "mint", info: { decimals: 6, supply: "1000000000000", isInitialized: true, mintAuthority: null, freezeAuthority: null } } },
            },
          },
        }),
        { status: 200 }
      );
    }
    if (String(url).includes("rugcheck.xyz")) {
      return new Response(
        JSON.stringify({ score_normalised: 1, lpLockedPct: 95.5, risks: [] }),
        { status: 200 }
      );
    }
    return new Response("{}", { status: 404 });
  };

  const fees = await getSolanaPriorityFees({ accounts: ["JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4"] }, { fetchFn: mockFetch });
  assert.equal(fees.slot, 480477700);
  assert.equal(fees.solUsd, 60);
  assert.ok(fees.recommendations.standard.swap200kCu.totalUsd > 0);
  assert.ok(fees.jitoBundleTipFloor.available);

  const tx = await inspectSolanaTransaction({ signature: "5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW" }, { fetchFn: mockFetch });
  assert.equal(tx.found, true);
  assert.equal(tx.succeeded, true);
  assert.equal(tx.tokenBalanceDeltas[0].deltaUi, 15);

  const mint = await auditSolanaMint({ mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" }, { fetchFn: mockFetch });
  assert.equal(mint.found, true);
  assert.equal(mint.mintAuthorityRenounced, true);
  assert.equal(mint.freezeAuthorityRenounced, true);
  assert.equal(mint.verdict, "SAFE");
  console.log("PASS testMockedEngine");
}

async function testZipAndVerifier() {
  const manifest = getKitManifest();
  assert.equal(manifest.totalFiles, 8);
  const fullZip = buildZipBuffer();
  assert.equal(fullZip.subarray(0, 4).toString("hex"), "504b0304");
  const sampleZip = buildSampleZipBuffer();
  assert.equal(sampleZip.subarray(0, 4).toString("hex"), "504b0304");

  const tok = issueKitToken({ payer: "0x1111111111111111111111111111111111111111", chain: "arbitrum", tokenSymbol: "USDT", txHash: "0x" + "a".repeat(64), amountUsd: 19 });
  assert.equal(verifyKitToken(tok).valid, true);

  const receipt = {
    status: "0x1",
    logs: [
      {
        address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
        topics: [
          "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          "0x0000000000000000000000001111111111111111111111111111111111111111",
          `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`,
        ],
        data: "0x" + (19_000_000n).toString(16).padStart(64, "0"),
      },
    ],
  };
  const match = extractMatchingStablecoinTransfer(receipt, {
    tokens: { USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 } },
  });
  assert.equal(match.underpaid, false);
  assert.equal(match.tokenSymbol, "USDT");
  assert.equal(match.amountUsd, 19);
  console.log("PASS testZipAndVerifier");
}

async function testHttpAndMcp() {
  const server = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    for (const p of ["/", "/report", "/badge.svg", "/icon.svg", "/robots.txt", "/sitemap.xml", "/llms.txt", "/openapi.json", "/.well-known/x402.json", "/.well-known/mcp.json", "/api/health", "/api/sample/priority-fees", "/api/sample/tx-inspect", "/api/sample/mint-audit", "/api/kit-manifest", "/api/sample-kit"]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `GET ${p} failed`);
    }
    for (const p of ["/api/sol/priority-fees", "/api/sol/tx-inspect", "/api/sol/mint-audit"]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 402, `402-first failed for ${p}`);
      assert.ok(r.headers.get("payment-required"), `Missing PAYMENT-REQUIRED on ${p}`);
    }
    const headRoot = await fetch(`${base}/`, { method: "HEAD" });
    assert.equal(headRoot.status, 200);
    const catalog = buildX402Catalog(base);
    assert.equal(catalog.resources.length, 3);
    assert.equal(catalog.endpoints.length, 6);
    assert.ok(Array.isArray(catalog.accepts) && catalog.accepts.length === 1);

    const mcpTools = await handleMcpRequest({ jsonrpc: "2.0", id: 1, method: "tools/list" }, { baseUrl: base });
    assert.equal(mcpTools.result.tools.length, 6);
    for (const t of mcpTools.result.tools) {
      assert.equal(t.annotations.readOnlyHint, true);
      assert.equal(t.inputSchema.additionalProperties, false);
    }
    console.log("PASS testHttpAndMcp");
  } finally {
    server.close();
  }
}

async function testStdioCli() {
  const child = spawn("node", [path.join(PROJECT_ROOT, "bin/cli.mjs"), "--stdio"], { stdio: ["pipe", "pipe", "pipe"] });
  const lines = [];
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (d) => lines.push(...d.trim().split("\n").filter(Boolean)));
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }) + "\n");
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "get_solana_priority_fees", arguments: { sample: true } } }) + "\n");
  child.stdin.end();
  await new Promise((resolve) => child.on("close", resolve));
  assert.equal(lines.length, 2);
  const callRes = JSON.parse(lines[1]);
  assert.equal(callRes.result.structuredContent.network, "solana-mainnet");
  console.log("PASS testStdioCli");
}

await testValidation();
await testMockedEngine();
await testZipAndVerifier();
await testHttpAndMcp();
await testStdioCli();
console.log("ALL SOLPULSE TESTS PASSED");
