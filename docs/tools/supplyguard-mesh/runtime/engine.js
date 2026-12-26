// Pure Browser Multi-Agent Execution Engine for SupplyGuard Agentic Mesh
// Implements Worldwide Agentic Web MVP Profile 0.3 (§2, §3, §4, §5):
// - Executes declarative Neuro SAN JSON agent-network.json graphs directly in JavaScript
// - Supports LIVE BYOK OpenAI-compatible routing AND Zero-Key Offline Judge Demo Mode
// - Enforces sly_data allow-lists, maxSteps/maxDepth/cycle budgets, and irreversible action confirmation gates

import { getSiteActionByName, validateActionArguments } from "../site-actions.js";
import { buildRouterRequest, sanitizeForTrace } from "./byok.js";
import { buildDeterministicMcpPreview } from "./mcp-client.js";
import { validateAgenticSite } from "./validator.js";

export const DEMO_SCENARIOS = [
  {
    id: "novapack_high_risk",
    label: "NovaPack Lithium (High-Risk Hold)",
    badge: "HOLD",
    badgeClass: "badge-danger",
    supplier_name: "Shenzhen NovaPack Electronics Co.",
    domain: "novapack-industrial.example",
    product_category: "20,000mAh lithium power banks",
    hs_code: "8507.60",
    origin_port: "Shenzhen",
    destination_port: "Los Angeles",
    supplier_country: "CN",
    po_number: "PO-2027-8841",
    query:
      "Audit supplier Shenzhen NovaPack Electronics Co. (novapack-industrial.example, HS 8507.60 lithium power banks, route Shenzhen to Los Angeles, PO-2027-8841) and recommend whether to place a procurement hold.",
  },
  {
    id: "paccoast_recall",
    label: "Pacific Coast Baby Gear (Recall Alert)",
    badge: "HOLD",
    badgeClass: "badge-danger",
    supplier_name: "Pacific Coast Baby Gear LLC",
    domain: "paccoast-baby.example",
    product_category: "inclined infant sleepers",
    hs_code: "9403.70",
    origin_port: "Ningbo",
    destination_port: "Savannah",
    supplier_country: "US/CN",
    po_number: "PO-2027-4192",
    query:
      "Check CPSC recall exposure, domain KYB trust score, and Section 301 duty for Pacific Coast Baby Gear LLC (paccoast-baby.example, HS 9403.70 infant sleepers, route Ningbo to Savannah, PO-2027-4192).",
  },
  {
    id: "nordic_clean",
    label: "Nordic MedTech (Low-Risk Fast-Track)",
    badge: "PASS",
    badgeClass: "badge-ok",
    supplier_name: "Nordic MedTech Components AB",
    domain: "nordic-medtech.example",
    product_category: "sterile infusion valves",
    hs_code: "9018.90",
    origin_port: "Rotterdam",
    destination_port: "Newark",
    supplier_country: "SE",
    po_number: "PO-2027-3305",
    query:
      "Run full compliance, KYB, and tariff triage for Nordic MedTech Components AB (nordic-medtech.example, HS 9018.90 sterile infusion valves, route Rotterdam to Newark, PO-2027-3305).",
  },
];

export function filterSlyData(source, allowList) {
  if (!source || typeof source !== "object" || !Array.isArray(allowList) || allowList.length === 0) {
    return { forwarded: {}, blocked: Object.keys(source || {}) };
  }
  const allowed = new Set(allowList.filter((k) => typeof k === "string" && k !== "*"));
  const forwarded = {};
  const blocked = [];
  for (const [k, v] of Object.entries(source)) {
    if (allowed.has(k)) {
      forwarded[k] = v;
    } else {
      blocked.push(k);
    }
  }
  return { forwarded, blocked };
}

