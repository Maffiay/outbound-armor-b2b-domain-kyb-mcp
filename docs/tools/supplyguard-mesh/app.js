// SupplyGuard Agentic Mesh — Browser UI Controller
// Loads public agent-manifest.json, agent-network.json, and links.json at startup,
// renders the interactive SVG multi-agent topology, manages BYOK & consent-gated MCP,
// and drives both Live BYOK LLM execution and Zero-Key Offline Judge Demo Mode.

import { getHoldLedger, getSiteActionByName } from "./site-actions.js";
import {
  clearByokProfile,
  loadByokProfile,
  PROVIDER_PRESETS,
  saveByokProfile,
} from "./runtime/byok.js";
import { DEMO_SCENARIOS, SupplyGuardEngine } from "./runtime/engine.js";
import { MeshGraphRenderer } from "./runtime/graph-renderer.js";
import { ConsentGatedMcpClient } from "./runtime/mcp-client.js";

const $ = (id) => document.getElementById(id);

const state = {
  manifest: null,
  network: null,
  links: null,
  engine: null,
  graph: null,
  mcpClient: null,
  profile: loadByokProfile(),
  activeScenarioId: DEMO_SCENARIOS[0].id,
  running: false,
  lastTrace: [],
  lastDecision: null,
};

function openConfirmationModal({ title, badge, summary, details, approveLabel, declineLabel }) {
  const dialog = $("confirm-dialog");
  $("confirm-dialog-title").textContent = title;
  dialog.querySelector(".modal-badge").textContent = badge;
  $("confirm-dialog-summary").textContent = summary;

  const dl = $("confirm-dialog-args");
  dl.textContent = "";
  for (const [k, v] of Object.entries(details || {})) {
    const dt = document.createElement("dt");
    dt.textContent = k;
    const dd = document.createElement("dd");
    dd.textContent = typeof v === "string" ? v : JSON.stringify(v);
    dl.appendChild(dt);
    dl.appendChild(dd);
  }

  const approveBtn = $("confirm-approve-btn");
  const declineBtn = $("confirm-decline-btn");
  approveBtn.textContent = approveLabel || "Approve";
  declineBtn.textContent = declineLabel || "Decline / Cancel";

  return new Promise((resolve) => {
    const cleanup = (decision) => {
      approveBtn.removeEventListener("click", onApprove);
      declineBtn.removeEventListener("click", onDecline);
      dialog.removeEventListener("cancel", onCancel);
      if (dialog.open) {
        dialog.close();
      }
      resolve(decision);
    };
    const onApprove = () => cleanup(true);
    const onDecline = () => cleanup(false);
    const onCancel = (ev) => {
      ev.preventDefault();
      cleanup(false);
    };

    approveBtn.addEventListener("click", onApprove);
    declineBtn.addEventListener("click", onDecline);
    dialog.addEventListener("cancel", onCancel);
    dialog.showModal();
  });
}

function updateByokUi() {
  const p = state.profile;
  $("byok-provider").value = p.provider;
  $("byok-base-url").value = p.baseUrl;
  $("byok-model").value = p.model;
  $("byok-key").value = p.apiKey || "";

  const pill = $("mode-pill");
  const status = $("byok-status");
  if (p.apiKey) {
    const preset = PROVIDER_PRESETS[p.provider] || PROVIDER_PRESETS.openrouter;
    pill.textContent = `LIVE BYOK · ${preset.label.toUpperCase()}`;
    pill.className = "mode-pill mode-live";
    status.textContent = `Live BYOK active (${preset.label} · ${p.model}). Key sent ONLY in Authorization header to ${new URL(p.baseUrl).host}.`;
  } else {
    pill.textContent = "ZERO-KEY OFFLINE JUDGE DEMO";
    pill.className = "mode-pill mode-offline";
    status.textContent = "No key saved — instant deterministic demo active. Keys stay in origin localStorage only.";
  }
}

