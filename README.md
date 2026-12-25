# OutboundArmor MCP Server & Free Email Gateway Checker (Clay / Smartlead / n8n)

**Zero-WAF B2B Domain KYB, Email Security Gateway (`Mimecast` / `Proofpoint` / `Barracuda` / `Cisco IronPort` / `Cloudflare Area 1`) & 100+ DNS SaaS Stack Probe — `$1.50 / 1,000 domains`.**

> **[Try the Free Browser Email Gateway Checker (No Login, Live DoH)](https://maffiay.github.io/outbound-armor-b2b-domain-kyb-mcp/)** — Check up to 10 B2B domains instantly in your browser for Mimecast, Proofpoint, Barracuda, Null MX (RFC 7505), SPF/DMARC/BIMI, and parked nameservers before burning `$30–$75 / 1,000` on Clay or Apollo enrichment.

## Hosted Batch API & Apify Store

- **Free Live Browser Tool (up to 10 domains)**: https://maffiay.github.io/outbound-armor-b2b-domain-kyb-mcp/
- **Apify Store (Batch API — `$1.50 / 1,000 domains`)**: https://apify.com/recallradar-hq/outbound-armor-domain-kyb-probe
- **Hosted Streamable HTTP MCP**: `https://mcp.apify.com/?actors=recallradar-hq/outbound-armor-domain-kyb-probe`
- **Standby Clay REST API**: `POST https://recallradar-hq--outbound-armor-domain-kyb-probe.apify.actor/api/v1/probe`
- **Agensi Free Agent Skill**: https://www.agensi.io/skills/outboundarmor-b2b-email-gateway-domain-kyb-checker
- **Glama MCP Directory**: https://glama.ai/mcp/connectors/io.github.Maffiay/outbound-armor-b2b-domain-kyb-mcp

## Exposed MCP Tools

1. `probe_domain_outbound_hygiene` — Full L1 (DoH MX/SEG/100+ SaaS/SPF/DMARC/BIMI/Parked + Rate-Limited IANA RDAP age + Port 443 TLS 1.3 OV/EV cert & SAN subdomains) + optional L2 64KB ad pixel check.
2. `screen_email_security_gateway` — Fast cold-email deliverability triage (Mimecast, Proofpoint, Barracuda, IronPort, Sophos, Trend Micro, Cloudflare Area 1, parked, disposable, Null MX, role emails).
3. `detect_b2b_saas_buying_power` — Qualify B2B lead budgets using 100+ DNS SaaS verification tokens, TLS OV/EV legal org names, SAN topology & optional L2 paid ad pixels.

## Claude Desktop / Cursor MCP Config

See [`mcp-client-configs/claude-and-cursor.json`](./mcp-client-configs/claude-and-cursor.json).

## Free n8n Cloud Workflows Included

1. **Smartlead & Instantly Cold-Email Pre-Filter Gateway** — routes leads into Safe / Isolate High-SEG / Drop.
2. **B2B High-Budget Buyer Qualification** — filters HubSpot / Stripe / Salesforce + paid ad pixels.
3. **AI SDR Domain KYB Agent via MCP** — live MCP calls straight from n8n.
