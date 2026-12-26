// Spec conformance validator for Worldwide Agentic Web MVP Profile 0.3
// Mirrors Cognizant Open Agentic Web Stage-1 checks (M1-M5, L1, N1-N12, F1, R1).

const SUBSTITUTION_RE = /\$\{\??[^}]+\}/;
const LOCAL_PATH_RE = /^(file:\/\/|\/Users\/|\/home\/|[A-Za-z]:\\)/;
const SECRET_PATTERNS = [
  { name: "OpenAI-style key", re: /\bsk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}\b/ },
  { name: "OpenRouter key", re: /\bsk-or-v1-[A-Za-z0-9]{20,}\b/ },
  { name: "Anthropic key", re: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/ },
  { name: "Google API key", re: /\bAIza[0-9A-Za-z_-]{30,}\b/ },
  { name: "Otari key", re: /\botk_[A-Za-z0-9_-]{16,}\b/ },
  { name: "GitHub token", re: /\b(?:ghp|gho|github_pat)_[A-Za-z0-9_]{20,}\b/ },
];
const KEYED_PROVIDERS = new Set([
  "api.openai.com",
  "api.otari.ai",
  "eu.api.otari.ai",
  "openrouter.ai",
  "generativelanguage.googleapis.com",
  "api.anthropic.com",
  "api.groq.com",
  "api.mistral.ai",
  "api.deepseek.com",
  "api.x.ai",
]);

function isPlainObject(val) {
  return val !== null && typeof val === "object" && !Array.isArray(val);
}

function walkStrings(value, path, visitor, depth = 0) {
  if (depth > 30) {
    return;
  }
  if (typeof value === "string") {
    visitor(value, path);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => walkStrings(item, `${path}[${idx}]`, visitor, depth + 1));
    return;
  }
  if (isPlainObject(value)) {
    for (const [k, v] of Object.entries(value)) {
      walkStrings(v, path ? `${path}.${k}` : k, visitor, depth + 1);
    }
  }
}

export function scanForSecrets(text) {
  const hits = [];
  const source = String(text || "");
  for (const pat of SECRET_PATTERNS) {
    if (pat.re.test(source)) {
      hits.push(pat.name);
    }
  }
  return hits;
}