function renderNodeInspector(nodeId) {
  if (!state.network) {
    return;
  }
  const spec = state.network.tools.find((t) => t.name === nodeId);
  const action = getSiteActionByName(nodeId);

  const kindEl = $("inspector-kind");
  const nameEl = $("inspector-name");
  const slyEl = $("inspector-sly");
  const descEl = $("inspector-desc");

  nameEl.textContent = nodeId;
  if (spec && !spec.toolbox) {
    const isFront = nodeId === state.manifest?.networks?.[0]?.front_man;
    kindEl.textContent = isFront ? "FRONT AGENT" : "SPECIALIST AGENT";
    const down = spec.allow?.to_downstream?.sly_data || [];
    const up = spec.allow?.to_upstream?.sly_data || [];
    const allowParts = [];
    if (down.length) allowParts.push(`downstream:[${down.join(", ")}]`);
    if (up.length) allowParts.push(`upstream:[${up.join(", ")}]`);
    slyEl.textContent = allowParts.length ? `sly_data allow -> ${allowParts.join(" | ")}` : "sly_data: deny-by-default";
    descEl.textContent = spec.function?.description || spec.instructions || "";
  } else if (action) {
    kindEl.textContent = action.effect === "irreversible" ? "IRREVERSIBLE SITE ACTION (§3.1)" : "GROUNDED READ ACTION";
    slyEl.textContent = `effect: "${action.effect}" · required: [${(action.inputSchema?.required || []).join(", ")}]`;
    descEl.textContent = action.purpose;
  } else {
    kindEl.textContent = "NODE";
    slyEl.textContent = "";
    descEl.textContent = "Declarative node in agent-network.json";
  }
}

function renderConformanceAudit() {
  const validation = state.engine.validation;
  const chip = $("conformance-chip");
  const pill = $("audit-score-pill");
  const list = $("conformance-list");

  const label = `${validation.summary.passed}/${validation.summary.total} SPEC CHECKS PASS`;
  chip.textContent = validation.ok ? `✓ ${label}` : `✕ ${validation.summary.failed} FAILED`;
  chip.classList.toggle("fail", !validation.ok);
  pill.textContent = label;

  list.textContent = "";
  for (const chk of validation.checks) {
    const li = document.createElement("li");
    li.className = "conformance-row";
    const code = document.createElement("span");
    code.className = `conf-code${chk.status === "fail" ? " fail" : ""}`;
    code.textContent = `${chk.status === "pass" ? "✓" : "✕"} ${chk.code}`;
    const msg = document.createElement("span");
    msg.textContent = `${chk.id}: ${chk.message}`;
    li.appendChild(code);
    li.appendChild(msg);
    list.appendChild(li);
  }
}

function renderJsonViewer(which) {
  const map = {
    network: state.network,
    manifest: state.manifest,
    links: state.links,
  };
  $("json-viewer").textContent = JSON.stringify(map[which] || {}, null, 2);
  document.querySelectorAll(".json-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.json === which);
  });
}

