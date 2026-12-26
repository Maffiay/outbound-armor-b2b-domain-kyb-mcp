# OutboundArmor v1.2.2 — Bulk Email & Domain Verifier, Email Gateway & KYB MCP Server (Clay / Smartlead / n8n)

**Zero-WAF Bulk Email & B2B Domain Verifier, Email Security Gateway (`Mimecast` / `Proofpoint` / `Barracuda` / `Cisco IronPort` / `Cloudflare Area 1`) & 95+ DNS SaaS Stack Probe — `$1.50 / 1,000` emails or domains.**

> **[Try the Free Browser Email Gateway Checker (No Login, Live DoH)](https://maffiay.github.io/outbound-armor-b2b-domain-kyb-mcp/)** — Check up to 10 B2B domains instantly in your browser for Mimecast, Proofpoint, Barracuda, Null MX (RFC 7505), SPF/DMARC/BIMI, and parked nameservers before burning `$30–$75 / 1,000` on Clay or Apollo enrichment.

## What's New in v1.2.2 — Bulk Email & Domain Verifier Mode

- **`verify_bulk_emails` MCP Tool & Bulk Standby Endpoint**: Validate up to 25 emails/domains per MCP call (or batch via `POST /api/v1/probe-batch`) with RFC email syntax checks, typo suggestions, disposable/role-account interception, live MX/Null-MX, SPF/DMARC/BIMI, and Mimecast/Proofpoint SEG detection.
- **Deterministic Actionable Verdicts**: Every row returns `deliverability_score` (0–100), `safe_to_send` boolean, `outbound_action`, `should_skip_downstream_enrichment`, and `gateway_risk` — zero proxies, zero headless browsers, zero Cloudflare CAPTCHA blocks.
- **Optional L2 Ad-Pixel Switch (`probeHomepage64kb`)**: Keep `probeHomepage64kb: false` for fast `$0.0015`/target L1 protocol checks, or opt into 64KB homepage ad-pixel sniffing (`Meta`, `Google Ads`, `TikTok`, `LinkedIn`, `Shopify`).

## Hosted Batch API & Apify Store

- **Free Live Browser Tool (up to 10 domains)**: https://maffiay.github.io/outbound-armor-b2b-domain-kyb-mcp/
- **Apify Store (Batch API — `$1.50 / 1,000` emails or domains)**: https://apify.com/recallradar-hq/outbound-armor-domain-kyb-probe
- **Hosted Streamable HTTP MCP**: `https://mcp.apify.com/?actors=recallradar-hq/outbound-armor-domain-kyb-probe`
- **Standby Clay REST API**: `POST https://recallradar-hq--outbound-armor-domain-kyb-probe.apify.actor/api/v1/probe` (batch: `/api/v1/probe-batch`)
- **Agensi Free Agent Skill**: https://www.agensi.io/skills/outboundarmor-b2b-email-gateway-domain-kyb-checker
- **Glama MCP Directory**: https://glama.ai/mcp/connectors/io.github.Maffiay/outbound-armor-b2b-domain-kyb-mcp

## Exposed MCP Tools

1. `verify_bulk_emails` — Fast zero-anti-bot bulk email & domain verifier (1–25 targets): RFC syntax, typo suggestions, disposable/role detection, live MX/Null-MX, SPF/DMARC, Mimecast/Proofpoint SEGs, `deliverability_score` (0–100), and `safe_to_send` boolean.
2. `probe_domain_outbound_hygiene` — Full L1 (DoH MX/SEG/95+ SaaS/SPF/DMARC/BIMI/Parked + Rate-Limited IANA RDAP age + Port 443 TLS 1.3 OV/EV cert & SAN subdomains) + optional L2 64KB ad pixel check (`probeHomepage64kb`).
3. `screen_email_security_gateway` — Fast cold-email deliverability triage (Mimecast, Proofpoint, Barracuda, IronPort, Sophos, Trend Micro, Cloudflare Area 1, parked, disposable, Null MX, role emails).
4. `detect_b2b_saas_buying_power` — Qualify B2B lead budgets using 95+ DNS SaaS verification tokens, TLS OV/EV legal org names, SAN topology & optional L2 paid ad pixels.

## Claude Desktop / Cursor MCP Config

See [`mcp-client-configs/claude-and-cursor.json`](./mcp-client-configs/claude-and-cursor.json).

## Free n8n Cloud Workflows Included

1. **[Enterprise 27-Node B2B Cold-Email Firewall & Multi-Route Lead Waterfall](./n8n-templates/01-b2b-cold-email-firewall-waterfall.json)** — Dual Webhook + Google Sheets ingestion, pre-billing dedupe, `SplitInBatches` (50/call) against OutboundArmor v1.2.2 (`probeHomepage64kb: false`), 3-way Switch routing (`SAFE_TO_SEND` → Smartlead + HubSpot, `RISKY_HIGH_SEG` → LinkedIn enrichment sheet, `INVALID/DISPOSABLE` → Suppression Sheet), Slack ROI summary & `Error Trigger` alerting.
2. **[Smartlead & Instantly Cold-Email Pre-Filter Gateway](./n8n-templates/smartlead-instantly-cold-email-pre-filter-gateway.json)** — routes leads into Safe / Isolate High-SEG / Drop.
3. **[B2B High-Budget Buyer Qualification](./n8n-templates/b2b-lead-scoring-hubspot-stripe-ad-pixels.json)** — filters HubSpot / Stripe / Salesforce + paid ad pixels.
4. **[AI SDR Domain KYB Agent via MCP](./n8n-templates/ai-sdr-domain-kyb-agent-mcp.json)** — live MCP calls straight from n8n.
