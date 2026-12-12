/**
 * Discovery descriptors for SolPulse x402: /.well-known/x402.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  DEFAULT_SAMPLE_ACCOUNT,
  DEFAULT_SAMPLE_MINT,
  DEFAULT_SAMPLE_SIG,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { getSampleMintAudit, getSamplePriorityFees, getSampleTxInspect } from "./solEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Solana Priority-Fee Oracle, Jito Tip Floor, Tx Balance-Delta Inspector & SPL Mint Rug Scanner`,
    provider: {
      name: SERVICE_NAME,
      description:
        "Zero-API-key Solana mainnet compute-unit priority-fee percentiles, Jito bundle tips, parsed tx balance deltas, and SPL/Token-2022 mint rug audit via Base USDC (x402) or MCP.",
      ens: "gewenbo.eth",
      wallet: PAY_TO_ADDRESS,
      url: baseUrl,
      github: GITHUB_REPO_URL,
      paymentPortal: PAYMENT_PORTAL,
      bundleHub: HUB_URL,
    },
    mcp: {
      transport: "streamable-http",
      url: `${baseUrl}/mcp`,
      tools: [
        "get_solana_priority_fees",
        "inspect_solana_transaction",
        "audit_solana_token_mint",
        "get_solana_priority_fees_paid",
        "inspect_solana_transaction_paid",
        "audit_solana_token_mint_paid",
      ],
    },
    resources: [
      {
        method: "GET",
        url: `${baseUrl}/api/sample/priority-fees`,
        pricing: "FREE",
        description: "Calibrated Solana priority-fee & Jito tip floor sample",
      },
      {
        method: "GET",
        url: `${baseUrl}/api/sample/tx-inspect`,
        pricing: "FREE",
        description: "Calibrated Solana transaction balance-delta & CU sample",
      },
      {
        method: "GET",
        url: `${baseUrl}/api/sample/mint-audit`,
        pricing: "FREE",
        description: "Calibrated SPL/Token-2022 mint & freeze authority audit sample",
      },
      {
        method: "GET",
        url: `${baseUrl}/api/sol/priority-fees`,
        pricing: "$0.002 USDC (Base)",
        description:
          "Live Solana mainnet compute-unit priority-fee percentiles (p25/p50/p75/p90), Jito tip floor, and 200k/400k/1.4M CU swap USD costs",
        accepts: buildAccept(
          PRICING.priorityFeesAtomic,
          "Solana priority-fee percentile oracle & Jito bundle tip floor ($0.002 Base USDC)",
          `${baseUrl}/api/sol/priority-fees`
        ),
      },
      {
        method: "GET",
        url: `${baseUrl}/api/sol/tx-inspect`,
        pricing: "$0.002 USDC (Base)",
        description:
          "Live Solana transaction confirmation status, computeUnitsConsumed, USD fee & pre/post SOL + SPL balance deltas",
        accepts: buildAccept(
          PRICING.txInspectAtomic,
          "Solana tx confirmation, compute units & balance-delta inspector ($0.002 Base USDC)",
          `${baseUrl}/api/sol/tx-inspect`
        ),
      },
      {
        method: "GET",
        url: `${baseUrl}/api/sol/mint-audit`,
        pricing: "$0.002 USDC (Base)",
        description:
          "Live SPL/Token-2022 mintAuthority, freezeAuthority, top-10 holder concentration & DexScreener liquidity rug audit",
        accepts: buildAccept(
          PRICING.mintAuditAtomic,
          "Solana SPL/Token-2022 mint rug & liquidity audit ($0.002 Base USDC)",
          `${baseUrl}/api/sol/mint-audit`
        ),
      },
    ],
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key Solana mainnet priority-fee percentiles, Jito tip floor, tx balance-delta inspector, and SPL/Token-2022 mint rug scanner via x402 Base USDC and MCP.",
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: { summary: "Service health check", responses: { 200: { description: "Healthy" } } },
      },
      "/api/sol/priority-fees": {
        get: {
          summary: "Live Solana priority-fee percentiles & Jito tip floor ($0.002 Base USDC x402)",
          "x-payment-info": { pricingMode: "fixed", priceUsd: "0.002", network: "eip155:8453" },
          parameters: [
            { name: "accounts", in: "query", schema: { type: "string" }, example: DEFAULT_SAMPLE_ACCOUNT },
            { name: "maxUsdBudget", in: "query", schema: { type: "string" }, example: "0.05" },
          ],
          responses: {
            200: {
              description: "Priority-fee & Jito report",
              content: { "application/json": { example: getSamplePriorityFees() } },
            },
            402: { description: "x402 Payment Required ($0.002 Base USDC)" },
          },
        },
      },
      "/api/sol/tx-inspect": {
        get: {
          summary: "Live Solana tx finality, CU & SOL/SPL balance deltas ($0.002 Base USDC x402)",
          "x-payment-info": { pricingMode: "fixed", priceUsd: "0.002", network: "eip155:8453" },
          parameters: [
            { name: "signature", in: "query", required: true, schema: { type: "string" }, example: DEFAULT_SAMPLE_SIG },
          ],
          responses: {
            200: {
              description: "Transaction inspection report",
              content: { "application/json": { example: getSampleTxInspect() } },
            },
            402: { description: "x402 Payment Required ($0.002 Base USDC)" },
          },
        },
      },
      "/api/sol/mint-audit": {
        get: {
          summary: "Live Solana SPL/Token-2022 mint rug & liquidity audit ($0.002 Base USDC x402)",
          "x-payment-info": { pricingMode: "fixed", priceUsd: "0.002", network: "eip155:8453" },
          parameters: [
            { name: "mint", in: "query", required: true, schema: { type: "string" }, example: DEFAULT_SAMPLE_MINT },
          ],
          responses: {
            200: {
              description: "Mint audit report",
              content: { "application/json": { example: getSampleMintAudit() } },
            },
            402: { description: "x402 Payment Required ($0.002 Base USDC)" },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key Solana priority-fee percentile oracle, Jito bundle tip floor, transaction balance-delta inspector, and SPL/Token-2022 mint rug scanner via x402 Base USDC & MCP.

## Base URL
${baseUrl}

## Paid x402 Endpoints (Base USDC eip155:8453)
- GET ${baseUrl}/api/sol/priority-fees ($0.002) — Live getRecentPrioritizationFees p25/p50/p75/p90, Jito tip floor, and 200k/400k/1.4M CU USD swap costs
- GET ${baseUrl}/api/sol/tx-inspect?signature=... ($0.002) — Confirmation status, computeUnitsConsumed, USD fee & SOL/SPL balance deltas
- GET ${baseUrl}/api/sol/mint-audit?mint=... ($0.002) — mintAuthority, freezeAuthority, top-10 holder concentration & DexScreener liquidity rug score

## Free Endpoints & MCP
- GET ${baseUrl}/api/sample/priority-fees
- GET ${baseUrl}/api/sample/tx-inspect
- GET ${baseUrl}/api/sample/mint-audit
- POST ${baseUrl}/mcp (Streamable HTTP MCP · 6 read-only tools)
- GET ${baseUrl}/api/sample-kit (Free 2-file starter ZIP)

## $19 SolPulse RPC Guard Kit ZIP (8 production files)
Pay $19 USDC/USDT on Base, Arbitrum, Optimism, Polygon, or Ethereum to ${PAY_TO_ADDRESS} (gewenbo.eth), or $19 via PayPal (https://paypal.me/gewenbo888/19), then verify txHash at POST ${baseUrl}/api/verify-tx.
Or unlock all kits in the $59 Sovereign AI Bundle at ${HUB_URL}.
`;
}