function appendTraceEvent(ev) {
  const list = $("trace-list");
  if (list.querySelector(".trace-placeholder")) {
    list.textContent = "";
  }
  state.lastTrace.push(ev);
  $("trace-count").textContent = `${state.lastTrace.length} event${state.lastTrace.length === 1 ? "" : "s"}`;

  const card = document.createElement("article");
  card.className = `trace-item type-${ev.type}`;

  const head = document.createElement("div");
  head.className = "trace-item-head";

  const seq = document.createElement("span");
  seq.className = "trace-seq";
  seq.textContent = `#${ev.seq}`;

  const tag = document.createElement("span");
  tag.className = "trace-tag";
  tag.textContent = ev.type.replace(/_/g, " ").toUpperCase();

  const actor = document.createElement("strong");
  if (ev.type === "handoff") {
    actor.textContent = `${ev.from} → ${ev.to}`;
  } else if (ev.type === "sly_data_filter") {
    actor.textContent = `${ev.from} → ${ev.to}`;
  } else if (ev.tool) {
    actor.textContent = `${ev.agent} :: ${ev.tool}`;
  } else {
    actor.textContent = ev.agent || "mesh_runtime";
  }

  head.appendChild(seq);
  head.appendChild(tag);
  head.appendChild(actor);

  if (ev.mode) {
    const modeSpan = document.createElement("span");
    modeSpan.className = "trace-seq";
    modeSpan.textContent = ev.mode === "offline_judge_demo" ? "[OFFLINE DEMO]" : "[LIVE BYOK]";
    head.appendChild(modeSpan);
  }
  card.appendChild(head);

  const body = document.createElement("div");
  body.className = "trace-item-body";
  if (ev.type === "agent_start") {
    body.textContent = ev.message;
  } else if (ev.type === "agent_finish") {
    body.textContent = ev.summary;
  } else if (ev.type === "sly_data_filter") {
    body.textContent = `Forwarded allow-listed fields: [${(ev.forwardedKeys || []).join(", ")}] · Blocked private fields: [${(ev.blockedKeys || []).join(", ")}]`;
  } else if (ev.type === "handoff") {
    body.textContent = `Delegated structured JSON payload to ${ev.to}.`;
  } else if (ev.type === "tool_call") {
    body.textContent = `Invoking ${ev.tool} (effect: ${ev.effect}).`;
  } else if (ev.type === "tool_result") {
    body.textContent = `Returned status="${ev.result?.status || "ok"}" in ${ev.durationMs ?? 0}ms.`;
  } else if (ev.type === "confirmation_prompt") {
    body.textContent = `Paused irreversible write "${ev.tool}" pending explicit visitor approval on origin ${ev.origin}.`;
  } else if (ev.type === "confirmation_decision") {
    body.textContent = ev.approved ? "Visitor APPROVED irreversible write." : "Visitor DECLINED irreversible write (0 side effects).";
  } else if (ev.type === "run_complete") {
    body.textContent = `Mesh run completed in ${ev.durationMs ?? 0}ms.`;
  }
  card.appendChild(body);

  const detailObj = ev.mcpEnvelope || ev.result || ev.payload || ev.args || null;
  if (detailObj) {
    const details = document.createElement("details");
    details.className = "trace-details";
    const summary = document.createElement("summary");
    summary.textContent = ev.mcpEnvelope ? "Inspect Grounded Result + MCP JSON-RPC 2.0 Envelope" : "Inspect JSON Payload";
    const pre = document.createElement("pre");
    pre.className = "trace-json";
    pre.textContent = JSON.stringify(detailObj, null, 2);
    details.appendChild(summary);
    details.appendChild(pre);
    card.appendChild(details);
  }

  list.appendChild(card);
  list.scrollTop = list.scrollHeight;
}

function renderHoldLedger() {
  const container = $("hold-ledger-list");
  const rows = getHoldLedger();
  container.textContent = "";
  if (rows.length === 0) {
    const p = document.createElement("p");
    p.className = "mono-dim";
    p.textContent = "No irreversible supplier holds confirmed in this session.";
    container.appendChild(p);
    return;
  }
  for (const row of rows) {
    const div = document.createElement("div");
    div.className = "ledger-row";
    div.textContent = `${row.receipt_id} · ${row.po_number} · ${row.supplier_name} [${row.risk_tier}] (${row.confirmed_by})`;
    container.appendChild(div);
  }
}

