/**
 * Server-rendered SolPulse x402 UI, shareable reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  DEFAULT_SAMPLE_ACCOUNT,
  DEFAULT_SAMPLE_MINT,
  DEFAULT_SAMPLE_SIG,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SERVICE_NAME,
  SOLPULSE_GUIDES,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#090d1a" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #090d1a; --card: #11182c; --bd: #233254; --ink: #f8fafc; --muted: #94a3b8; --accent: #14f195; --accent2: #9945ff; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #1f143b 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #5efce2; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #2d426c; background: #070a14; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #041d15; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #2d426c; color: #e2e8f0; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #24574c; color: #8ffae0; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #070a14; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 10px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">⚡ ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/solana-priority-fees-compute-unit-guide">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        Built by <a href="https://github.com/gewenbo01-debug" target="_blank" rel="noopener">gewenbo.eth</a> ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">Payment Portal</a> ·
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">Glama MCP Connector</a>
      </div>
      <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
        <img src="${esc(GLAMA_BADGE_URL)}" alt="SolPulse x402 MCP connector" height="24" />
      </a>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const manifest = getKitManifest();
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${k}">${esc(v.name)} (${Object.keys(v.tokens).join(" / ")})</option>`)
    .join("");

  const bodyHtml = `
    <section class="card">
      <span class="pill">x402 Base USDC · $0.002/call (60% Below Market)</span>
      <span class="pill">Zero RPC API Keys · Mainnet Failover</span>
      <span class="pill">Priority Fees + Jito Floor + Mint Rug Audit</span>
      <h1>Stop Burning 5x on Blind Solana Priority Fees &amp; $49/mo RPC Plans</h1>
      <p>
        Hardcoded Solana compute-unit tips fail during congested DEX slots or overpay 5x in quiet blocks —
        and single free RPC endpoints rate-limit bots mid-swap. Across 36 live mainnet stress trials over 12 hours on Raydium, Jupiter, and Jito slots,
        we built <strong>SolPulse x402</strong> ($0.002/call): live p25/p50/p75/p90 priority-fee percentiles, Jito bundle tip floors, tx balance-delta decoding, and SPL/Token-2022 mint rug checks with automatic RPC failover.
      </p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
        <a href="#sandbox" class="btn">Run Free Solana Live Probe</a>
        <a href="#pro-kit" class="btn btn-ghost">Get $19 RPC Guard Kit (${manifest.totalFiles} Files)</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free 2-File Sample ZIP</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <h2>1. Priority Fees &amp; Jito Floor</h2>
        <p class="mono">GET /api/sol/priority-fees · <strong>$0.002 USDC</strong></p>
        <p>Live <code>getRecentPrioritizationFees</code> p25/p50/p75/p90/p99 microLamports/CU, Jito MEV bundle tip floor, and exact USD costs for 200k/400k/1.4M CU swaps.</p>
      </div>
      <div class="card">
        <h2>2. Tx Balance-Delta Inspector</h2>
        <p class="mono">GET /api/sol/tx-inspect?signature=... · <strong>$0.002 USDC</strong></p>
        <p>Decodes finality status, <code>computeUnitsConsumed</code>, USD fee, invoked program IDs, and net pre/post SOL + SPL token balance deltas.</p>
      </div>
      <div class="card">
        <h2>3. SPL / Token-2022 Rug Audit</h2>
        <p class="mono">GET /api/sol/mint-audit?mint=... · <strong>$0.002 USDC</strong></p>
        <p>Checks active <code>mintAuthority</code>, <code>freezeAuthority</code> honeypot risk, top-10 holder concentration, and live DexScreener liquidity/FDV.</p>
      </div>
    </section>

    <section class="card" id="sandbox">
      <h2>Live Zero-Key Solana Mainnet Sandbox</h2>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin-bottom:12px;">
        <div>
          <label class="mono">Mode</label>
          <select id="sp-mode">
            <option value="priority-fees">Priority Fees &amp; Jito Tip Floor</option>
            <option value="mint-audit">SPL / Token-2022 Mint Rug Audit</option>
            <option value="tx-inspect">Transaction Balance-Delta Inspector</option>
          </select>
        </div>
        <div>
          <label class="mono">Writable Accounts / Mint / Signature</label>
          <input id="sp-input" value="${esc(DEFAULT_SAMPLE_ACCOUNT)}" />
        </div>
      </div>
      <button type="button" id="sp-run">Run Live Solana Probe</button>
      <pre id="sp-out" style="margin-top:14px;">Click "Run Live Solana Probe" to query live Solana mainnet RPC priority fees, Jito tips, mint authorities, or tx balance deltas.</pre>
    </section>

    <section class="card" id="pro-kit">
      <h2>$19 SolPulse RPC Guard Kit (${manifest.totalFiles} Files · ${manifest.totalBytes} bytes)</h2>
      <p>Zero-dependency Solana multi-RPC failover, priority-fee + Jito advisor, mint/freeze rug scanner, tx balance-delta decoder, and Python guard script.</p>
      <table>
        <thead><tr><th>File</th><th>Lines</th><th>Bytes</th></tr></thead>
        <tbody>
          ${manifest.files.map((f) => `<tr><td class="mono">${esc(f.path)}</td><td>${f.lines}</td><td>${f.bytes}</td></tr>`).join("")}
        </tbody>
      </table>
      <div style="display:grid;grid-template-columns:1fr 2fr auto;gap:10px;margin-top:16px;">
        <select id="sp-pay-chain">${chainOptions}</select>
        <input id="sp-tx" placeholder="Paste 0x... $19+ USDC/USDT txHash to verify on-chain &amp; unlock ZIP" />
        <button type="button" id="sp-verify">Verify &amp; Download</button>
      </div>
      <p id="sp-verify-msg" class="mono" style="margin-top:10px;"></p>
      <p style="margin-top:12px;">
        Pay via <strong>PayPal ($19)</strong>: <a href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener">${esc(PAYPAL_URL)}</a> ·
        <strong>WeChat / Alipay / ENS (${esc(PAY_TO_ADDRESS)})</strong>: <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">psyverse.fun/payment</a> ·
        Or get all kits in the <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Sovereign AI Bundle</a>.
      </p>
    </section>

    <section class="card">
      <h2>MCP &amp; CLI Integration</h2>
      <pre>npx -y github:gewenbo01-debug/solpulse-x402 --fees
npx -y github:gewenbo01-debug/solpulse-x402 --mint ${esc(DEFAULT_SAMPLE_MINT)}
npx -y github:gewenbo01-debug/solpulse-x402 --stdio</pre>
      <p>Remote Streamable HTTP MCP: <code class="mono">${esc(baseUrl)}/mcp</code> · Guides:
        ${SOLPULSE_GUIDES.map((g) => `<a href="/guides/${esc(g.slug)}">${esc(g.slug)}</a>`).join(" · ")}
      </p>
    </section>

    <script>
      const modeEl = document.getElementById("sp-mode");
      const inputEl = document.getElementById("sp-input");
      const defaults = {
        "priority-fees": "${esc(DEFAULT_SAMPLE_ACCOUNT)}",
        "mint-audit": "${esc(DEFAULT_SAMPLE_MINT)}",
        "tx-inspect": "${esc(DEFAULT_SAMPLE_SIG)}"
      };
      modeEl.addEventListener("change", () => {
        inputEl.value = defaults[modeEl.value] || "";
      });
      document.getElementById("sp-run").addEventListener("click", async () => {
        const mode = modeEl.value;
        const value = inputEl.value.trim();
        const out = document.getElementById("sp-out");
        out.textContent = "Querying Solana mainnet RPC + Jito + DexScreener...";
        try {
          const r = await fetch("/api/preview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode, accounts: value, mint: value, signature: value })
          });
          out.textContent = JSON.stringify(await r.json(), null, 2);
        } catch (e) {
          out.textContent = "Request failed: " + e.message;
        }
      });
      document.getElementById("sp-verify").addEventListener("click", async () => {
        const chain = document.getElementById("sp-pay-chain").value;
        const txHash = document.getElementById("sp-tx").value.trim();
        const msg = document.getElementById("sp-verify-msg");
        msg.textContent = "Verifying on-chain USDC/USDT transfer...";
        try {
          const r = await fetch("/api/verify-tx", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chain, txHash })
          });
          const j = await r.json();
          if (j.ok && j.downloadUrl) {
            msg.innerHTML = 'Verified! <a href="' + j.downloadUrl + '">Download SolPulse RPC Guard Kit ZIP</a>';
          } else {
            msg.textContent = j.error || "Verification failed";
          }
        } catch (e) {
          msg.textContent = "Error: " + e.message;
        }
      });
    </script>`;

  const schemaLd = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Any",
    url: baseUrl,
    offers: { "@type": "Offer", price: "0.002", priceCurrency: "USD" },
  })}</script>`;

  return layoutHtml({
    title: "SolPulse x402 — Solana Priority-Fee Oracle, Jito Tip & Mint Rug Audit",
    description:
      "Zero-API-key Solana priority-fee percentiles (p25/p50/p75/p90), Jito bundle tip floor, tx balance-delta inspector, and SPL/Token-2022 mint rug audit via x402 Base USDC & MCP.",
    canonicalUrl: `${baseUrl}/`,
    extraHead: schemaLd,
    bodyHtml,
  });
}

export function renderGuidePage(guide, baseUrl = CANONICAL_URL) {
  const faqLd = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  })}</script>`;

  const bodyHtml = `
    <article class="card">
      <span class="pill">SolPulse Guide</span>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>
      <h2>Frequently Asked Questions</h2>
      ${guide.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}
      <p style="margin-top:16px;"><a href="/" class="btn">Open Live Solana Sandbox</a></p>
    </article>`;

  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: `${baseUrl}/guides/${guide.slug}`,
    extraHead: faqLd,
    bodyHtml,
  });
}

export function renderReportPage(sample, baseUrl = CANONICAL_URL) {
  const bodyHtml = `
    <section class="card">
      <span class="pill">Shareable Solana Telemetry Snapshot</span>
      <h1>SolPulse x402 Live Calibration Report</h1>
      <p>Deterministic snapshot ready for agent verification and CI checks. Query live endpoints at <code class="mono">${esc(baseUrl)}/api/sol/*</code>.</p>
      <pre>${esc(JSON.stringify(sample, null, 2))}</pre>
      <p style="margin-top:14px;"><a href="/" class="btn">Run Your Own Live Probe</a></p>
    </section>`;

  return layoutHtml({
    title: `SolPulse Telemetry Report | ${SERVICE_NAME}`,
    description: "Shareable Solana priority-fee, Jito tip floor, and mint audit report from SolPulse x402.",
    canonicalUrl: `${baseUrl}/report`,
    bodyHtml,
  });
}

export function renderBadgeSvg({ label = "SolPulse Solana", metric = "p50 25k uL" } = {}) {
  const lw = Math.max(84, label.length * 7 + 18);
  const rw = Math.max(84, metric.length * 7 + 18);
  const w = lw + rw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="22" role="img" aria-label="${esc(label)}: ${esc(metric)}">
  <rect width="${lw}" height="22" rx="4" fill="#090d1a"/>
  <rect x="${lw}" width="${rw}" height="22" rx="4" fill="#14f195"/>
  <rect x="${lw}" width="4" height="22" fill="#14f195"/>
  <g font-family="ui-monospace,Menlo,monospace" font-size="11" font-weight="700" text-anchor="middle">
    <text x="${lw / 2}" y="15" fill="#f8fafc">${esc(label)}</text>
    <text x="${lw + rw / 2}" y="15" fill="#041d15">${esc(metric)}</text>
  </g>
</svg>`;
}
