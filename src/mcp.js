/**
 * Streamable HTTP & stdio MCP Server for SolPulse x402.
 */

import { PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  auditSolanaMint,
  getSampleMintAudit,
  getSamplePriorityFees,
  getSampleTxInspect,
  getSolanaPriorityFees,
  inspectSolanaTransaction,
  validateAccountsParam,
  validateBase58Pubkey,
  validateBase58Signature,
} from "./solEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "get_solana_priority_fees",
    description:
      "Query live Solana mainnet compute-unit priority-fee percentiles (p25/p50/p75/p90), Jito bundle tip floor, and USD costs for 200k/400k/1.4M CU swaps (or pass sample=true).",
    annotations: {
      title: "Solana Priority-Fee & Jito Tip Oracle",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        accounts: { type: "string", description: "Optional comma-separated Solana writable account pubkeys (up to 16)" },
        maxUsdBudget: { type: "number", minimum: 0.0001, maximum: 100, description: "Max USD fee budget per swap" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network RPC calls" },
      },
    },
  },
  {
    name: "inspect_solana_transaction",
    description:
      "Inspect a Solana transaction signature for finality status, computeUnitsConsumed, USD fee, invoked program IDs, and pre/post SOL + SPL token balance deltas.",
    annotations: {
      title: "Solana Tx Balance-Delta Inspector",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        signature: { type: "string", minLength: 64, maxLength: 90, description: "Base58 Solana transaction signature" },
        sample: { type: "boolean", description: "Return calibrated offline sample without RPC calls" },
      },
    },
  },
  {
    name: "audit_solana_token_mint",
    description:
      "Audit any Solana SPL or Token-2022 mint for mintAuthority, freezeAuthority, top-10 holder concentration, and DexScreener liquidity/FDV rug risk score.",
    annotations: {
      title: "Solana SPL & Token-2022 Mint Rug Scanner",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        mint: { type: "string", minLength: 32, maxLength: 44, description: "Base58 Solana token mint address" },
        sample: { type: "boolean", description: "Return calibrated offline sample without RPC calls" },
      },
    },
  },
  {
    name: "get_solana_priority_fees_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): live Solana priority-fee percentiles, Jito tip floor, and SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Solana Priority-Fee Oracle (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        accounts: { type: "string" },
        maxUsdBudget: { type: "number", minimum: 0.0001, maximum: 100 },
      },
    },
  },
  {
    name: "inspect_solana_transaction_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): live Solana transaction confirmation, CU, SOL/SPL balance deltas & SHA-256 auditReceipt.",
    annotations: {
      title: "Paid Solana Tx Inspector (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["signature"],
      properties: {
        signature: { type: "string", minLength: 64, maxLength: 90 },
      },
    },
  },
  {
    name: "audit_solana_token_mint_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): live SPL/Token-2022 mint rug audit, top-10 concentration & DexScreener liquidity.",
    annotations: {
      title: "Paid Solana Mint Rug Audit (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["mint"],
      properties: {
        mint: { type: "string", minLength: 32, maxLength: 44 },
      },
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonRpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

function toolResult(data, isError = false) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
    isError,
  };
}

async function runPaidMcpTool({ headers, baseUrl, pathname, amountAtomic, description, runner }) {
  const resourceUrl = `${baseUrl}${pathname}`;
  const paymentPayload = extractPaymentHeader(headers);
  if (!paymentPayload) {
    return toolResult(buildPaymentRequiredBody({ amountAtomic, resourceUrl, description }), true);
  }
  const settled = await verifyAndSettleX402({ paymentPayload, amountAtomic, resourceUrl, description });
  if (!settled.ok) {
    return toolResult(
      {
        ...buildPaymentRequiredBody({ amountAtomic, resourceUrl, description }),
        verificationFailedReason: settled.reason,
      },
      true
    );
  }
  const out = await runner();
  return toolResult({ ...out, x402_settlement: settled.settlement }, false);
}