function renderDecisionCard(decision) {
  const card = $("decision-card");
  card.textContent = "";

  if (!decision) {
    const p = document.createElement("p");
    p.className = "mono-dim";
    p.textContent = "Live BYOK response complete. Inspect the Coordinator Final Synthesis and Trace below.";
    card.appendChild(p);
    return;
  }

  const head = document.createElement("div");
  head.className = "decision-head";

  const left = document.createElement("div");
  const name = document.createElement("div");
  name.className = "decision-supplier";
  name.textContent = decision.dossier.supplier_name;
  const sub = document.createElement("div");
  sub.className = "decision-sub";
  sub.textContent = `${decision.dossier.po_number} · ${decision.dossier.domain} · HS ${decision.dossier.hs_code}`;
  left.appendChild(name);
  left.appendChild(sub);

  const scorePill = document.createElement("span");
  scorePill.className = `score-pill score-${decision.risk.tier}`;
  scorePill.textContent = `${decision.risk.composite}/100 · ${decision.risk.tier} RISK`;

  head.appendChild(left);
  head.appendChild(scorePill);
  card.appendChild(head);

  const grid = document.createElement("div");
  grid.className = "subscore-grid";

  const cards = [
    {
      label: "Compliance (40%)",
      val: decision.recallResult?.compliance_score ?? "—",
      note: decision.recallResult ? `${decision.recallResult.agency} · ${decision.recallResult.recall_id}` : "Not called",
    },
    {
      label: "Domain KYB (35%)",
      val: decision.kybResult?.kyb_score ?? "—",
      note: decision.kybResult ? `DMARC:${decision.kybResult.dmarc_policy} · LEI:${decision.kybResult.lei_status}` : "Not called",
    },
    {
      label: "Tariff/Port (25%)",
      val: decision.tariffResult?.tariff_score ?? "—",
      note: decision.tariffResult ? `${decision.tariffResult.effective_tariff_pct}% duty · +${decision.tariffResult.transit_delay_days}d` : "Not called",
    },
  ];
  for (const c of cards) {
    const box = document.createElement("div");
    box.className = "subscore-box";
    const top = document.createElement("div");
    top.className = "subscore-top";
    top.textContent = c.label;
    const val = document.createElement("div");
    val.className = "subscore-val";
    val.textContent = `${c.val}/100`;
    const note = document.createElement("div");
    note.className = "subscore-note";
    note.textContent = c.note;
    box.appendChild(top);
    box.appendChild(val);
    box.appendChild(note);
    grid.appendChild(box);
  }
  card.appendChild(grid);

  if (decision.slyDataAudit) {
    const sly = document.createElement("div");
    sly.className = "sly-audit-line";
    sly.textContent = `sly_data boundary (§2.1): forwarded=[${decision.slyDataAudit.forwarded.join(", ")}] | blocked=[${decision.slyDataAudit.blocked.join(", ")}]`;
    card.appendChild(sly);
  }

  // Irreversible Hold Gate Banner
  if (decision.holdProposal) {
    const bar = document.createElement("div");
    bar.className = `hold-gate-bar${decision.holdResult?.ok ? " confirmed" : ""}`;
    const txt = document.createElement("div");
    txt.className = "hold-gate-text";

    if (decision.holdResult?.ok) {
      txt.textContent = `✓ Irreversible Hold Confirmed — Receipt ${decision.holdResult.receipt_id} recorded for ${decision.holdResult.po_number}.`;
      bar.appendChild(txt);
    } else if (decision.holdResult?.status === "cancelled") {
      txt.textContent = `✕ Visitor declined irreversible hold (${decision.dossier.po_number}). Zero state mutated.`;
      bar.appendChild(txt);
    } else {
      txt.textContent = `Action Gate Ready (§3.1): website_issue_supplier_hold (effect: irreversible) proposed for ${decision.dossier.po_number}.`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-danger";
      btn.textContent = "Review & Confirm Hold";
      btn.addEventListener("click", async () => {
        const res = await state.engine.invokeGroundedAction(
          "website_issue_supplier_hold",
          decision.holdProposal,
          state.lastTrace,
          { callerAgent: "executive_synthesis_agent", mode: decision.mode }
        );
        decision.holdResult = res;
        renderDecisionCard(decision);
        renderHoldLedger();
      });
      bar.appendChild(txt);
      bar.appendChild(btn);
    }
    card.appendChild(bar);
  }
}

