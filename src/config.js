/**
 * Core configuration for SolPulse x402.
 */

export const SERVICE_ID = "solpulse-x402";
export const SERVICE_NAME = "SolPulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://solpulse.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/solpulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/solpulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/solpulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.SOLPULSE_LICENSE_SECRET || "solpulse-x402-rpc-guard-kit-secret-2026";

export const PRICING = {
  priorityFeesAtomic: "2000", // $0.002 USDC on Base
  txInspectAtomic: "2000", // $0.002 USDC on Base
  mintAuditAtomic: "2000", // $0.002 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const SOLANA_RPC_URLS = [
  "https://api.mainnet-beta.solana.com",
  "https://solana-rpc.publicnode.com",
];

export const JITO_TIP_FLOOR_URL = "https://bundles.jito.wtf/api/v1/bundles/tip_floor";
export const DEXSCREENER_TOKENS_URL = "https://api.dexscreener.com/latest/dex/tokens/";
export const COINBASE_SOL_URL = "https://api.coinbase.com/v2/prices/SOL-USD/spot";

export const DEFAULT_SAMPLE_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"; // Solana USDC
export const DEFAULT_SAMPLE_ACCOUNT = "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4"; // Jupiter v6
export const DEFAULT_SAMPLE_SIG =
  "35CbEDy9YDUdcEAs7Tz2r2Ww9D2aM6SMKYrWzuVWxtcMPgEe1S8sEBaiuCXc7qiXAgnXxq8iiaxiEUGjZavLv1UE";

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: [
      "https://mainnet.base.org",
      "https://base-rpc.publicnode.com",
      "https://1rpc.io/base",
    ],
    tokens: {
      USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
    },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: [
      "https://arb1.arbitrum.io/rpc",
      "https://arbitrum-one-rpc.publicnode.com",
      "https://1rpc.io/arb",
    ],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: [
      "https://mainnet.optimism.io",
      "https://optimism-rpc.publicnode.com",
      "https://1rpc.io/op",
    ],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: [
      "https://polygon-bor-rpc.publicnode.com",
      "https://1rpc.io/matic",
      "https://polygon-rpc.com",
    ],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: [
      "https://ethereum-rpc.publicnode.com",
      "https://1rpc.io/eth",
      "https://cloudflare-eth.com",
    ],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const SOLPULSE_GUIDES = [
  {
    slug: "solana-priority-fees-compute-unit-guide",
    title: "Solana Priority Fees & Compute Unit Percentiles Explained for Bots",
    description:
      "How getRecentPrioritizationFees microLamports/CU percentiles (p25/p50/p75/p90) prevent dropped swaps without overpaying.",
    summary:
      "Static Solana priority fees either drop during token launches or overpay 5x during quiet slots. Learn how to size SetComputeUnitPrice dynamically per writable account.",
    faqs: [
      {
        q: "How are Solana priority fees calculated in lamports?",
        a: "Priority fee in lamports equals (computeUnits * microLamportsPerCU) / 1,000,000, added on top of the 5,000-lamport base signature fee.",
      },
      {
        q: "Why pass writable account addresses to getRecentPrioritizationFees?",
        a: "Solana local fee markets isolate congestion per writable account (such as a Raydium or Jupiter pool). Passing target accounts reveals local hot-slot spikes before global averages move.",
      },
    ],
  },
  {
    slug: "jito-tip-floor-vs-priority-fee-solana",
    title: "Jito Bundle Tip Floor vs Compute-Unit Priority Fees on Solana",
    description:
      "Compare Jito 25th/50th/75th/95th percentile landed tips against standard RPC priority fees for MEV-protected routing.",
    summary:
      "Agents submitting swaps or liquidations choose between RPC priority fees and Jito bundles. Compare live tip floors in SOL and USD before signing.",
    faqs: [
      {
        q: "When should an agent use Jito tips instead of pure priority fees?",
        a: "Use Jito bundles when atomic multi-transaction ordering or revert protection matters; otherwise p50/p75 CU priority fees cost a fraction of bundle tips.",
      },
      {
        q: "Does SolPulse require a Helius or QuickNode API key?",
        a: "No. SolPulse fails over across public Solana mainnet RPC nodes, Jito tip floor endpoints, and Coinbase spot feeds automatically.",
      },
    ],
  },
  {
    slug: "solana-mint-freeze-authority-rug-check",
    title: "Solana SPL & Token-2022 Mint Authority and Freeze Authority Rug Check",
    description:
      "Verify mintAuthority, freezeAuthority, top-10 holder concentration, and DexScreener liquidity before swapping any Solana token.",
    summary:
      "Active mintAuthority lets deployers print infinite supply; active freezeAuthority turns any token into an instant honeypot. Audit every mint deterministically first.",
    faqs: [
      {
        q: "Why is active freezeAuthority dangerous for trading bots?",
        a: "If freezeAuthority is not null, the authority can freeze buyer token accounts immediately after purchase, blocking sells permanently.",
      },
      {
        q: "Does SolPulse support Token-2022 mints?",
        a: "Yes. SolPulse detects both legacy SPL Token (Tokenkeg) and Token-2022 (TokenzQd) programs via jsonParsed getAccountInfo.",
      },
    ],
  },
  {
    slug: "solana-tx-balance-delta-inspector",
    title: "Inspecting Solana Transaction Balance Deltas & Compute Units via RPC",
    description:
      "Decode pre/post SOL and SPL token balance deltas, inner program IDs, and actual computeUnitsConsumed from any signature.",
    summary:
      "Raw Solana RPC getTransaction payloads bury real net token changes inside nested preTokenBalances arrays. Normalize exact net deltas and USD fees in one call.",
    faqs: [
      {
        q: "How do I verify an autonomous Solana agent trade actually settled?",
        a: "Check signature confirmationStatus ('confirmed' or 'finalized'), confirm meta.err is null, and inspect net SPL token balance deltas for the wallet.",
      },
      {
        q: "How is computeUnitsConsumed different from ComputeBudget limit?",
        a: "ComputeBudget sets the ceiling; computeUnitsConsumed reports actual CU executed so you can tighten SetComputeUnitLimit and avoid unnecessary priority-fee spend.",
      },
    ],
  },
  {
    slug: "zero-api-key-solana-rpc-failover",
    title: "Zero-API-Key Solana Mainnet RPC Failover for x402 Agents",
    description:
      "Eliminate $49-$199/mo Solana RPC plans for bursty AI agents with multi-node JSON-RPC failover and $0.002 Base USDC x402 metering.",
    summary:
      "AI agents need deterministic Solana telemetry without managing monthly RPC subscriptions or rate-limit keys. Pay $0.002 per call on Base USDC or self-host the kit.",
    faqs: [
      {
        q: "What happens if api.mainnet-beta.solana.com rate-limits a request?",
        a: "SolPulse automatically fails over to secondary public mainnet RPC nodes with per-endpoint timeouts and deterministic response schemas.",
      },
      {
        q: "Can I verify a $19 kit payment across Arbitrum, Optimism, Polygon, Base, or Ethereum?",
        a: "Yes. Any >= $19 USDC or USDT transfer to gewenbo.eth unlocks the 8-file SolPulse RPC Guard Kit ZIP via on-chain receipt verification.",
      },
    ],
  },
];