export async function handleMcpRequest(rpc, { baseUrl = "https://solpulse.psyverse.fun", headers = {} } = {}) {
  if (!rpc || typeof rpc !== "object") {
    return jsonRpcError(null, -32600, "Invalid JSON-RPC request");
  }
  const { id, method, params = {} } = rpc;
  if (method && String(method).startsWith("notifications/")) return null;

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: params.protocolVersion || "2025-03-26",
        serverInfo: { name: SERVICE_NAME, version: SERVICE_VERSION, id: SERVICE_ID },
        capabilities: { tools: { listChanged: false } },
      },
    };
  }

  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: TOOL_LIST } };

  if (method === "tools/call") {
    const name = params.name;
    const args = params.arguments || {};

    if (name === "get_solana_priority_fees") {
      if (args.sample) return { jsonrpc: "2.0", id, result: toolResult(getSamplePriorityFees()) };
      const err = validateAccountsParam(args.accounts);
      if (err) return { jsonrpc: "2.0", id, result: toolResult({ error: err }, true) };
      const out = await getSolanaPriorityFees({ accounts: args.accounts || [], maxUsdBudget: args.maxUsdBudget });
      return { jsonrpc: "2.0", id, result: toolResult(out) };
    }

    if (name === "inspect_solana_transaction") {
      if (args.sample || !args.signature) return { jsonrpc: "2.0", id, result: toolResult(getSampleTxInspect()) };
      const err = validateBase58Signature(args.signature);
      if (err) return { jsonrpc: "2.0", id, result: toolResult({ error: err }, true) };
      const out = await inspectSolanaTransaction({ signature: args.signature });
      return { jsonrpc: "2.0", id, result: toolResult(out) };
    }

    if (name === "audit_solana_token_mint") {
      if (args.sample || !args.mint) return { jsonrpc: "2.0", id, result: toolResult(getSampleMintAudit()) };
      const err = validateBase58Pubkey(args.mint, "mint");
      if (err) return { jsonrpc: "2.0", id, result: toolResult({ error: err }, true) };
      const out = await auditSolanaMint({ mint: args.mint });
      return { jsonrpc: "2.0", id, result: toolResult(out) };
    }

    if (name === "get_solana_priority_fees_paid") {
      const err = validateAccountsParam(args.accounts);
      if (err) return { jsonrpc: "2.0", id, result: toolResult({ error: err }, true) };
      const res = await runPaidMcpTool({
        headers,
        baseUrl,
        pathname: "/api/sol/priority-fees",
        amountAtomic: PRICING.priorityFeesAtomic,
        description: "Solana priority-fee percentile oracle & Jito bundle tip floor ($0.002 Base USDC)",
        runner: () => getSolanaPriorityFees({ accounts: args.accounts || [], maxUsdBudget: args.maxUsdBudget }),
      });
      return { jsonrpc: "2.0", id, result: res };
    }

    if (name === "inspect_solana_transaction_paid") {
      const err = validateBase58Signature(args.signature);
      if (err) return { jsonrpc: "2.0", id, result: toolResult({ error: err }, true) };
      const res = await runPaidMcpTool({
        headers,
        baseUrl,
        pathname: "/api/sol/tx-inspect",
        amountAtomic: PRICING.txInspectAtomic,
        description: "Solana tx confirmation, compute units & balance-delta inspector ($0.002 Base USDC)",
        runner: () => inspectSolanaTransaction({ signature: args.signature }),
      });
      return { jsonrpc: "2.0", id, result: res };
    }

    if (name === "audit_solana_token_mint_paid") {
      const err = validateBase58Pubkey(args.mint, "mint");
      if (err) return { jsonrpc: "2.0", id, result: toolResult({ error: err }, true) };
      const res = await runPaidMcpTool({
        headers,
        baseUrl,
        pathname: "/api/sol/mint-audit",
        amountAtomic: PRICING.mintAuditAtomic,
        description: "Solana SPL/Token-2022 mint rug & liquidity audit ($0.002 Base USDC)",
        runner: () => auditSolanaMint({ mint: args.mint }),
      });
      return { jsonrpc: "2.0", id, result: res };
    }

    return jsonRpcError(id, -32601, `Unknown tool: ${name}`);
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}