async function executeMission({ queryText, forceOfflineDemo = false, instant = false }) {
  if (state.running || !state.engine) {
    return;
  }
  const prompt = String(queryText || "").trim();
  if (!prompt) {
    return;
  }

  state.running = true;
  state.lastTrace = [];
  $("trace-list").textContent = "";
  $("trace-count").textContent = "0 events";
  $("btn-run-offline-demo").disabled = true;
  $("mission-send").disabled = true;
  state.graph.resetStates();

  // Read live value from key field in case visitor/checker typed without clicking Save first
  const typedKey = $("byok-key").value;
  const effectiveProfile = {
    ...state.profile,
    provider: $("byok-provider").value,
    baseUrl: $("byok-base-url").value.trim() || state.profile.baseUrl,
    model: $("byok-model").value.trim() || state.profile.model,
    apiKey: typedKey || state.profile.apiKey,
  };

  const useLiveByok = !forceOfflineDemo && Boolean(effectiveProfile.apiKey);

  try {
    let outcome;
    if (useLiveByok) {
      outcome = await state.engine.runLiveByok(prompt, effectiveProfile);
    } else {
      outcome = await state.engine.runOfflineJudgeDemo(prompt, {
        stepDelayMs: instant ? 0 : 180,
        // Pause cleanly at the gate card so judges see full decision & can click Review & Confirm Hold interactively
        autoTriggerHold: false,
      });
      if (outcome.decision?.holdProposal) {
        state.graph.setNodeState("website_issue_supplier_hold", "awaiting", "CONSENT READY");
        state.graph.activateEdge("executive_synthesis_agent", "website_issue_supplier_hold", "active");
      }
    }

    state.lastDecision = outcome.decision;
    renderDecisionCard(outcome.decision);
    renderHoldLedger();

    const replyBox = $("assistant-reply-box");
    replyBox.classList.remove("hidden");
    $("reply-mode-tag").textContent = useLiveByok ? "LIVE BYOK" : "OFFLINE JUDGE DEMO";
    $("assistant-reply-text").textContent = outcome.finalText;
  } catch (err) {
    const replyBox = $("assistant-reply-box");
    replyBox.classList.remove("hidden");
    $("reply-mode-tag").textContent = "ERROR";
    $("assistant-reply-text").textContent = `Execution halted (fail-closed): ${err.message}`;
  } finally {
    state.running = false;
    $("btn-run-offline-demo").disabled = false;
    $("mission-send").disabled = false;
  }
}

function wireEvents() {
  // Provider preset selection
  $("byok-provider").addEventListener("change", (ev) => {
    const preset = PROVIDER_PRESETS[ev.target.value] || PROVIDER_PRESETS.openrouter;
    $("byok-base-url").value = preset.baseUrl;
    $("byok-model").value = preset.defaultModel;
  });

  // Save BYOK profile
  $("byok-save").addEventListener("click", () => {
    state.profile = saveByokProfile({
      provider: $("byok-provider").value,
      baseUrl: $("byok-base-url").value,
      model: $("byok-model").value,
      apiKey: $("byok-key").value,
    });
    updateByokUi();
  });

  // Clear BYOK profile (§4)
  $("byok-clear").addEventListener("click", () => {
    state.profile = clearByokProfile();
    updateByokUi();
  });

  // Toggle router & model fields
  $("btn-advanced-router").addEventListener("click", () => {
    $("advanced-router-panel").classList.toggle("hidden");
  });

  // 1-Click Zero-Key Offline Judge Demo
  $("btn-run-offline-demo").addEventListener("click", () => {
    const scenario = DEMO_SCENARIOS.find((s) => s.id === state.activeScenarioId) || DEMO_SCENARIOS[0];
    $("mission-input").value = scenario.query;
    executeMission({ queryText: scenario.query, forceOfflineDemo: true });
  });

  // Scenario quick-select chips
  document.querySelectorAll(".scenario-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".scenario-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      state.activeScenarioId = chip.dataset.scenario;
      const scenario = DEMO_SCENARIOS.find((s) => s.id === state.activeScenarioId) || DEMO_SCENARIOS[0];
      $("mission-input").value = scenario.query;
      executeMission({ queryText: scenario.query, forceOfflineDemo: !state.profile.apiKey });
    });
  });

  // Mission form submit & Enter shortcut (matches conformance check driver expectations!)
  $("mission-form").addEventListener("submit", (ev) => {
    ev.preventDefault();
    executeMission({ queryText: $("mission-input").value });
  });

  $("mission-input").addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" && !ev.shiftKey) {
      ev.preventDefault();
      executeMission({ queryText: $("mission-input").value });
    }
  });

  // Right panel tabs
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      document.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
      document.querySelectorAll(".tab-pane").forEach((pane) => {
        pane.classList.toggle("active", pane.id === `tab-${target}`);
      });
    });
  });

  // JSON spec tabs
  document.querySelectorAll(".json-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => renderJsonViewer(btn.dataset.json));
  });

  // Consent-gated MCP discovery probe
  $("btn-mcp-ping").addEventListener("click", async () => {
    const url = $("mcp-url-input").value.trim();
    const res = await state.mcpClient.callRpc(
      url,
      "tools/list",
      {},
      "Discover available remote MCP tools (no BYOK key is forwarded)"
    );
    const approved = state.mcpClient.listApprovedOrigins();
    $("mcp-approved-origins").textContent = approved.length ? approved.join(", ") : "None (fail-closed default)";
    $("mcp-log-pre").textContent = JSON.stringify(res, null, 2);
  });
}

