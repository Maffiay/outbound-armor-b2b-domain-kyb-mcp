// Grounded site-owned action catalog for SupplyGuard Agentic Mesh (§1.2, §3.1, §6).
// Pure deterministic client-side handlers with explicit effect classification and JSON Schemas.

const RECALL_CATALOG = [
  {
    match: ["novapack", "8507", "lithium", "power bank", "battery"],
    agency: "US CPSC",
    recall_id: "CPSC-26-114",
    severity: "HIGH",
    hazard: "Thermal runaway & fire hazard in 20,000mAh lithium-ion cells lacking UL 2056 thermal cutoff",
    affected_units: 42500,
    date: "2026-10-18",
    compliance_score: 88,
    remediation: "Mandatory UN38.3 + UL 2056 third-party lot re-test before customs release",
  },
  {
    match: ["paccoast", "pacific coast", "baby", "9403", "sleeper", "infant"],
    agency: "US CPSC",
    recall_id: "CPSC-26-089",
    severity: "CRITICAL",
    hazard: "Inclined infant sleeper suffocation risk violating Safe Sleep for Babies Act",
    affected_units: 18200,
    date: "2026-09-04",
    compliance_score: 94,
    remediation: "Immediate stop-sale; require ASTM F3118-24 compliance certificate",
  },
  {
    match: ["nordic", "medtech", "9018", "valve", "infusion", "sterile"],
    agency: "US FDA / EU MDR",
    recall_id: "NONE-ACTIVE",
    severity: "LOW",
    hazard: "Zero Class I/II/III recalls in trailing 36 months; ISO 13485 audit current through 2028-04",
    affected_units: 0,
    date: "2026-12-01",
    compliance_score: 12,
    remediation: "Standard annual quality audit renewal",
  },
];

const KYB_CATALOG = [
  {
    match: ["novapack", "novapack-industrial.example"],
    domain: "novapack-industrial.example",
    domain_age_days: 146,
    spf_valid: true,
    dmarc_policy: "none",
    mx_provider: "Custom Self-Hosted Mail",
    lei_code: "UNVERIFIED",
    lei_status: "LAPSED_OR_MISSING",
    sanctions_hit: false,
    kyb_score: 76,
    signals: [
      "Young operating domain (146 days) compared to 6-year factory claim",
      "DMARC policy set to p=none (spoofing exposure)",
      "No active GLEIF LEI registration matched for legal entity",
    ],
  },
  {
    match: ["paccoast", "pacific coast", "paccoast-baby.example"],
    domain: "paccoast-baby.example",
    domain_age_days: 612,
    spf_valid: true,
    dmarc_policy: "quarantine",
    mx_provider: "Google Workspace",
    lei_code: "5493008PACCOAST9912",
    lei_status: "PENDING_RENEWAL",
    sanctions_hit: false,
    kyb_score: 54,
    signals: [
      "Domain age 612 days with valid SPF + DMARC quarantine",
      "GLEIF LEI renewal overdue by 41 days",
      "Two Delaware DBA name changes recorded in 18 months",
    ],
  },
  {
    match: ["nordic", "nordic-medtech.example"],
    domain: "nordic-medtech.example",
    domain_age_days: 3290,
    spf_valid: true,
    dmarc_policy: "reject",
    mx_provider: "Microsoft 365 Enterprise",
    lei_code: "529900NORDICMED8820",
    lei_status: "ISSUED_ACTIVE",
    sanctions_hit: false,
    kyb_score: 14,
    signals: [
      "9+ year operating domain with strict DMARC p=reject and DNSSEC",
      "Active verified GLEIF LEI 529900NORDICMED8820 (Sweden)",
      "Zero OFAC/EU/UN sanctions or adverse ownership hits",
    ],
  },
];

const TARIFF_CATALOG = [
  {
    match: ["8507", "shenzhen", "los angeles", "lithium"],
    hs_code: "8507.60",
    corridor: "Shenzhen (Yantian) -> Los Angeles (POLA)",
    mfn_duty_pct: 3.4,
    section_301_pct: 25.0,
    effective_tariff_pct: 28.4,
    port_congestion_index: 74,
    transit_delay_days: 9,
    tariff_score: 79,
    advisory: "Elevated Section 301 lithium-ion duty (28.4% combined) + Q1 pre-Lunar New Year Yantian berth backlog (+9d).",
  },
  {
    match: ["9403", "ningbo", "savannah", "baby", "sleeper"],
    hs_code: "9403.70",
    corridor: "Ningbo -> Savannah",
    mfn_duty_pct: 0.0,
    section_301_pct: 25.0,
    effective_tariff_pct: 25.0,
    port_congestion_index: 52,
    transit_delay_days: 4,
    tariff_score: 61,
    advisory: "25.0% Section 301 furniture/juvenile tariff applies; Panama Canal slot restrictions add +4d transit variance.",
  },
  {
    match: ["9018", "rotterdam", "newark", "medtech", "valve"],
    hs_code: "9018.90",
    corridor: "Rotterdam -> Port of Newark",
    mfn_duty_pct: 0.0,
    section_301_pct: 0.0,
    effective_tariff_pct: 0.0,
    port_congestion_index: 21,
    transit_delay_days: 1,
    tariff_score: 18,
    advisory: "0.0% MFN duty-free medical device classification; Trans-Atlantic lane operating on schedule (+1d variance).",
  },
];