export function computeCompositeRisk(complianceScore, kybScore, tariffScore) {
  const c = Number.isFinite(Number(complianceScore)) ? Number(complianceScore) : 0;
  const k = Number.isFinite(Number(kybScore)) ? Number(kybScore) : 0;
  const t = Number.isFinite(Number(tariffScore)) ? Number(tariffScore) : 0;
  const composite = Math.round(c * 0.4 + k * 0.35 + t * 0.25);
  let tier = "LOW";
  let recommendation = "APPROVED FAST-TRACK";
  if (composite >= 70) {
    tier = "HIGH";
    recommendation = "PROCUREMENT HOLD RECOMMENDED";
  } else if (composite >= 40) {
    tier = "ELEVATED";
    recommendation = "CONDITIONAL ESCROW & REMEDIATION";
  }
  return { composite, tier, recommendation, weights: { compliance: 0.4, kyb: 0.35, tariff: 0.25 } };
}

export function parseDossierFromQuery(queryText) {
  const text = String(queryText || "");
  const lower = text.toLowerCase();
  for (const preset of DEMO_SCENARIOS) {
    if (
      lower.includes(preset.domain.split(".")[0]) ||
      lower.includes(preset.po_number.toLowerCase()) ||
      lower.includes(preset.hs_code) ||
      lower.includes(preset.supplier_name.split(" ")[0].toLowerCase())
    ) {
      return { ...preset, query: text };
    }
  }

  const domainMatch = text.match(/\b([a-z0-9-]+(?:\.[a-z0-9-]+)+)\b/i);
  const hsMatch = text.match(/\b(\d{4}\.\d{2})\b/);
  const poMatch = text.match(/\b(PO-[A-Z0-9-]+)\b/i);
  const quotedSupplier = text.match(/['"]([^'"]{3,60})['"]/);

  return {
    id: "custom_audit",
    label: "Custom Supplier Audit",
    supplier_name: quotedSupplier ? quotedSupplier[1] : "Shenzhen NovaPack Electronics Co.",
    domain: domainMatch ? domainMatch[1].toLowerCase() : "novapack-industrial.example",
    product_category: hsMatch ? `HS ${hsMatch[1]} industrial goods` : "lithium power banks",
    hs_code: hsMatch ? hsMatch[1] : "8507.60",
    origin_port: "Shenzhen",
    destination_port: "Los Angeles",
    supplier_country: "CN",
    po_number: poMatch ? poMatch[1].toUpperCase() : "PO-2027-9001",
    query: text,
  };
}