async function bootstrap() {
  updateByokUi();

  const [manifestResp, linksResp] = await Promise.all([
    fetch("./agent-manifest.json"),
    fetch("./links.json"),
  ]);
  state.manifest = await manifestResp.json();
  state.links = await linksResp.json();

  const networkPath = state.manifest.networks?.[0]?.hocon || "./agent-network.json";
  const networkResp = await fetch(networkPath);
  state.network = await networkResp.json();

  state.graph = new MeshGraphRenderer($("mesh-graph-container"), {
    onSelectNode: (nodeId) => renderNodeInspector(nodeId),
  });

  state.mcpClient = new ConsentGatedMcpClient({
    denyOrigins: state.manifest.peer_policy?.deny_origins || [],
    requestConsent: ({ origin, url, purpose }) =>
      openConfirmationModal({
        badge: "SPEC §5 THIRD-PARTY ORIGIN CONSENT",
        title: `Allow MCP Contact with ${origin}?`,
        summary: "Your browser will send a JSON-RPC 2.0 request to this origin. Your BYOK LLM API key is never included.",
        details: { origin, endpoint: url, purpose },
        approveLabel: "Approve Origin for Session",
        declineLabel: "Decline (Block Contact)",
      }),
  });

  state.engine = new SupplyGuardEngine({
    manifest: state.manifest,
    network: state.network,
    links: state.links,
    origin: window.location.origin,
    onEvent: (ev) => {
      state.graph.applyTraceEvent(ev);
      appendTraceEvent(ev);
    },
    onConfirmAction: ({ toolName, effect, origin, args }) =>
      openConfirmationModal({
        badge: "SPEC §3.1 IRREVERSIBLE WRITE GATE",
        title: `Confirm ${toolName}`,
        summary: `The agent proposed an ${effect} site action on ${origin}. Review all arguments before approving.`,
        details: { origin, action: toolName, effect, ...args },
        approveLabel: "Approve Irreversible Hold",
        declineLabel: "Decline / Cancel",
      }),
  });

  renderConformanceAudit();
  renderJsonViewer("network");
  renderNodeInspector(state.manifest.networks[0].front_man);
  $("mission-input").value = DEMO_SCENARIOS[0].query;
  wireEvents();

  // Optional URL auto-run hook for deterministic screenshot verification (?autorun=novapack)
  const params = new URLSearchParams(window.location.search);
  const auto = params.get("autorun");
  if (auto) {
    const match = DEMO_SCENARIOS.find((s) => s.id.includes(auto)) || DEMO_SCENARIOS[0];
    $("mission-input").value = match.query;
    await executeMission({ queryText: match.query, forceOfflineDemo: true, instant: true });
  }
}

bootstrap().catch((err) => {
  const chip = $("conformance-chip");
  if (chip) {
    chip.textContent = `Bootstrap error: ${err.message}`;
    chip.classList.add("fail");
  }
});