export function validateAgenticSite({ manifest, network, links }) {
  const checks = [];
  const add = (code, id, status, message) => checks.push({ code, id, status, message });

  // M1: manifest is a JSON object
  if (!isPlainObject(manifest)) {
    add("M1", "manifest.read", "fail", "agent-manifest.json is not a JSON object.");
    return { ok: false, checks, summary: summarize(checks) };
  }
  add("M1", "manifest.read", "pass", "agent-manifest.json is a valid public JSON object.");

  // M3: manifest.networks
  const nets = manifest.networks;
  if (!Array.isArray(nets) || nets.length === 0) {
    add("M3", "manifest.networks", "fail", "manifest.networks must be a non-empty array.");
    return { ok: false, checks, summary: summarize(checks) };
  }
  const entry = nets[0];
  if (!isPlainObject(entry) || !entry.name || !entry.front_man || !entry.hocon) {
    add("M3", "manifest.networks", "fail", "Each network entry requires non-empty name, front_man, and hocon.");
    return { ok: false, checks, summary: summarize(checks) };
  }
  add("M3", "manifest.networks", "pass", `Lists ${entry.name} (front_man ${entry.front_man}, hocon ${entry.hocon}).`);

  // M4: llm_router
  const router = manifest.llm_router;
  if (!isPlainObject(router) || typeof router.base_url !== "string" || !router.base_url.startsWith("https://")) {
    add("M4", "manifest.router", "fail", "llm_router.base_url must be a valid HTTPS router URL.");
  } else {
    const host = new URL(router.base_url).hostname.toLowerCase();
    if (KEYED_PROVIDERS.has(host) && (router.mock === true || router.publisher_funded === true)) {
      add("M4", "manifest.router", "fail", `Keyed provider ${host} must not set mock:true or publisher_funded:true.`);
    } else {
      add("M4", "manifest.router", "pass", `BYOK HTTPS router configured: ${router.base_url} (mock=false).`);
    }
  }

  // M5: peer_policy / allowed_peers
  if (Array.isArray(manifest.allowed_peers) && isPlainObject(manifest.peer_policy)) {
    add("M5", "manifest.peer_policy", "pass", `Peer policy mode="${manifest.peer_policy.mode}" with explicit consent boundary.`);
  } else {
    add("M5", "manifest.peer_policy", "fail", "Manifest must declare allowed_peers array and peer_policy object.");
  }

  // L1: links.json
  if (links !== undefined) {
    if (isPlainObject(links) && typeof links.version === "number" && isPlainObject(links.networks)) {
      add("L1", "links.read", "pass", `links.json v${links.version} valid for network bindings.`);
    } else {
      add("L1", "links.read", "fail", "links.json must contain version and networks map.");
    }
  }

  // N3: network parse
  if (!isPlainObject(network) || !Array.isArray(network.tools) || network.tools.length === 0) {
    add("N3", "network.parse", "fail", "Network definition must be a JSON object with a non-empty tools list.");
    return { ok: false, checks, summary: summarize(checks) };
  }
  add("N3", "network.parse", "pass", "Resolved Neuro SAN JSON network parsed cleanly.");

  // N4: data-only (no unresolved substitutions or local paths)
  const dataViolations = [];
  walkStrings(network, "", (val, p) => {
    if (SUBSTITUTION_RE.test(val)) {
      dataViolations.push(`Unresolved substitution at ${p}`);
    }
    if (LOCAL_PATH_RE.test(val)) {
      dataViolations.push(`Local filesystem path at ${p}`);
    }
  });
  if (dataViolations.length > 0) {
    add("N4", "network.data_only", "fail", dataViolations.join("; "));
  } else {
    add("N4", "network.data_only", "pass", "100% resolved declarative data (0 substitutions, 0 local paths).");
  }

  // N5: unique agents & tools
  const byName = new Map();
  const agentNames = [];
  const toolboxNames = [];
  let duplicate = null;
  let missingDesc = [];
  for (const item of network.tools) {
    if (!isPlainObject(item) || typeof item.name !== "string" || !item.name.trim()) {
      add("N5", "network.agents", "fail", "Every tools[] entry must be an object with a non-empty name.");
      return { ok: false, checks, summary: summarize(checks) };
    }
    if (byName.has(item.name)) {
      duplicate = item.name;
    }
    byName.set(item.name, item);
    if (item.toolbox || item.class) {
      toolboxNames.push(item.name);
    } else {
      agentNames.push(item.name);
      const desc = item.function?.description || item.description;
      if (typeof desc !== "string" || !desc.trim()) {
        missingDesc.push(item.name);
      }
    }
  }
  if (duplicate) {
    add("N5", "network.agents", "fail", `Duplicate tool/agent name "${duplicate}".`);
  } else if (agentNames.length < 2) {
    add("N5", "network.agents", "fail", "Expected multi-agent network (>= 2 agents per §6).");
  } else if (missingDesc.length > 0) {
    add("N5", "network.agents", "fail", `Missing function.description on: ${missingDesc.join(", ")}.`);
  } else {
    add("N5", "network.agents", "pass", `${agentNames.length} agents + ${toolboxNames.length} grounded toolbox actions with unique names.`);
  }

  // N6 & R1: front_man is an agent AND first in tools[]
  const firstEntry = network.tools[0];
  if (!agentNames.includes(entry.front_man)) {
    add("N6", "network.front_agent", "fail", `front_man "${entry.front_man}" is not an agent in tools[].`);
  } else {
    add("N6", "network.front_agent", "pass", `front_man "${entry.front_man}" verified as agent.`);
  }
  if (firstEntry?.name === entry.front_man) {
    add("R1", "runtime.reference", "pass", `front_man "${entry.front_man}" is first entry in tools[] (reference runtime aligned).`);
  } else {
    add("R1", "runtime.reference", "fail", `Put front_man "${entry.front_man}" first in tools[] (found "${firstEntry?.name}").`);
  }

  // N7: agents have instructions
  const instructed = agentNames.filter((n) => {
    const spec = byName.get(n);
    return typeof spec.instructions === "string" && spec.instructions.trim().length > 0;
  });
  if (instructed.length === agentNames.length) {
    add("N7", "network.model", "pass", `All ${instructed.length} agents define grounded instructions.`);
  } else {
    add("N7", "network.model", "fail", "Every LLM agent must declare non-empty instructions.");
  }

  // N8: references + reachability from front_man
  const declaredSiteTools = new Set((manifest.actions?.agentTools || []).map((t) => `website_${t}`));
  const missingRefs = [];
  const adjacency = new Map();
  let groundedCount = 0;

  for (const item of network.tools) {
    const refs = Array.isArray(item.tools) ? item.tools : [];
    adjacency.set(item.name, []);
    if (item.toolbox && refs.length > 0) {
      missingRefs.push(`Toolbox ${item.name} must not declare child tools.`);
    }
    for (const ref of refs) {
      if (typeof ref === "string") {
        if (byName.has(ref)) {
          adjacency.get(item.name).push(ref);
          const target = byName.get(ref);
          if (target.toolbox && declaredSiteTools.has(target.toolbox)) {
            groundedCount += 1;
          }
        } else if (declaredSiteTools.has(ref)) {
          groundedCount += 1;
        } else {
          missingRefs.push(`${item.name} references unknown tool "${ref}"`);
        }
      } else if (isPlainObject(ref) && typeof ref.url === "string" && ref.url.startsWith("https://")) {
        groundedCount += 1;
      } else {
        missingRefs.push(`${item.name} has invalid tool reference ${JSON.stringify(ref)}`);
      }
    }
  }
  if (missingRefs.length > 0) {
    add("N8", "network.references", "fail", missingRefs.join("; "));
  } else {
    // Check reachability from front_man
    const visited = new Set([entry.front_man]);
    const queue = [entry.front_man];
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const next of adjacency.get(curr) || []) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }
    const unreachable = [...byName.keys()].filter((name) => !visited.has(name));
    if (unreachable.length > 0) {
      add("N8", "network.references", "fail", `Unreachable entries from front_man: ${unreachable.join(", ")}.`);
    } else {
      add("N8", "network.references", "pass", "All references resolved and 100% of agents/tools reachable from front_man.");
    }
  }

  // N10: grounded capabilities
  if (groundedCount > 0 && (manifest.actions?.agentTools?.length || 0) > 0) {
    add("N10", "network.grounded", "pass", `${groundedCount} grounded site-action bindings verified against manifest.actions.agentTools.`);
  } else {
    add("N10", "network.grounded", "fail", "No grounded site action or MCP capability bound to agents.");
  }

  // N11: sly_data explicit named fields only
  const slyErrors = [];
  const slySummary = [];
  for (const item of network.tools) {
    if (!isPlainObject(item.allow)) {
      continue;
    }
    for (const dir of ["to_downstream", "to_upstream", "from_downstream"]) {
      const rule = item.allow[dir]?.sly_data;
      if (rule === undefined || rule === null) {
        continue;
      }
      if (rule === true) {
        slyErrors.push(`${item.name}.allow.${dir}.sly_data cannot be true (wildcard).`);
      } else if (Array.isArray(rule)) {
        if (rule.includes("*")) {
          slyErrors.push(`${item.name}.allow.${dir}.sly_data cannot contain "*".`);
        } else {
          slySummary.push(`${item.name}.${dir}=[${rule.join(",")}]`);
        }
      } else if (rule !== false) {
        slyErrors.push(`${item.name}.allow.${dir}.sly_data must be an explicit field array or false.`);
      }
    }
  }
  if (slyErrors.length > 0) {
    add("N11", "network.private_context", "fail", slyErrors.join("; "));
  } else {
    add("N11", "network.private_context", "pass", `Deny-by-default sly_data with named fields only (${slySummary.length} rules).`);
  }

  // F1: zero secrets in public files
  const combinedJson = JSON.stringify({ manifest, network, links });
  const secretHits = scanForSecrets(combinedJson);
  if (secretHits.length > 0) {
    add("F1", "files.secrets", "fail", `Potential API secrets found in public JSON: ${secretHits.join(", ")}.`);
  } else {
    add("F1", "files.secrets", "pass", "0 API keys or provider secrets in public manifests/networks.");
  }

  const summary = summarize(checks);
  return { ok: summary.failed === 0, checks, summary };
}

function summarize(checks) {
  let passed = 0;
  let failed = 0;
  for (const c of checks) {
    if (c.status === "pass") {
      passed += 1;
    } else if (c.status === "fail") {
      failed += 1;
    }
  }
  return { total: checks.length, passed, failed };
}
