# SolPulse x402 · Solana Priority-Fee, Jito Tip & Mint Rug Oracle

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-solpulse-x402-77537d8c/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-solpulse-x402-77537d8c)

Zero-API-key Solana mainnet compute-unit priority-fee percentiles (`p25/p50/p75/p90/p99`), Jito MEV bundle tip floors, transaction SOL/SPL balance-delta decoding, and SPL/Token-2022 mint rug auditing via x402 Base USDC (`$0.002/call`) and Streamable HTTP / stdio MCP.

## Links

- **Live:** [solpulse.psyverse.fun](https://solpulse.psyverse.fun)
- **GitHub:** [github.com/gewenbo01-debug/solpulse-x402](https://github.com/gewenbo01-debug/solpulse-x402)
- **Bundle Hub:** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)
- **Payment Portal:** [psyverse.fun/payment](https://psyverse.fun/payment)

## x402 Endpoints (Base USDC `eip155:8453`)

- `GET /api/sol/priority-fees` — `$0.002` — `getRecentPrioritizationFees` percentiles + Jito tip floor + 200k/400k/1.4M CU USD cost
- `GET /api/sol/tx-inspect?signature=...` — `$0.002` — Finality, `computeUnitsConsumed`, USD fee & pre/post SOL/SPL deltas
- `GET /api/sol/mint-audit?mint=...` — `$0.002` — `mintAuthority`, `freezeAuthority`, top-10 concentration & DexScreener liquidity

## Quick CLI & MCP

```bash
npx -y github:gewenbo01-debug/solpulse-x402 --fees
npx -y github:gewenbo01-debug/solpulse-x402 --mint EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v
npx -y github:gewenbo01-debug/solpulse-x402 --stdio
```

Part of the [Psyverse](https://psyverse.fun) portfolio by [Gewenbo](https://psyverse.fun).