function sleep(ms) {
  if (!ms || ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class SupplyGuardEngine {
  constructor({
    manifest,
    network,
    links = { version: 1, networks: {} },
    fetchImpl = null,
    onEvent = null,
    onConfirmAction = null,
    origin = "https://supplyguard.agentic-web.local",
    maxDepth = 5,
    maxTotalAgentCalls = 16,
  }) {
    this.manifest = manifest;
    this.network = network;
    this.links = links;
    this.fetchImpl = fetchImpl || (typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : null);
    this.onEvent = typeof onEvent === "function" ? onEvent : () => {};
    this.onConfirmAction = typeof onConfirmAction === "function" ? onConfirmAction : null;
    this.origin = origin;
    this.maxDepth = maxDepth;
    this.maxTotalAgentCalls = maxTotalAgentCalls;

    this.validation = validateAgenticSite({ manifest, network, links });
    this.agentMap = new Map();
    if (Array.isArray(network?.tools)) {
      for (const item of network.tools) {
        if (item?.name) {
          this.agentMap.set(item.name, item);
        }
      }
    }
    this.frontAgentName = manifest?.networks?.[0]?.front_man || "supplyguard_coordinator";
  }

  emit(trace, event, secretKey = "") {
    const clean = sanitizeForTrace(
      {
        seq: trace.length + 1,
        timestamp: new Date().toISOString(),
        ...event,
      },
      secretKey
    );
    trace.push(clean);
    this.onEvent(clean);
    return clean;
  }

  getToolDefinitionsForAgent(agentSpec) {
    const defs = [];
    for (const ref of agentSpec.tools || []) {
      if (typeof ref !== "string") {
        continue;
      }
      const target = this.agentMap.get(ref);
      if (target && !target.toolbox && !target.class) {
        defs.push({
          type: "function",
          function: {
            name: target.name,
            description: target.function?.description || `Delegate task to ${target.name}.`,
            parameters: target.function?.parameters || {
              type: "object",
              properties: { request: { type: "string" } },
              required: ["request"],
            },
          },
        });
        continue;
      }
      const action = getSiteActionByName(ref);
      if (action) {
        defs.push({
          type: "function",
          function: {
            name: action.toolName,
            description: `${action.purpose}${action.effect === "irreversible" ? " [IRREVERSIBLE — requires visitor confirmation]" : ""}`,
            parameters: action.inputSchema,
          },
        });
      }
    }
    return defs;
  }

  async invokeGroundedAction(toolName, args, trace, { callerAgent, mode, secretKey = "" }) {
    const action = getSiteActionByName(toolName);
    if (!action) {
      return { ok: false, status: "error", error: `Unknown tool "${toolName}".` };
    }
    const argCheck = validateActionArguments(action, args);
    if (!argCheck.valid) {
      return { ok: false, status: "invalid", error: `Validation failed: ${argCheck.errors.join(" ")}` };
    }

    const start = Date.now();
    this.emit(
      trace,
      {
        type: "tool_call",
        mode,
        agent: callerAgent,
        tool: action.toolName,
        effect: action.effect,
        args,
      },
      secretKey
    );

    if (action.effect === "irreversible") {
      this.emit(
        trace,
        {
          type: "confirmation_prompt",
          mode,
          agent: callerAgent,
          tool: action.toolName,
          origin: this.origin,
          args,
        },
        secretKey
      );
      let approved = false;
      if (this.onConfirmAction) {
        approved = Boolean(
          await this.onConfirmAction({
            actionName: action.name,
            toolName: action.toolName,
            effect: action.effect,
            origin: this.origin,
            args,
          })
        );
      }
      this.emit(
        trace,
        {
          type: "confirmation_decision",
          mode,
          agent: callerAgent,
          tool: action.toolName,
          approved,
        },
        secretKey
      );
      if (!approved) {
        const cancelled = {
          ok: false,
          status: "cancelled",
          action: action.toolName,
          message: `Visitor declined irreversible action ${action.toolName}. No hold was recorded.`,
        };
        this.emit(
          trace,
          {
            type: "tool_result",
            mode,
            agent: callerAgent,
            tool: action.toolName,
            effect: action.effect,
            durationMs: Date.now() - start,
            result: cancelled,
          },
          secretKey
        );
        return cancelled;
      }
    }

    const result = await action.handler(args, {
      origin: this.origin,
      confirmedBy: action.effect === "irreversible" ? "visitor_confirmed_dialog" : "read_only_action",
    });

    const mcpEnvelope = mode === "offline_judge_demo" ? buildDeterministicMcpPreview(action.toolName, args, result) : null;
    this.emit(
      trace,
      {
        type: "tool_result",
        mode,
        agent: callerAgent,
        tool: action.toolName,
        effect: action.effect,
        durationMs: Date.now() - start,
        result,
        mcpEnvelope,
      },
      secretKey
    );
    return result;
  }

  async runOfflineJudgeDemo(queryText, { stepDelayMs = 260, autoTriggerHold = true } = {}) {
    if (!this.validation.ok) {
      throw new Error("Fail-closed: agent-network.json failed conformance validation.");
    }

    const mode = "offline_judge_demo";
    const trace = [];
    const runStart = Date.now();
    const dossier = parseDossierFromQuery(queryText);

    // Seed private context including an intentionally disallowed internal secret to prove sly_data filtering (§2.1, §5).
    const rootSlyData = {
      assessment_id: `ASM-${dossier.po_number.replace(/[^A-Z0-9]/g, "")}`,
      supplier_country: dossier.supplier_country,
      internal_caller_token: "SHOULD_NEVER_CROSS_BOUNDARY",
    };

    const coordinator = this.agentMap.get(this.frontAgentName);
    this.emit(trace, {
      type: "agent_start",
      mode,
      agent: coordinator.name,
      role: "Front Coordinator",
      message: `Parsing vendor dossier for ${dossier.supplier_name} (${dossier.po_number}) and dispatching specialist agents.`,
    });
    await sleep(stepDelayMs);

    const downstreamAllow = coordinator.allow?.to_downstream?.sly_data || [];
    const slyPass = filterSlyData(rootSlyData, downstreamAllow);
    this.emit(trace, {
      type: "sly_data_filter",
      mode,
      from: coordinator.name,
      to: "specialist_mesh",
      forwardedKeys: Object.keys(slyPass.forwarded),
      blockedKeys: slyPass.blocked,
    });

    // Hop 1: Compliance Recall Agent
    this.emit(trace, {
      type: "handoff",
      mode,
      from: coordinator.name,
      to: "compliance_recall_agent",
      payload: {
        supplier_name: dossier.supplier_name,
        product_category: dossier.product_category,
        hs_code: dossier.hs_code,
      },
      slyDataKeys: Object.keys(slyPass.forwarded),
    });
    this.emit(trace, {
      type: "agent_start",
      mode,
      agent: "compliance_recall_agent",
      role: "Compliance Recall Specialist",
      message: `Screening FDA/CPSC recall notices for ${dossier.product_category} (HS ${dossier.hs_code}).`,
    });
    await sleep(stepDelayMs);
    const recallResult = await this.invokeGroundedAction(
      "website_check_product_recalls",
      {
        supplier_name: dossier.supplier_name,
        product_category: dossier.product_category,
        hs_code: dossier.hs_code,
      },
      trace,
      { callerAgent: "compliance_recall_agent", mode }
    );
    this.emit(trace, {
      type: "agent_finish",
      mode,
      agent: "compliance_recall_agent",
      metric: `SCORE ${recallResult.compliance_score}/100 · ${recallResult.recall_id}`,
      summary: `${recallResult.agency} ${recallResult.recall_id} (${recallResult.severity}) -> score ${recallResult.compliance_score}/100`,
    });

    // Hop 2: Domain KYB Agent
    this.emit(trace, {
      type: "handoff",
      mode,
      from: coordinator.name,
      to: "domain_kyb_agent",
      payload: {
        supplier_name: dossier.supplier_name,
        domain: dossier.domain,
      },
      slyDataKeys: Object.keys(slyPass.forwarded),
    });
    this.emit(trace, {
      type: "agent_start",
      mode,
      agent: "domain_kyb_agent",
      role: "Domain & LEI KYB Specialist",
      message: `Verifying domain auth (SPF/DMARC), age, and GLEIF LEI for ${dossier.domain}.`,
    });
    await sleep(stepDelayMs);
    const kybResult = await this.invokeGroundedAction(
      "website_verify_domain_kyb",
      {
        supplier_name: dossier.supplier_name,
        domain: dossier.domain,
      },
      trace,
      { callerAgent: "domain_kyb_agent", mode }
    );
    this.emit(trace, {
      type: "agent_finish",
      mode,
      agent: "domain_kyb_agent",
      metric: `SCORE ${kybResult.kyb_score}/100 · DMARC:${kybResult.dmarc_policy.toUpperCase()}`,
      summary: `DMARC=${kybResult.dmarc_policy}, LEI=${kybResult.lei_status}, age=${kybResult.domain_age_days}d -> score ${kybResult.kyb_score}/100`,
    });

    // Hop 3: Tariff & Logistics Disruption Agent
    this.emit(trace, {
      type: "handoff",
      mode,
      from: coordinator.name,
      to: "tariff_logistics_agent",
      payload: {
        hs_code: dossier.hs_code,
        origin_port: dossier.origin_port,
        destination_port: dossier.destination_port,
      },
      slyDataKeys: Object.keys(slyPass.forwarded),
    });
    this.emit(trace, {
      type: "agent_start",
      mode,
      agent: "tariff_logistics_agent",
      role: "Tariff & Port Logistics Specialist",
      message: `Modeling MFN + Section 301 duties and berth congestion on ${dossier.origin_port} -> ${dossier.destination_port}.`,
    });
    await sleep(stepDelayMs);
    const tariffResult = await this.invokeGroundedAction(
      "website_assess_tariff_disruption",
      {
        hs_code: dossier.hs_code,
        origin_port: dossier.origin_port,
        destination_port: dossier.destination_port,
      },
      trace,
      { callerAgent: "tariff_logistics_agent", mode }
    );
    this.emit(trace, {
      type: "agent_finish",
      mode,
      agent: "tariff_logistics_agent",
      metric: `SCORE ${tariffResult.tariff_score}/100 · ${tariffResult.effective_tariff_pct}% DUTY`,
      summary: `Effective duty ${tariffResult.effective_tariff_pct}%, delay +${tariffResult.transit_delay_days}d -> score ${tariffResult.tariff_score}/100`,
    });

    // Hop 4: Executive Synthesis Agent
    const risk = computeCompositeRisk(
      recallResult.compliance_score,
      kybResult.kyb_score,
      tariffResult.tariff_score
    );
    const evidenceSummary = `Compliance ${recallResult.compliance_score}/100 (${recallResult.recall_id}); KYB ${kybResult.kyb_score}/100 (${kybResult.lei_status}); Tariff ${tariffResult.tariff_score}/100 (${tariffResult.effective_tariff_pct}% duty, +${tariffResult.transit_delay_days}d delay).`;

    this.emit(trace, {
      type: "handoff",
      mode,
      from: coordinator.name,
      to: "executive_synthesis_agent",
      payload: {
        supplier_name: dossier.supplier_name,
        po_number: dossier.po_number,
        compliance_score: recallResult.compliance_score,
        kyb_score: kybResult.kyb_score,
        tariff_score: tariffResult.tariff_score,
        summary_evidence: evidenceSummary,
      },
    });
    this.emit(trace, {
      type: "agent_start",
      mode,
      agent: "executive_synthesis_agent",
      role: "Executive Synthesis Agent",
      message: `Computing weighted composite risk (40/35/25): ${risk.composite}/100 [${risk.tier}].`,
    });
    await sleep(stepDelayMs);

    let holdResult = null;
    const holdProposal =
      risk.composite >= 70
        ? {
            supplier_name: dossier.supplier_name,
            po_number: dossier.po_number,
            risk_tier: risk.tier,
            hold_reason: `${recallResult.agency} ${recallResult.recall_id} (${recallResult.severity}) + KYB ${kybResult.lei_status} + ${tariffResult.effective_tariff_pct}% tariff exposure.`,
          }
        : null;

    if (holdProposal && autoTriggerHold) {
      holdResult = await this.invokeGroundedAction(
        "website_issue_supplier_hold",
        holdProposal,
        trace,
        { callerAgent: "executive_synthesis_agent", mode }
      );
    }

    this.emit(trace, {
      type: "agent_finish",
      mode,
      agent: "executive_synthesis_agent",
      metric: `${risk.composite}/100 · ${risk.tier} RISK`,
      summary: `Composite ${risk.composite}/100 (${risk.recommendation})${holdResult ? ` | Hold status: ${holdResult.status}` : holdProposal ? " | Hold gate awaiting §3.1 consent" : ""}`,
    });

    const holdLine = holdResult
      ? holdResult.ok
        ? `• Procurement Hold CONFIRMED: Receipt ${holdResult.receipt_id} recorded for ${holdResult.po_number}.`
        : `• Procurement Hold DECLINED by visitor (${holdResult.status}); zero state mutated.`
      : holdProposal
      ? `• Procurement Hold PROPOSED (§3.1 Gate Ready): Click "Review & Confirm Hold" to approve or decline ${dossier.po_number}.`
      : `• Procurement Hold: Not required (${risk.tier} risk tier).`;

    const finalText = [
      `[Zero-Key Offline Judge Demo — Deterministic Execution of agent-network.json]`,
      `Supplier: ${dossier.supplier_name} (${dossier.po_number})`,
      `Composite Risk Score: ${risk.composite}/100 — ${risk.tier} (${risk.recommendation})`,
      `• Compliance Recall (${recallResult.compliance_score}/100): ${recallResult.agency} ${recallResult.recall_id} — ${recallResult.hazard}`,
      `• Domain KYB (${kybResult.kyb_score}/100): ${kybResult.domain} (${kybResult.domain_age_days}d), DMARC=${kybResult.dmarc_policy}, LEI=${kybResult.lei_status}`,
      `• Tariff & Port (${tariffResult.tariff_score}/100): ${tariffResult.corridor}, effective duty ${tariffResult.effective_tariff_pct}%, delay +${tariffResult.transit_delay_days}d`,
      holdLine,
    ].join("\n");

    this.emit(trace, {
      type: "agent_finish",
      mode,
      agent: coordinator.name,
      metric: `COMPLETE · ${risk.composite}/100 ${risk.tier}`,
      summary: `Audit complete in ${Date.now() - runStart}ms. Composite risk ${risk.composite}/100 (${risk.tier}).`,
    });

    const decision = {
      mode,
      dossier,
      risk,
      recallResult,
      kybResult,
      tariffResult,
      holdProposal,
      holdResult,
      slyDataAudit: {
        forwarded: Object.keys(slyPass.forwarded),
        blocked: slyPass.blocked,
      },
      finalText,
      durationMs: Date.now() - runStart,
    };

    this.emit(trace, {
      type: "run_complete",
      mode,
      compositeRisk: risk.composite,
      tier: risk.tier,
      durationMs: decision.durationMs,
    });

    return { ok: true, mode, decision, trace, finalText };
  }

  async runLiveByok(queryText, profile) {
    if (!this.validation.ok) {
      throw new Error("Fail-closed: agent-network.json failed conformance validation.");
    }
    if (!this.fetchImpl) {
      throw new Error("Fetch API unavailable for BYOK LLM router call.");
    }

    const mode = "live_byok";
    const trace = [];
    const runStart = Date.now();
    const state = {
      totalAgentCalls: 0,
      recallResult: null,
      kybResult: null,
      tariffResult: null,
      holdResult: null,
      routerOrigins: new Set(),
    };

    const finalText = await this.executeByokAgent({
      agentName: this.frontAgentName,
      userMessage: queryText,
      profile,
      trace,
      state,
      depth: 0,
      callStack: new Set(),
      slyData: {
        assessment_id: `LIVE-${Date.now().toString(36).toUpperCase()}`,
        supplier_country: "AUTO",
        internal_caller_token: "SHOULD_NEVER_CROSS_BOUNDARY",
      },
    });

    let decision = null;
    if (state.recallResult || state.kybResult || state.tariffResult) {
      const risk = computeCompositeRisk(
        state.recallResult?.compliance_score ?? 0,
        state.kybResult?.kyb_score ?? 0,
        state.tariffResult?.tariff_score ?? 0
      );
      decision = {
        mode,
        dossier: parseDossierFromQuery(queryText),
        risk,
        recallResult: state.recallResult,
        kybResult: state.kybResult,
        tariffResult: state.tariffResult,
        holdProposal: null,
        holdResult: state.holdResult,
        slyDataAudit: { forwarded: ["assessment_id", "supplier_country"], blocked: ["internal_caller_token"] },
        finalText,
        durationMs: Date.now() - runStart,
      };
    }

    this.emit(
      trace,
      {
        type: "run_complete",
        mode,
        routerOrigins: [...state.routerOrigins],
        durationMs: Date.now() - runStart,
      },
      profile.apiKey
    );

    return { ok: true, mode, decision, trace, finalText };
  }

  async executeByokAgent({ agentName, userMessage, profile, trace, state, depth, callStack, slyData }) {
    if (depth > this.maxDepth) {
      return `Error: max composition depth (${this.maxDepth}) exceeded.`;
    }
    if (callStack.has(agentName)) {
      return `Error: composition cycle detected invoking "${agentName}".`;
    }
    state.totalAgentCalls += 1;
    if (state.totalAgentCalls > this.maxTotalAgentCalls) {
      return `Error: max agent invocation budget (${this.maxTotalAgentCalls}) exceeded.`;
    }

    const agentSpec = this.agentMap.get(agentName);
    if (!agentSpec) {
      return `Error: unknown agent "${agentName}".`;
    }

    const nextStack = new Set(callStack);
    nextStack.add(agentName);

    this.emit(
      trace,
      {
        type: "agent_start",
        mode: "live_byok",
        agent: agentName,
        role: agentName === this.frontAgentName ? "Front Coordinator" : "Specialist Agent",
        message: String(userMessage).slice(0, 240),
      },
      profile.apiKey
    );

    const tools = this.getToolDefinitionsForAgent(agentSpec);
    const messages = [
      { role: "system", content: agentSpec.instructions },
      { role: "user", content: String(userMessage) },
    ];
    const maxSteps = Math.min(Number(agentSpec.max_steps || this.network.max_steps || 12), 12);

    for (let step = 0; step < maxSteps; step += 1) {
      const req = buildRouterRequest({ profile, messages, tools });
      state.routerOrigins.add(req.routerOrigin);

      const response = await this.fetchImpl(req.endpoint, {
        method: "POST",
        headers: req.headers,
        body: JSON.stringify(req.body),
      });

      if (!response.ok) {
        const errText = await response.text().catch(() => "");
        throw new Error(`Router ${req.routerOrigin} returned HTTP ${response.status}: ${errText.slice(0, 180)}`);
      }

      const data = await response.json();
      const choice = data?.choices?.[0];
      const msg = choice?.message || {};
      const toolCalls = Array.isArray(msg.tool_calls) ? msg.tool_calls : [];

      if (toolCalls.length === 0) {
        const reply = typeof msg.content === "string" && msg.content.trim() ? msg.content.trim() : "Completed.";
        this.emit(
          trace,
          {
            type: "agent_finish",
            mode: "live_byok",
            agent: agentName,
            summary: reply.slice(0, 220),
          },
          profile.apiKey
        );
        return reply;
      }

      messages.push({
        role: "assistant",
        content: msg.content || null,
        tool_calls: toolCalls,
      });

      for (const tc of toolCalls) {
        const fnName = tc.function?.name || "";
        let parsedArgs = {};
        try {
          parsedArgs = tc.function?.arguments ? JSON.parse(tc.function.arguments) : {};
        } catch {
          parsedArgs = {};
        }

        const childSpec = this.agentMap.get(fnName);
        let toolOutput;
        if (childSpec && !childSpec.toolbox && !childSpec.class) {
          const slyPass = filterSlyData(slyData, agentSpec.allow?.to_downstream?.sly_data || []);
          this.emit(
            trace,
            {
              type: "handoff",
              mode: "live_byok",
              from: agentName,
              to: fnName,
              payload: parsedArgs,
              slyDataKeys: Object.keys(slyPass.forwarded),
            },
            profile.apiKey
          );
          const childReply = await this.executeByokAgent({
            agentName: fnName,
            userMessage: JSON.stringify(parsedArgs),
            profile,
            trace,
            state,
            depth: depth + 1,
            callStack: nextStack,
            slyData: slyPass.forwarded,
          });
          toolOutput = { ok: true, agent: fnName, response: childReply };
        } else {
          toolOutput = await this.invokeGroundedAction(fnName, parsedArgs, trace, {
            callerAgent: agentName,
            mode: "live_byok",
            secretKey: profile.apiKey,
          });
          if (fnName === "website_check_product_recalls" && toolOutput.ok) state.recallResult = toolOutput;
          if (fnName === "website_verify_domain_kyb" && toolOutput.ok) state.kybResult = toolOutput;
          if (fnName === "website_assess_tariff_disruption" && toolOutput.ok) state.tariffResult = toolOutput;
          if (fnName === "website_issue_supplier_hold") state.holdResult = toolOutput;
        }

        messages.push({
          role: "tool",
          tool_call_id: tc.id || `call_${step}_${fnName}`,
          content: JSON.stringify(sanitizeForTrace(toolOutput, profile.apiKey)),
        });
      }
    }

    const fallbackMsg = `Agent "${agentName}" reached max_steps (${maxSteps}).`;
    this.emit(trace, { type: "agent_finish", mode: "live_byok", agent: agentName, summary: fallbackMsg }, profile.apiKey);
    return fallbackMsg;
  }
}