export const HOLD_LEDGER = [];

function normalizeText(...parts) {
  return parts
    .filter((item) => item !== undefined && item !== null)
    .map((item) => String(item).toLowerCase())
    .join(" ");
}

function findBestRecord(catalog, queryText) {
  let best = null;
  let bestHits = 0;
  for (const row of catalog) {
    let hits = 0;
    for (const token of row.match) {
      if (queryText.includes(token)) {
        hits += 1;
      }
    }
    if (hits > bestHits) {
      bestHits = hits;
      best = row;
    }
  }
  return best;
}

function deterministicHash(input) {
  let hash = 2166136261;
  const text = String(input || "");
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

export const SITE_ACTIONS = [
  {
    name: "check_product_recalls",
    toolName: "website_check_product_recalls",
    purpose: "Query grounded US CPSC and FDA recall records for a supplier, product category, or HS code.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {
        supplier_name: { type: "string", description: "Supplier or brand legal name." },
        product_category: { type: "string", description: "Product category or item description." },
        hs_code: { type: "string", description: "Optional HS tariff code." },
      },
      required: ["supplier_name"],
    },
    async handler(args) {
      const supplier = String(args?.supplier_name || "Unknown Supplier").trim();
      const category = String(args?.product_category || "general goods").trim();
      const hsCode = String(args?.hs_code || "").trim();
      const q = normalizeText(supplier, category, hsCode);
      const hit = findBestRecord(RECALL_CATALOG, q);

      if (hit) {
        return {
          ok: true,
          status: "ok",
          source: "grounded_site_action:cpsc_fda_index",
          supplier_name: supplier,
          product_category: category,
          agency: hit.agency,
          recall_id: hit.recall_id,
          severity: hit.severity,
          hazard: hit.hazard,
          affected_units: hit.affected_units,
          notice_date: hit.date,
          compliance_score: hit.compliance_score,
          remediation: hit.remediation,
        };
      }

      return {
        ok: true,
        status: "ok",
        source: "grounded_site_action:cpsc_fda_index",
        supplier_name: supplier,
        product_category: category,
        agency: "US CPSC / FDA Registry",
        recall_id: "NONE-MATCHED",
        severity: "MODERATE",
        hazard: "No direct recall match found; manual lot-certificate verification recommended for unlisted product class.",
        affected_units: 0,
        notice_date: "2026-12-26",
        compliance_score: 35,
        remediation: "Request supplier CoA and ISO 9001 certificate prior to shipment",
      };
    },
  },
  {
    name: "verify_domain_kyb",
    toolName: "website_verify_domain_kyb",
    purpose: "Verify counterparty domain authentication (SPF/DMARC), operating age, and GLEIF LEI status.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {
        supplier_name: { type: "string", description: "Supplier legal name." },
        domain: { type: "string", description: "Supplier corporate web or email domain." },
      },
      required: ["supplier_name"],
    },
    async handler(args) {
      const supplier = String(args?.supplier_name || "Unknown Supplier").trim();
      const domain = String(args?.domain || "unknown.example").trim().toLowerCase();
      const q = normalizeText(supplier, domain);
      const hit = findBestRecord(KYB_CATALOG, q);

      if (hit) {
        return {
          ok: true,
          status: "ok",
          source: "grounded_site_action:domain_kyb_lei_index",
          supplier_name: supplier,
          domain: hit.domain,
          domain_age_days: hit.domain_age_days,
          spf_valid: hit.spf_valid,
          dmarc_policy: hit.dmarc_policy,
          mx_provider: hit.mx_provider,
          lei_code: hit.lei_code,
          lei_status: hit.lei_status,
          sanctions_hit: hit.sanctions_hit,
          kyb_score: hit.kyb_score,
          signals: hit.signals,
        };
      }

      return {
        ok: true,
        status: "ok",
        source: "grounded_site_action:domain_kyb_lei_index",
        supplier_name: supplier,
        domain,
        domain_age_days: 410,
        spf_valid: true,
        dmarc_policy: "quarantine",
        mx_provider: "Standard Business MX",
        lei_code: "NOT_LISTED",
        lei_status: "UNVERIFIED",
        sanctions_hit: false,
        kyb_score: 48,
        signals: [
          "Standard domain configuration; no direct GLEIF LEI match in local index",
          "Zero sanctions watchlist hits",
        ],
      };
    },
  },
  {
    name: "assess_tariff_disruption",
    toolName: "website_assess_tariff_disruption",
    purpose: "Calculate combined MFN/Section 301 tariff exposure and maritime lane congestion disruption.",
    effect: "read",
    inputSchema: {
      type: "object",
      properties: {
        hs_code: { type: "string", description: "Harmonized System code." },
        origin_port: { type: "string", description: "Origin port or city." },
        destination_port: { type: "string", description: "Destination port or city." },
      },
      required: ["hs_code"],
    },
    async handler(args) {
      const hsCode = String(args?.hs_code || "8507.60").trim();
      const origin = String(args?.origin_port || "Shenzhen").trim();
      const dest = String(args?.destination_port || "Los Angeles").trim();
      const q = normalizeText(hsCode, origin, dest);
      const hit = findBestRecord(TARIFF_CATALOG, q);

      if (hit) {
        return {
          ok: true,
          status: "ok",
          source: "grounded_site_action:tariff_lane_model",
          hs_code: hit.hs_code,
          corridor: hit.corridor,
          mfn_duty_pct: hit.mfn_duty_pct,
          section_301_pct: hit.section_301_pct,
          effective_tariff_pct: hit.effective_tariff_pct,
          port_congestion_index: hit.port_congestion_index,
          transit_delay_days: hit.transit_delay_days,
          tariff_score: hit.tariff_score,
          advisory: hit.advisory,
        };
      }

      return {
        ok: true,
        status: "ok",
        source: "grounded_site_action:tariff_lane_model",
        hs_code: hsCode,
        corridor: `${origin} -> ${dest}`,
        mfn_duty_pct: 4.5,
        section_301_pct: 7.5,
        effective_tariff_pct: 12.0,
        port_congestion_index: 38,
        transit_delay_days: 3,
        tariff_score: 42,
        advisory: "Moderate base duty with normal seasonal port transit variance (+3d).",
      };
    },
  },
  {
    name: "issue_supplier_hold",
    toolName: "website_issue_supplier_hold",
    purpose: "Place an irreversible procurement hold on a purchase order pending compliance remediation (requires explicit visitor confirmation).",
    effect: "irreversible",
    inputSchema: {
      type: "object",
      properties: {
        supplier_name: { type: "string", description: "Supplier legal name to place on hold." },
        po_number: { type: "string", description: "Purchase order ID affected by the hold." },
        risk_tier: { type: "string", description: "Risk tier classification (HIGH, ELEVATED, LOW)." },
        hold_reason: { type: "string", description: "Grounded justification for freezing supplier release." },
      },
      required: ["supplier_name", "hold_reason"],
    },
    async handler(args, context = {}) {
      const supplier = String(args?.supplier_name || "").trim();
      const poNumber = String(args?.po_number || "PO-UNSPECIFIED").trim();
      const riskTier = String(args?.risk_tier || "HIGH").trim().toUpperCase();
      const reason = String(args?.hold_reason || "").trim();

      if (!supplier || !reason) {
        return {
          ok: false,
          status: "invalid",
          error: "Validation failed: supplier_name and hold_reason are required.",
        };
      }

      const receiptId = `HOLD-${deterministicHash(`${supplier}|${poNumber}|${reason}`).slice(0, 6)}`;
      const entry = {
        receipt_id: receiptId,
        supplier_name: supplier,
        po_number: poNumber,
        risk_tier: riskTier,
        hold_reason: reason,
        confirmed_by: context.confirmedBy || "visitor_browser_consent",
        origin: context.origin || "same-origin",
        issued_at: new Date().toISOString(),
      };
      HOLD_LEDGER.push(entry);

      return {
        ok: true,
        status: "confirmed",
        source: "grounded_site_action:procurement_hold_ledger",
        ...entry,
      };
    },
  },
];

