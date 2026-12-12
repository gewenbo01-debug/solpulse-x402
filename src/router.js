/**
 * Shared HTTP router for Vercel Serverless (api/index.js) and local Node server (server.js).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CANONICAL_URL,
  DEFAULT_SAMPLE_MINT,
  DEFAULT_SAMPLE_SIG,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
  SOLPULSE_GUIDES,
} from "./config.js";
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
import { buildLlmsTxt, buildOpenApiSpec, buildX402Catalog } from "./discovery.js";
import { MCP_TOOLS, handleMcpRequest } from "./mcp.js";
import { renderBadgeSvg, renderGuidePage, renderHomePage, renderReportPage } from "./pages.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  getKitManifest,
  verifyKitToken,
  verifyOnChainStablecoinOrder,
} from "./txVerifier.js";
import {
  buildCompactPaymentHeader,
  buildPaymentRequiredBody,
  encodeBase64Json,
  extractPaymentHeader,
  verifyAndSettleX402,
} from "./x402.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, PAYMENT-SIGNATURE, X-PAYMENT, Authorization",
    "Access-Control-Expose-Headers": "PAYMENT-REQUIRED, PAYMENT-RESPONSE, X-PAYMENT-RESPONSE",
    ...extra,
  };
}

function sendRaw(req, res, statusCode, body, headers = {}) {
  res.writeHead(statusCode, corsHeaders(headers));
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  res.end(body);
}

function sendJson(req, res, statusCode, data, extraHeaders = {}) {
  sendRaw(req, res, statusCode, JSON.stringify(data, null, 2), {
    "Content-Type": "application/json; charset=utf-8",
    ...extraHeaders,
  });
}

function sendHtml(req, res, statusCode, html) {
  sendRaw(req, res, statusCode, html, {
    "Content-Type": "text/html; charset=utf-8",
  });
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function getBaseUrl(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";
  if (host.includes("solpulse.psyverse.fun")) return CANONICAL_URL;
  if (!host) return CANONICAL_URL;
  const proto =
    req.headers["x-forwarded-proto"] ||
    (host.startsWith("127.0.0.1") || host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function handlePaidX402Route({
  req,
  res,
  baseUrl,
  amountAtomic,
  description,
  bazaarMeta,
  validateInput,
  runner,
}) {
  const resourceUrl = `${baseUrl}${new URL(req.url, baseUrl).pathname}`;
  const paymentPayload = extractPaymentHeader(req.headers);

  if (!paymentPayload) {
    const body = buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta });
    const encoded = encodeBase64Json(body);
    return sendJson(req, res, 402, body, {
      "PAYMENT-REQUIRED": encoded.length <= 8192 ? encoded : buildCompactPaymentHeader({ amountAtomic, resourceUrl, description }),
    });
  }

  const inputError = validateInput ? validateInput() : null;
  if (inputError) {
    return sendJson(req, res, 400, { error: inputError });
  }

  let settled;
  try {
    settled = await verifyAndSettleX402({
      paymentPayload,
      amountAtomic,
      resourceUrl,
      description,
    });
  } catch (err) {
    return sendJson(req, res, 400, { error: err?.message || "Invalid request parameters" });
  }

  if (!settled.ok) {
    const body = {
      ...buildPaymentRequiredBody({ amountAtomic, resourceUrl, description, bazaarMeta }),
      verificationFailedReason: settled.reason,
    };
    const encoded = encodeBase64Json(body);
    return sendJson(req, res, 402, body, {
      "PAYMENT-REQUIRED": encoded.length <= 8192 ? encoded : buildCompactPaymentHeader({ amountAtomic, resourceUrl, description }),
    });
  }

  const result = await runner();
  const receiptHeader = encodeBase64Json({
    success: true,
    payer: settled.payer,
    settlement: settled.settlement,
  });
  return sendJson(
    req,
    res,
    200,
    { ...result, x402_settlement: settled.settlement },
    { "PAYMENT-RESPONSE": receiptHeader, "X-PAYMENT-RESPONSE": receiptHeader }
  );
}

export async function routeRequest(req, res) {
  if (req.method === "OPTIONS") {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }

  const baseUrl = getBaseUrl(req);
  const parsedUrl = new URL(req.url, baseUrl);
  const pathname = parsedUrl.pathname;

  try {
    if (pathname === "/" && (req.method === "GET" || req.method === "HEAD")) {
      return sendHtml(req, res, 200, renderHomePage(baseUrl));
    }

    if (pathname.startsWith("/guides/") && (req.method === "GET" || req.method === "HEAD")) {
      const slug = pathname.replace("/guides/", "").replace(/\/$/, "");
      const guide = SOLPULSE_GUIDES.find((g) => g.slug === slug);
      if (!guide) return sendJson(req, res, 404, { error: "Guide not found" });
      return sendHtml(req, res, 200, renderGuidePage(guide, baseUrl));
    }

    if (pathname === "/report" && (req.method === "GET" || req.method === "HEAD")) {
      const mode = parsedUrl.searchParams.get("mode") || "priority-fees";
      const sample =
        mode === "mint-audit"
          ? getSampleMintAudit()
          : mode === "tx-inspect"
            ? getSampleTxInspect()
            : getSamplePriorityFees();
      return sendHtml(req, res, 200, renderReportPage(sample, baseUrl));
    }

    if (pathname === "/badge.svg" && (req.method === "GET" || req.method === "HEAD")) {
      const sample = getSamplePriorityFees();
      const metric = `p50 ${Math.round(sample.percentilesMicroLamportsPerCu.p50 / 1000)}k uL · ${sample.congestionLevel}`;
      return sendRaw(req, res, 200, renderBadgeSvg({ label: "SolPulse Solana", metric }), {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      });
    }

    if (pathname === "/icon.svg" && (req.method === "GET" || req.method === "HEAD")) {
      const buf = fs.readFileSync(path.join(PUBLIC_DIR, "icon.svg"));
      return sendRaw(req, res, 200, buf, { "Content-Type": "image/svg+xml; charset=utf-8" });
    }

    if (pathname === "/og.png" && (req.method === "GET" || req.method === "HEAD")) {
      const ogPath = path.join(PUBLIC_DIR, "og.png");
      if (fs.existsSync(ogPath)) {
        return sendRaw(req, res, 200, fs.readFileSync(ogPath), { "Content-Type": "image/png" });
      }
      return sendJson(req, res, 404, { error: "og.png not generated yet" });
    }

    if (pathname === "/robots.txt" && (req.method === "GET" || req.method === "HEAD")) {
      return sendRaw(req, res, 200, `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`, {
        "Content-Type": "text/plain; charset=utf-8",
      });
    }

    if (pathname === "/sitemap.xml" && (req.method === "GET" || req.method === "HEAD")) {
      const urls = [
        `${baseUrl}/`,
        `${baseUrl}/report`,
        ...SOLPULSE_GUIDES.map((g) => `${baseUrl}/guides/${g.slug}`),
      ];
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
        .map((u) => `  <url><loc>${u}</loc></url>`)
        .join("\n")}\n</urlset>\n`;
      return sendRaw(req, res, 200, xml, { "Content-Type": "application/xml; charset=utf-8" });
    }

    if (pathname === "/llms.txt" && (req.method === "GET" || req.method === "HEAD")) {
      return sendRaw(req, res, 200, buildLlmsTxt(baseUrl), { "Content-Type": "text/plain; charset=utf-8" });
    }

    if (pathname === "/openapi.json" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, buildOpenApiSpec(baseUrl));
    }

    if (
      (pathname === "/.well-known/x402" ||
        pathname === "/.well-known/x402.json" ||
        pathname === "/api/x402/catalog") &&
      (req.method === "GET" || req.method === "HEAD")
    ) {
      return sendJson(req, res, 200, buildX402Catalog(baseUrl));
    }

    if (pathname === "/.well-known/mcp.json" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, {
        $schema: "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json",
        name: "io.github.gewenbo01-debug/solpulse-x402",
        title: SERVICE_NAME,
        version: SERVICE_VERSION,
        description: "Zero-key Solana priority-fee & Jito tip oracle, tx balance-delta inspector, and SPL mint rug scanner.",
        url: baseUrl,
        remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
      });
    }

    if (pathname === "/api/health" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, {
        status: "ok",
        service: SERVICE_ID,
        version: SERVICE_VERSION,
        payTo: PAY_TO_ADDRESS,
        ens: "gewenbo.eth",
        network: "eip155:8453",
        timestamp: new Date().toISOString(),
      });
    }

    if (pathname === "/api/sample/priority-fees" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getSamplePriorityFees());
    }

    if (pathname === "/api/sample/tx-inspect" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getSampleTxInspect());
    }

    if (pathname === "/api/sample/mint-audit" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getSampleMintAudit());
    }

    if (pathname === "/api/kit-manifest" && (req.method === "GET" || req.method === "HEAD")) {
      return sendJson(req, res, 200, getKitManifest());
    }

    if (pathname === "/api/sample-kit" && (req.method === "GET" || req.method === "HEAD")) {
      const zip = buildSampleZipBuffer();
      return sendRaw(req, res, 200, zip, {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="solpulse-sample-kit.zip"',
        "Content-Length": String(zip.length),
      });
    }

    if (pathname === "/api/preview" && (req.method === "GET" || req.method === "POST")) {
      const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
      const mode = parsedUrl.searchParams.get("mode") || body.mode || "priority-fees";
      if (mode === "mint-audit") {
        const mint = parsedUrl.searchParams.get("mint") || body.mint || DEFAULT_SAMPLE_MINT;
        const err = validateBase58Pubkey(mint, "mint");
        if (err) return sendJson(req, res, 400, { error: err });
        return sendJson(req, res, 200, await auditSolanaMint({ mint }));
      }
      if (mode === "tx-inspect") {
        const signature = parsedUrl.searchParams.get("signature") || body.signature || DEFAULT_SAMPLE_SIG;
        const err = validateBase58Signature(signature);
        if (err) return sendJson(req, res, 400, { error: err });
        return sendJson(req, res, 200, await inspectSolanaTransaction({ signature }));
      }
      const accounts = parsedUrl.searchParams.get("accounts") || body.accounts || "";
      const err = validateAccountsParam(accounts);
      if (err) return sendJson(req, res, 400, { error: err });
      return sendJson(req, res, 200, await getSolanaPriorityFees({ accounts }));
    }

    if (pathname === "/api/verify-tx" && req.method === "POST") {
      const body = await readJsonBody(req);
      const result = await verifyOnChainStablecoinOrder({
        chain: body.chain || "base",
        txHash: body.txHash || "",
      });
      return sendJson(req, res, result.status, result);
    }

    if (pathname === "/api/download-kit" && (req.method === "GET" || req.method === "HEAD")) {
      const token = parsedUrl.searchParams.get("token") || "";
      const check = verifyKitToken(token);
      if (!check.valid) return sendJson(req, res, 401, { error: check.reason });
      const zip = buildZipBuffer();
      return sendRaw(req, res, 200, zip, {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="solpulse-rpc-guard-kit-v1.0.zip"',
        "Content-Length": String(zip.length),
      });
    }

    if (pathname === "/api/sol/priority-fees" && (req.method === "GET" || req.method === "POST" || req.method === "HEAD")) {
      const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
      const accounts = parsedUrl.searchParams.get("accounts") || body.accounts || "";
      const maxUsdBudget = Number(parsedUrl.searchParams.get("maxUsdBudget") || body.maxUsdBudget || 0.05);
      const sample = parsedUrl.searchParams.get("sample") === "1" || body.sample === true;
      return handlePaidX402Route({
        req,
        res,
        baseUrl,
        amountAtomic: PRICING.priorityFeesAtomic,
        description: "Solana mainnet compute-unit priority-fee percentiles & Jito bundle tip floor ($0.002 Base USDC)",
        bazaarMeta: {
          method: "GET",
          queryParams: { accounts: "", maxUsdBudget: "0.05" },
          outputExample: getSamplePriorityFees(),
        },
        validateInput: () => (sample ? null : validateAccountsParam(accounts)),
        runner: () => (sample ? getSamplePriorityFees() : getSolanaPriorityFees({ accounts, maxUsdBudget })),
      });
    }

    if (pathname === "/api/sol/tx-inspect" && (req.method === "GET" || req.method === "POST" || req.method === "HEAD")) {
      const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
      const signature = parsedUrl.searchParams.get("signature") || body.signature || "";
      const sample = parsedUrl.searchParams.get("sample") === "1" || body.sample === true;
      return handlePaidX402Route({
        req,
        res,
        baseUrl,
        amountAtomic: PRICING.txInspectAtomic,
        description: "Solana transaction confirmation, computeUnitsConsumed & SOL/SPL balance deltas ($0.002 Base USDC)",
        bazaarMeta: {
          method: "GET",
          queryParams: { signature: DEFAULT_SAMPLE_SIG },
          outputExample: getSampleTxInspect(),
        },
        validateInput: () => (sample ? null : validateBase58Signature(signature)),
        runner: () => (sample ? getSampleTxInspect() : inspectSolanaTransaction({ signature })),
      });
    }

    if (pathname === "/api/sol/mint-audit" && (req.method === "GET" || req.method === "POST" || req.method === "HEAD")) {
      const body = req.method === "POST" ? await readJsonBody(req).catch(() => ({})) : {};
      const mint = parsedUrl.searchParams.get("mint") || body.mint || "";
      const sample = parsedUrl.searchParams.get("sample") === "1" || body.sample === true;
      return handlePaidX402Route({
        req,
        res,
        baseUrl,
        amountAtomic: PRICING.mintAuditAtomic,
        description: "Solana SPL/Token-2022 mintAuthority, freezeAuthority, top-10 holders & DexScreener rug audit ($0.002 Base USDC)",
        bazaarMeta: {
          method: "GET",
          queryParams: { mint: DEFAULT_SAMPLE_MINT },
          outputExample: getSampleMintAudit(),
        },
        validateInput: () => (sample ? null : validateBase58Pubkey(mint, "mint")),
        runner: () => (sample ? getSampleMintAudit() : auditSolanaMint({ mint })),
      });
    }

    if (pathname === "/mcp") {
      if (req.method === "GET" || req.method === "HEAD") {
        return sendJson(req, res, 200, {
          name: SERVICE_ID,
          version: SERVICE_VERSION,
          transport: "streamable-http",
          tools: MCP_TOOLS.map((t) => ({ name: t.name, title: t.annotations?.title, annotations: t.annotations })),
        });
      }
      if (req.method === "POST") {
        const rpc = await readJsonBody(req).catch(() => null);
        const out = await handleMcpRequest(rpc, { baseUrl, headers: req.headers });
        if (out === null) {
          res.writeHead(204, corsHeaders());
          res.end();
          return;
        }
        return sendJson(req, res, 200, out);
      }
    }

    return sendJson(req, res, 404, { error: "Not found", path: pathname });
  } catch (err) {
    return sendJson(req, res, 500, { error: err?.message || "Internal Server Error" });
  }
}
