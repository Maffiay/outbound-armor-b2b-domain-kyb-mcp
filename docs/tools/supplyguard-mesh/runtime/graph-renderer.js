// Interactive SVG Multi-Agent Topology Renderer for SupplyGuard Agentic Mesh
// Uses pure SVG DOM elements (zero innerHTML interpolation of untrusted data).

const SVG_NS = "http://www.w3.org/2000/svg";

const NODE_LAYOUT = [
  {
    id: "supplyguard_coordinator",
    kind: "agent",
    title: "Coordinator Agent",
    subtitle: "supplyguard_coordinator",
    tag: "FRONT MAN",
    x: 245,
    y: 20,
    w: 230,
    h: 72,
  },
  {
    id: "compliance_recall_agent",
    kind: "agent",
    title: "Compliance Recall",
    subtitle: "compliance_recall_agent",
    tag: "40% WT",
    x: 22,
    y: 152,
    w: 206,
    h: 70,
  },
  {
    id: "domain_kyb_agent",
    kind: "agent",
    title: "Domain & LEI KYB",
    subtitle: "domain_kyb_agent",
    tag: "35% WT",
    x: 257,
    y: 152,
    w: 206,
    h: 70,
  },
  {
    id: "tariff_logistics_agent",
    kind: "agent",
    title: "Tariff & Logistics",
    subtitle: "tariff_logistics_agent",
    tag: "25% WT",
    x: 492,
    y: 152,
    w: 206,
    h: 70,
  },
  {
    id: "website_check_product_recalls",
    kind: "tool",
    title: "CPSC / FDA Recalls",
    subtitle: "website_check_product_recalls",
    tag: "READ",
    x: 22,
    y: 264,
    w: 206,
    h: 54,
  },
  {
    id: "website_verify_domain_kyb",
    kind: "tool",
    title: "DNS / GLEIF KYB",
    subtitle: "website_verify_domain_kyb",
    tag: "READ",
    x: 257,
    y: 264,
    w: 206,
    h: 54,
  },
  {
    id: "website_assess_tariff_disruption",
    kind: "tool",
    title: "HS Tariff & Port",
    subtitle: "website_assess_tariff_disruption",
    tag: "READ",
    x: 492,
    y: 264,
    w: 206,
    h: 54,
  },
  {
    id: "executive_synthesis_agent",
    kind: "agent",
    title: "Executive Synthesis",
    subtitle: "executive_synthesis_agent",
    tag: "SCORER",
    x: 112,
    y: 364,
    w: 230,
    h: 70,
  },
  {
    id: "website_issue_supplier_hold",
    kind: "gate",
    title: "Supplier Hold Gate",
    subtitle: "website_issue_supplier_hold",
    tag: "IRREVERSIBLE",
    x: 398,
    y: 364,
    w: 256,
    h: 70,
  },
];

const EDGES = [
  { id: "e-coord-recall", from: "supplyguard_coordinator", to: "compliance_recall_agent", path: "M 320 92 C 320 124, 125 118, 125 152" },
  { id: "e-coord-kyb", from: "supplyguard_coordinator", to: "domain_kyb_agent", path: "M 360 92 L 360 152" },
  { id: "e-coord-tariff", from: "supplyguard_coordinator", to: "tariff_logistics_agent", path: "M 400 92 C 400 124, 595 118, 595 152" },
  { id: "e-recall-tool", from: "compliance_recall_agent", to: "website_check_product_recalls", path: "M 125 222 L 125 264" },
  { id: "e-kyb-tool", from: "domain_kyb_agent", to: "website_verify_domain_kyb", path: "M 360 222 L 360 264" },
  { id: "e-tariff-tool", from: "tariff_logistics_agent", to: "website_assess_tariff_disruption", path: "M 595 222 L 595 264" },
  { id: "e-recall-synth", from: "website_check_product_recalls", to: "executive_synthesis_agent", path: "M 125 318 C 125 344, 195 340, 195 364" },
  { id: "e-kyb-synth", from: "website_verify_domain_kyb", to: "executive_synthesis_agent", path: "M 360 318 C 360 342, 232 340, 232 364" },
  { id: "e-tariff-synth", from: "website_assess_tariff_disruption", to: "executive_synthesis_agent", path: "M 595 318 C 595 348, 275 338, 275 364" },
  { id: "e-synth-hold", from: "executive_synthesis_agent", to: "website_issue_supplier_hold", path: "M 342 399 L 398 399" },
];

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