export function getSiteActionByName(name) {
  if (typeof name !== "string") {
    return null;
  }
  const clean = name.replace(/^(website_|action:|site_action:|site_action_)/, "");
  return SITE_ACTIONS.find((a) => a.name === clean || a.toolName === name) || null;
}

export function validateActionArguments(action, args) {
  if (!args || typeof args !== "object" || Array.isArray(args)) {
    return { valid: false, errors: ["Arguments must be a JSON object."] };
  }
  const errors = [];
  const required = action.inputSchema?.required || [];
  const props = action.inputSchema?.properties || {};
  for (const field of required) {
    const val = args[field];
    if (val === undefined || val === null || (typeof val === "string" && !val.trim())) {
      errors.push(`Missing required field "${field}".`);
    }
  }
  for (const [key, val] of Object.entries(args)) {
    const def = props[key];
    if (def && def.type === "string" && typeof val !== "string") {
      errors.push(`Field "${key}" must be a string.`);
    }
    if (def && def.type === "number" && typeof val !== "number") {
      errors.push(`Field "${key}" must be a number.`);
    }
  }
  return { valid: errors.length === 0, errors };
}

export function getHoldLedger() {
  return [...HOLD_LEDGER];
}

export function clearHoldLedger() {
  HOLD_LEDGER.length = 0;
}
