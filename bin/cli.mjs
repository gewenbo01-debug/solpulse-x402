#!/usr/bin/env node
import readline from "node:readline";
import { DEFAULT_SAMPLE_MINT } from "../src/config.js";
import {
  auditSolanaMint,
  getSampleMintAudit,
  getSamplePriorityFees,
  getSampleTxInspect,
  getSolanaPriorityFees,
  inspectSolanaTransaction,
} from "../src/solEngine.js";
import { handleMcpRequest } from "../src/mcp.js";

const args = process.argv.slice(2);

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const out = await handleMcpRequest(rpc);
      if (out !== null) process.stdout.write(JSON.stringify(out) + "\n");
    } catch (err) {
      process.stdout.write(
        JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }) + "\n"
      );
    }
  });
} else if (args.includes("--sample")) {
  console.log(
    JSON.stringify(
      {
        priorityFees: getSamplePriorityFees(),
        txInspect: getSampleTxInspect(),
        mintAudit: getSampleMintAudit(),
      },
      null,
      2
    )
  );
} else if (args.includes("--fees")) {
  const idx = args.indexOf("--fees");
  const accts = args[idx + 1] && !args[idx + 1].startsWith("--") ? args[idx + 1].split(",") : [];
  console.log(JSON.stringify(await getSolanaPriorityFees({ accounts: accts }), null, 2));
} else if (args.includes("--tx")) {
  const idx = args.indexOf("--tx");
  const sig = args[idx + 1] || "";
  console.log(JSON.stringify(await inspectSolanaTransaction({ signature: sig }), null, 2));
} else if (args.includes("--mint")) {
  const idx = args.indexOf("--mint");
  const mint = args[idx + 1] || DEFAULT_SAMPLE_MINT;
  console.log(JSON.stringify(await auditSolanaMint({ mint }), null, 2));
} else {
  console.log(`SolPulse x402 CLI
Usage:
  solpulse-x402 --sample
  solpulse-x402 --fees [comma,separated,accounts]
  solpulse-x402 --tx <Base58Signature>
  solpulse-x402 --mint <Base58Mint>
  solpulse-x402 --stdio`);
}