export class MeshGraphRenderer {
  constructor(container, { onSelectNode = null } = {}) {
    this.container = container;
    this.onSelectNode = onSelectNode;
    this.nodeElements = new Map();
    this.edgeElements = new Map();
    this.selectedId = "supplyguard_coordinator";
    this.render();
  }

  render() {
    this.container.textContent = "";
    const svg = svgEl("svg", {
      viewBox: "0 0 720 454",
      class: "mesh-svg",
      role: "img",
      "aria-label": "SupplyGuard Agentic Mesh five-agent execution topology",
    });

    const defs = svgEl("defs");
    const markerIdle = svgEl("marker", {
      id: "arrow-idle",
      viewBox: "0 0 10 10",
      refX: "8",
      refY: "5",
      markerWidth: "6",
      markerHeight: "6",
      orient: "auto-start-reverse",
    });
    markerIdle.appendChild(svgEl("path", { d: "M 0 1 L 10 5 L 0 9 z", fill: "#36506e" }));
    defs.appendChild(markerIdle);

    const markerActive = svgEl("marker", {
      id: "arrow-active",
      viewBox: "0 0 10 10",
      refX: "8",
      refY: "5",
      markerWidth: "6",
      markerHeight: "6",
      orient: "auto-start-reverse",
    });
    markerActive.appendChild(svgEl("path", { d: "M 0 1 L 10 5 L 0 9 z", fill: "#2dd4bf" }));
    defs.appendChild(markerActive);
    svg.appendChild(defs);

    // Subtle band labels (positioned cleanly away from routing edges)
    const layerLabels = [
      { x: 16, y: 14, text: "ORCHESTRATION LAYER" },
      { x: 16, y: 144, text: "SPECIALIST AGENT MESH (sly_data FILTERED)" },
      { x: 16, y: 256, text: "GROUNDED SITE ACTIONS & OPTIONAL MCP" },
      { x: 398, y: 356, text: "EXECUTIVE DECISION & §3.1 CONSENT GATE" },
    ];
    for (const lbl of layerLabels) {
      const t = svgEl("text", {
        x: lbl.x,
        y: lbl.y,
        class: "graph-band-label",
      });
      t.textContent = lbl.text;
      svg.appendChild(t);
    }

    // Edges
    const edgeGroup = svgEl("g", { class: "graph-edges" });
    for (const edge of EDGES) {
      const path = svgEl("path", {
        d: edge.path,
        class: "graph-edge edge-idle",
        "data-edge-id": edge.id,
        "marker-end": "url(#arrow-idle)",
      });
      edgeGroup.appendChild(path);
      this.edgeElements.set(edge.id, { el: path, meta: edge });
    }
    svg.appendChild(edgeGroup);

    // Nodes
    const nodeGroup = svgEl("g", { class: "graph-nodes" });
    for (const node of NODE_LAYOUT) {
      const g = svgEl("g", {
        class: `graph-node node-kind-${node.kind} node-state-idle${node.id === this.selectedId ? " node-selected" : ""}`,
        "data-node-id": node.id,
        tabindex: "0",
        role: "button",
        "aria-label": `${node.title} (${node.subtitle})`,
      });

      const rect = svgEl("rect", {
        x: node.x,
        y: node.y,
        width: node.w,
        height: node.h,
        rx: "10",
        class: "node-box",
      });
      g.appendChild(rect);

      const dot = svgEl("circle", {
        cx: node.x + 16,
        cy: node.y + 22,
        r: "5",
        class: "node-dot",
      });
      g.appendChild(dot);

      const title = svgEl("text", {
        x: node.x + 28,
        y: node.y + 26,
        class: "node-title",
      });
      title.textContent = node.title;
      g.appendChild(title);

      const pillW = node.tag.length * 6.3 + 12;
      const pill = svgEl("rect", {
        x: node.x + node.w - pillW - 10,
        y: node.y + 11,
        width: pillW,
        height: 18,
        rx: "9",
        class: `node-tag-bg${node.kind === "gate" ? " tag-warn" : ""}`,
      });
      g.appendChild(pill);

      const tagText = svgEl("text", {
        x: node.x + node.w - pillW / 2 - 10,
        y: node.y + 23,
        "text-anchor": "middle",
        class: `node-tag-text${node.kind === "gate" ? " tag-warn-text" : ""}`,
      });
      tagText.textContent = node.tag;
      g.appendChild(tagText);

      const sub = svgEl("text", {
        x: node.x + 14,
        y: node.y + (node.h > 60 ? 48 : 42),
        class: "node-sub",
      });
      sub.textContent = node.subtitle;
      g.appendChild(sub);

      let metric = null;
      if (node.h > 60) {
        metric = svgEl("text", {
          x: node.x + 14,
          y: node.y + 62,
          class: "node-metric",
        });
        metric.textContent = "READY";
        g.appendChild(metric);
      }

      const select = () => {
        this.selectNode(node.id);
        if (this.onSelectNode) {
          this.onSelectNode(node.id);
        }
      };
      g.addEventListener("click", select);
      g.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          select();
        }
      });

      nodeGroup.appendChild(g);
      this.nodeElements.set(node.id, { g, metric, meta: node });
    }
    svg.appendChild(nodeGroup);
    this.container.appendChild(svg);
  }

  selectNode(nodeId) {
    this.selectedId = nodeId;
    for (const [id, entry] of this.nodeElements.entries()) {
      entry.g.classList.toggle("node-selected", id === nodeId);
    }
  }

  resetStates() {
    for (const entry of this.nodeElements.values()) {
      entry.g.classList.remove("node-state-running", "node-state-done", "node-state-awaiting", "node-state-declined");
      entry.g.classList.add("node-state-idle");
      if (entry.metric) {
        entry.metric.textContent = "READY";
      }
    }
    for (const edge of this.edgeElements.values()) {
      edge.el.classList.remove("edge-active", "edge-done");
      edge.el.classList.add("edge-idle");
      edge.el.setAttribute("marker-end", "url(#arrow-idle)");
    }
  }

  setNodeState(nodeId, state, metricText = null) {
    const entry = this.nodeElements.get(nodeId);
    if (!entry) {
      return;
    }
    entry.g.classList.remove("node-state-idle", "node-state-running", "node-state-done", "node-state-awaiting", "node-state-declined");
    entry.g.classList.add(`node-state-${state}`);
    if (entry.metric && metricText !== null) {
      entry.metric.textContent = metricText;
    }
  }

  activateEdge(fromId, toId, state = "active") {
    for (const edge of this.edgeElements.values()) {
      if (edge.meta.from === fromId && edge.meta.to === toId) {
        edge.el.classList.remove("edge-idle", "edge-active", "edge-done");
        edge.el.classList.add(`edge-${state}`);
        edge.el.setAttribute("marker-end", state === "idle" ? "url(#arrow-idle)" : "url(#arrow-active)");
      }
    }
  }

  applyTraceEvent(ev) {
    if (!ev || !ev.type) {
      return;
    }
    if (ev.type === "agent_start") {
      this.setNodeState(ev.agent, "running", "EXECUTING...");
    } else if (ev.type === "handoff") {
      this.activateEdge(ev.from, ev.to, "active");
      if (ev.to === "executive_synthesis_agent") {
        this.activateEdge("website_check_product_recalls", "executive_synthesis_agent", "done");
        this.activateEdge("website_verify_domain_kyb", "executive_synthesis_agent", "done");
        this.activateEdge("website_assess_tariff_disruption", "executive_synthesis_agent", "done");
      }
    } else if (ev.type === "tool_call") {
      this.activateEdge(ev.agent, ev.tool, "active");
      this.setNodeState(ev.tool, "running", "CALLING...");
    } else if (ev.type === "confirmation_prompt") {
      this.setNodeState(ev.tool, "awaiting", "AWAITING CONSENT");
    } else if (ev.type === "confirmation_decision") {
      this.setNodeState(ev.tool, ev.approved ? "done" : "declined", ev.approved ? "APPROVED" : "DECLINED");
    } else if (ev.type === "tool_result") {
      const ok = ev.result?.ok !== false;
      const statusText = ev.result?.status === "cancelled" ? "DECLINED" : ok ? "VERIFIED" : "ERROR";
      this.setNodeState(ev.tool, ev.result?.status === "cancelled" ? "declined" : "done", statusText);
      this.activateEdge(ev.agent, ev.tool, "done");
    } else if (ev.type === "agent_finish") {
      const shortMetric = ev.metric || (ev.summary ? ev.summary.slice(0, 26) : "COMPLETE");
      this.setNodeState(ev.agent, "done", shortMetric);
      for (const edge of this.edgeElements.values()) {
        if (edge.meta.to === ev.agent && edge.el.classList.contains("edge-active")) {
          edge.el.classList.remove("edge-active");
          edge.el.classList.add("edge-done");
        }
      }
    }
  }
}
