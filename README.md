# OutboundArmor MCP Server & Clay / Smartlead / n8n Pre-Filter Toolkit

**Zero-WAF B2B Domain KYB, Email Security Gateway (`Mimecast` / `Proofpoint` / `Barracuda` / `Cisco IronPort`) & 100+ DNS SaaS Stack Probe — `$1.50 / 1,000 domains`.**

> Place OutboundArmor at **Step 1** of your Clay, Smartlead, Instantly, n8n, or AI SDR waterfall. Spend `$1.50 / 1,000` to drop dead/parked/disposable leads and isolate Mimecast/Proofpoint gateways **before** burning `$30–$75 / 1,000` on downstream email finders.

## Hosted Endpoint & Apify Store

- **Apify Store**: https://apify.com/recallradar-hq/outbound-armor-domain-kyb-probe
- **Hosted Streamable HTTP MCP**: `https://mcp.apify.com/?actors=recallradar-hq/outbound-armor-domain-kyb-probe`
- **Standby Clay REST API**: `POST https://recallradar-hq--outbound-armor-domain-kyb-probe.apify.actor/api/v1/probe`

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
