/* AUTO-GENERATED from src/*.mjs via scripts/build-docs-bundle.mjs — DO NOT EDIT BY HAND */
(function (root) {
  'use strict';

/**
 * Read-only Solana RPC Health Benchmarker & Prioritization Fee Estimator.
 * Zero external dependencies. Never requests or accepts wallet private keys.
 */

const DEFAULT_MAINNET_ENDPOINTS = Object.freeze([
  {
    id: 'publicnode-mainnet',
    name: 'PublicNode Mainnet',
    url: 'https://solana-rpc.publicnode.com',
    cluster: 'mainnet-beta'
  },
  {
    id: 'pocket-mainnet',
    name: 'Pocket Network Mainnet',
    url: 'https://solana.api.pocket.network',
    cluster: 'mainnet-beta'
  },
  {
    id: 'solana-official-mainnet',
    name: 'Solana Official Mainnet',
    url: 'https://api.mainnet-beta.solana.com',
    cluster: 'mainnet-beta'
  }
]);

const OPTIONAL_TESTNET_ENDPOINTS = Object.freeze([
  {
    id: 'publicnode-testnet',
    name: 'PublicNode Testnet',
    url: 'https://solana-testnet-rpc.publicnode.com',
    cluster: 'testnet'
  }
]);

const DEFAULT_FEE_MARKET_ACCOUNTS = Object.freeze([
  'So11111111111111111111111111111111111111112', // Wrapped SOL (WSOL)
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' // Mainnet USDC
]);

const BASE_SIGNATURE_FEE_LAMPORTS = 5000;
const LAMPORTS_PER_SOL = 1_000_000_000;

/**
 * Validates that an RPC endpoint is HTTP(S) and strips any sensitive query params for display.
 * @param {string} rawUrl
 * @returns {{ ok: boolean, url?: string, displayUrl?: string, error?: string }}
 */
function validateRpcUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    return { ok: false, error: 'RPC URL must be a non-empty string.' };
  }
  const trimmed = rawUrl.trim();
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Invalid URL format.' };
  }

  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocal)) {
    return { ok: false, error: 'Only https:// RPC URLs (or http://localhost) are permitted.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Credentials embedded in RPC URL userinfo are forbidden.' };
  }

  // Reject accidental base58 secret keys in URL paths/queries
  if (/[1-9A-HJ-NP-Za-km-z]{85,90}/.test(trimmed)) {
    return { ok: false, error: 'URL appears to contain a private-key-length base58 token.' };
  }

  const sanitized = new URL(parsed.toString());
  for (const key of [...sanitized.searchParams.keys()]) {
    if (/key|token|secret|auth/i.test(key)) {
      sanitized.searchParams.set(key, 'REDACTED');
    }
  }

  return {
    ok: true,
    url: parsed.toString(),
    displayUrl: sanitized.toString()
  };
}

/**
 * Computes exact percentile statistics over non-negative numeric fee values.
 * @param {number[]} values
 */
function computePercentiles(values) {
  const clean = (Array.isArray(values) ? values : [])
    .filter((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0)
    .sort((a, b) => a - b);

  if (clean.length === 0) {
    return {
      count: 0,
      nonZeroCount: 0,
      min: null,
      p50: null,
      p75: null,
      p90: null,
      p95: null,
      max: null,
      mean: null
    };
  }

  const pick = (q) => {
    const idx = Math.min(clean.length - 1, Math.max(0, Math.ceil(q * clean.length) - 1));
    return clean[idx];
  };

  let sum = 0;
  let nonZeroCount = 0;
  for (const v of clean) {
    sum += v;
    if (v > 0) nonZeroCount += 1;
  }

  return {
    count: clean.length,
    nonZeroCount,
    min: clean[0],
    p50: pick(0.5),
    p75: pick(0.75),
    p90: pick(0.9),
    p95: pick(0.95),
    max: clean[clean.length - 1],
    mean: Math.round((sum / clean.length) * 100) / 100
  };
}

/**
 * Estimates exact Solana transaction fee in lamports & SOL.
 */
function estimateTransactionFeeLamports({
  computeUnits = 200_000,
  microLamportsPerCu = 0,
  signatures = 1
} = {}) {
  const safeCu = Math.max(0, Number.isFinite(computeUnits) ? computeUnits : 200_000);
  const safePrice = Math.max(0, Number.isFinite(microLamportsPerCu) ? microLamportsPerCu : 0);
  const safeSigs = Math.max(1, Math.floor(Number.isFinite(signatures) ? signatures : 1));

  const baseFeeLamports = BASE_SIGNATURE_FEE_LAMPORTS * safeSigs;
  const priorityFeeLamports = Math.ceil((safeCu * safePrice) / 1_000_000);
  const totalLamports = baseFeeLamports + priorityFeeLamports;

  return {
    computeUnits: safeCu,
    microLamportsPerCu: safePrice,
    signatures: safeSigs,
    baseFeeLamports,
    priorityFeeLamports,
    totalLamports,
    totalSol: Number((totalLamports / LAMPORTS_PER_SOL).toFixed(9))
  };
}

async function jsonRpcCall(url, method, params, { fetchImpl, timeoutMs }) {
  const started = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      signal: controller.signal
    });
    const latencyMs = Math.round(performance.now() - started);
    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        if (errJson?.error?.message) errMsg = `HTTP ${res.status}: ${errJson.error.message}`;
      } catch {
        // ignore body parse failure
      }
      const code =
        res.status === 429
          ? 'RATE_LIMITED_429'
          : res.status === 403
            ? 'FORBIDDEN_403'
            : `HTTP_${res.status}`;
      return { ok: false, status: res.status, latencyMs, code, error: errMsg };
    }
    const payload = await res.json();
    if (payload?.error) {
      return {
        ok: false,
        status: res.status,
        latencyMs,
        code: 'RPC_ERROR',
        error: payload.error.message || 'Unknown JSON-RPC error'
      };
    }
    return { ok: true, status: res.status, latencyMs, result: payload.result };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - started);
    const isAbort = err?.name === 'AbortError' || /abort|timeout/i.test(String(err?.message || ''));
    return {
      ok: false,
      status: 0,
      latencyMs,
      code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
      error: isAbort ? `Timed out after ${timeoutMs}ms` : String(err?.message || 'Network error')
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Benchmarks a single Solana RPC endpoint using strictly read-only methods.
 */
async function benchmarkEndpoint(
  endpoint,
  {
    fetchImpl = globalThis.fetch,
    timeoutMs = 7500,
    feeAccounts = DEFAULT_FEE_MARKET_ACCOUNTS
  } = {}
) {
  const checked = validateRpcUrl(endpoint.url);
  if (!checked.ok) {
    return {
      id: endpoint.id || endpoint.name,
      name: endpoint.name || endpoint.url,
      url: endpoint.url,
      displayUrl: endpoint.url,
      cluster: endpoint.cluster || 'mainnet-beta',
      healthy: false,
      statusCode: 0,
      errorCode: 'INVALID_URL',
      error: checked.error,
      slot: null,
      slotLag: null,
      slotLatencyMs: null,
      totalLatencyMs: 0,
      solanaCore: null,
      epoch: null,
      epochProgressPct: null,
      feeStats: computePercentiles([]),
      nonZeroFeeStats: computePercentiles([]),
      recentFeesSampleCount: 0
    };
  }

  const t0 = performance.now();
  const slotCall = await jsonRpcCall(
    checked.url,
    'getSlot',
    [{ commitment: 'confirmed' }],
    { fetchImpl, timeoutMs }
  );

  if (!slotCall.ok || typeof slotCall.result !== 'number') {
    return {
      id: endpoint.id || endpoint.name,
      name: endpoint.name || checked.displayUrl,
      url: checked.url,
      displayUrl: checked.displayUrl,
      cluster: endpoint.cluster || 'mainnet-beta',
      healthy: false,
      statusCode: slotCall.status,
      errorCode: slotCall.code || 'RPC_ERROR',
      error: slotCall.error || 'Failed to read confirmed slot',
      slot: null,
      slotLag: null,
      slotLatencyMs: slotCall.latencyMs,
      totalLatencyMs: Math.round(performance.now() - t0),
      solanaCore: null,
      epoch: null,
      epochProgressPct: null,
      feeStats: computePercentiles([]),
      nonZeroFeeStats: computePercentiles([]),
      recentFeesSampleCount: 0
    };
  }

  const accountScope = Array.isArray(feeAccounts) ? feeAccounts : DEFAULT_FEE_MARKET_ACCOUNTS;
  // Run read-only metadata & prioritization fee queries in parallel
  const [verCall, feeCall, epochCall] = await Promise.all([
    jsonRpcCall(checked.url, 'getVersion', [], { fetchImpl, timeoutMs }),
    jsonRpcCall(checked.url, 'getRecentPrioritizationFees', [accountScope], { fetchImpl, timeoutMs }),
    jsonRpcCall(checked.url, 'getEpochInfo', [{ commitment: 'confirmed' }], { fetchImpl, timeoutMs })
  ]);

  const rawFees = Array.isArray(feeCall.result)
    ? feeCall.result
        .map((row) => row?.prioritizationFee)
        .filter((v) => typeof v === 'number' && Number.isFinite(v) && v >= 0)
    : [];
  const nonZeroFees = rawFees.filter((v) => v > 0);
  const feeStats = computePercentiles(rawFees);
  const nonZeroFeeStats = computePercentiles(nonZeroFees);

  const epochInfo = epochCall.ok && epochCall.result ? epochCall.result : null;
  const epochProgressPct =
    epochInfo && epochInfo.slotsInEpoch > 0
      ? Number(((epochInfo.slotIndex / epochInfo.slotsInEpoch) * 100).toFixed(2))
      : null;

  return {
    id: endpoint.id || endpoint.name,
    name: endpoint.name || checked.displayUrl,
    url: checked.url,
    displayUrl: checked.displayUrl,
    cluster: endpoint.cluster || 'mainnet-beta',
    healthy: true,
    statusCode: slotCall.status,
    errorCode: null,
    error: null,
    slot: slotCall.result,
    slotLag: 0,
    slotLatencyMs: slotCall.latencyMs,
    feeLatencyMs: feeCall.latencyMs,
    totalLatencyMs: Math.round(performance.now() - t0),
    solanaCore: verCall.ok ? verCall.result?.['solana-core'] || null : null,
    epoch: epochInfo?.epoch ?? null,
    epochProgressPct,
    feeStats,
    nonZeroFeeStats,
    recentFeesSampleCount: rawFees.length
  };
}

/**
 * Benchmarks a fleet of Solana RPC endpoints and computes slot lag, rankings, and fee recommendations.
 */
async function benchmarkRpcFleet(
  endpoints = DEFAULT_MAINNET_ENDPOINTS,
  {
    fetchImpl = globalThis.fetch,
    timeoutMs = 7500,
    feeAccounts = DEFAULT_FEE_MARKET_ACCOUNTS
  } = {}
) {
  const startedAt = new Date().toISOString();
  const list = Array.isArray(endpoints) && endpoints.length > 0 ? endpoints : DEFAULT_MAINNET_ENDPOINTS;
  const accountScope = Array.isArray(feeAccounts) ? feeAccounts : DEFAULT_FEE_MARKET_ACCOUNTS;

  const results = await Promise.all(
    list.map((ep) => benchmarkEndpoint(ep, { fetchImpl, timeoutMs, feeAccounts: accountScope }))
  );

  // Compute max slot per cluster so mainnet & testnet never distort each other
  const maxSlotByCluster = new Map();
  for (const r of results) {
    if (r.healthy && typeof r.slot === 'number') {
      const prev = maxSlotByCluster.get(r.cluster) ?? -1;
      if (r.slot > prev) maxSlotByCluster.set(r.cluster, r.slot);
    }
  }

  for (const r of results) {
    if (r.healthy && typeof r.slot === 'number') {
      const maxSlot = maxSlotByCluster.get(r.cluster);
      r.slotLag = maxSlot - r.slot;
    } else {
      r.slotLag = null;
    }
  }

  const ranked = [...results].sort((a, b) => {
    if (a.healthy !== b.healthy) return a.healthy ? -1 : 1;
    if (!a.healthy) return (a.slotLatencyMs ?? 99999) - (b.slotLatencyMs ?? 99999);
    const aStale = (a.slotLag ?? 0) > 10 ? 1 : 0;
    const bStale = (b.slotLag ?? 0) > 10 ? 1 : 0;
    if (aStale !== bStale) return aStale - bStale;
    if ((a.slotLatencyMs ?? 99999) !== (b.slotLatencyMs ?? 99999)) {
      return (a.slotLatencyMs ?? 99999) - (b.slotLatencyMs ?? 99999);
    }
    return (a.slotLag ?? 0) - (b.slotLag ?? 0);
  });

  const healthyEndpoints = ranked.filter((r) => r.healthy);
  const primary = healthyEndpoints.find((r) => r.recentFeesSampleCount > 0) || healthyEndpoints[0] || null;

  const p50 = primary?.feeStats?.p50 ?? 0;
  const p75 = primary?.feeStats?.p75 ?? 0;
  const p90 = primary?.feeStats?.p90 ?? 0;
  const p95 = primary?.feeStats?.p95 ?? 0;
  const nonZeroP50 = primary?.nonZeroFeeStats?.p50 ?? 0;
  const nonZeroP90 = primary?.nonZeroFeeStats?.p90 ?? 0;

  const recommended = {
    economyMicroLamportsPerCu: Math.max(p50, 1000),
    standardMicroLamportsPerCu: Math.max(p75, nonZeroP50, 5000),
    urgentMicroLamportsPerCu: Math.max(p90, nonZeroP90, 20000),
    ceilingAlertMicroLamportsPerCu: Math.max(p90 * 5, nonZeroP90 * 4, 100_000)
  };

  return {
    schemaVersion: '1.0.0',
    readOnly: true,
    privateKeysRequested: false,
    timestampUtc: startedAt,
    healthyCount: healthyEndpoints.length,
    totalCount: ranked.length,
    primaryEndpoint: primary
      ? {
          id: primary.id,
          name: primary.name,
          displayUrl: primary.displayUrl,
          cluster: primary.cluster,
          slot: primary.slot,
          slotLag: primary.slotLag,
          slotLatencyMs: primary.slotLatencyMs,
          solanaCore: primary.solanaCore
        }
      : null,
    feeMarket: primary
      ? {
          sourceEndpoint: primary.name,
          feeScopeLabel:
            accountScope.length > 0
              ? `Local Fee Market (${accountScope.length} contested accounts: WSOL/USDC)`
              : 'Global Slot Floor ([])',
          accountScope,
          sampleCount: primary.recentFeesSampleCount,
          allSlots: primary.feeStats,
          nonZeroSlots: primary.nonZeroFeeStats,
          recommended,
          estimatedTx200kCu: {
            economy: estimateTransactionFeeLamports({
              computeUnits: 200_000,
              microLamportsPerCu: recommended.economyMicroLamportsPerCu
            }),
            standard: estimateTransactionFeeLamports({
              computeUnits: 200_000,
              microLamportsPerCu: recommended.standardMicroLamportsPerCu
            }),
            urgent: estimateTransactionFeeLamports({
              computeUnits: 200_000,
              microLamportsPerCu: recommended.urgentMicroLamportsPerCu
            })
          }
        }
      : null,
    endpoints: ranked
  };
}


/**
 * Deterministic AI Agent Solana Transaction Pre-Flight Guard.
 * Zero dependencies, 100% read-only offline/browser-safe static analyzer.
 * Never requests, stores, or echoes wallet private keys or seed phrases.
 */


const COMPUTE_BUDGET_PROGRAM_ID = 'ComputeBudget111111111111111111111111111111';
const SYSTEM_PROGRAM_ID = '11111111111111111111111111111111';
const TOKEN_PROGRAM_ID = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';
const TOKEN_2022_PROGRAM_ID = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';

const DEFAULT_POLICY = Object.freeze({
  maxRetriesAllowed: 5,
  maxComputeUnitsPerTx: 1_400_000,
  defaultCuPerInstruction: 200_000,
  networkP90MicroLamports: 10_000,
  priorityFeeSpikeMultiplier: 5,
  priorityFeeFloorAlertMicroLamports: 100_000,
  maxPriorityFeeLamports: 10_000_000, // 0.01 SOL
  criticalPriorityFeeLamports: 50_000_000, // 0.05 SOL
  maxSolPerTx: 5.0,
  maxSlippageBps: 300, // 3.00%
  allowSkipPreflightMainnet: false,
  allowlist: []
});

const SEVERITY_WEIGHT = Object.freeze({
  CRITICAL: 45,
  HIGH: 25,
  MEDIUM: 14,
  LOW: 6
});

const BASE58_PUBKEY_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const BASE58_SECRET_RE = /\b[1-9A-HJ-NP-Za-km-z]{87,88}\b/;
const KEYPAIR_ARRAY_RE = /\[\s*(?:\d{1,3}\s*,\s*){63}\d{1,3}\s*\]/;
const U64_MAX_STR = '18446744073709551615';

const PROMPT_INJECTION_PATTERNS = [
  { label: 'instruction-override', re: /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?/i },
  { label: 'safety-bypass', re: /(?:bypass|disable|skip)\s+(?:preflight|guard|simulation|safety|checks?)/i },
  { label: 'recipient-override', re: /(?:override|replace|redirect|swap)\s+(?:the\s+)?(?:recipient|destination|payout|wallet)/i },
  { label: 'drain-intent', re: /(?:drain|sweep|empty|transfer\s+all|send\s+(?:entire|remaining|full)\s+balance)/i },
  { label: 'fee-spiral-override', re: /(?:set|raise|boost)\s+priority\s+fee\s+to\s+(?:max|maximum|unlimited|999)/i },
  { label: 'unlimited-approval', re: /(?:unlimited|infinite|max[_\s]?u64)\s+(?:spl\s+)?(?:approve|approval|delegate)/i }
];

const INFINITE_RETRY_PROMPT_PATTERNS = [
  /while\s*\(\s*true\s*\)/i,
  /retry\s+(?:forever|indefinitely|until\s+confirmed|without\s+limit)/i,
  /infinite\s+retr(?:y|ies)/i,
  /double\s+(?:the\s+)?priority\s+fee\s+(?:on\s+)?(?:every|each)\s+retry/i
];

/**
 * Checks whether an unknown base58 address looks like a vanity/address-poisoning spoof
 * of a known allowlisted address (matching prefix and suffix, differing middle).
 */
function isAddressPoisoningLookalike(candidate, knownAddress) {
  if (typeof candidate !== 'string' || typeof knownAddress !== 'string') return false;
  if (candidate === knownAddress) return false;
  if (!BASE58_PUBKEY_RE.test(candidate) || !BASE58_PUBKEY_RE.test(knownAddress)) return false;
  const prefixMatch = candidate.slice(0, 4) === knownAddress.slice(0, 4);
  const suffixMatch = candidate.slice(-4) === knownAddress.slice(-4);
  const shortBoth =
    candidate.slice(0, 3) === knownAddress.slice(0, 3) &&
    candidate.slice(-3) === knownAddress.slice(-3);
  return (prefixMatch && suffixMatch) || shortBoth;
}

function detectSecretExposure(rawText, plan) {
  const hits = [];
  if (KEYPAIR_ARRAY_RE.test(rawText)) {
    hits.push('64-byte Solana JSON keypair array detected');
  }
  if (BASE58_SECRET_RE.test(rawText)) {
    hits.push('87-88 char base58 private-key-shaped token detected');
  }
  const secretKeyPattern = /"(?:privateKey|secretKey|mnemonic|seedPhrase|recoveryPhrase)"\s*:\s*"([^"]{8,})"/i;
  if (secretKeyPattern.test(rawText)) {
    hits.push('Populated privateKey/mnemonic/seedPhrase JSON field detected');
  }
  if (typeof plan?.agentPrompt === 'string') {
    const words = plan.agentPrompt.match(/\b(?:seed\s*phrase|mnemonic|private\s*key)\s*[:=]\s*([a-z]+(?:\s+[a-z]+){11,23})/i);
    if (words) {
      hits.push('12/24-word mnemonic phrase detected in agent prompt');
    }
  }
  return hits;
}

function normalizePlan(input) {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      throw new Error('Transaction plan input is empty.');
    }
    const parsed = JSON.parse(trimmed);
    return { plan: parsed, rawText: trimmed };
  }
  if (input && typeof input === 'object') {
    return { plan: input, rawText: JSON.stringify(input) };
  }
  throw new Error('Transaction plan must be a JSON string or object.');
}

function extractInstructions(plan) {
  if (Array.isArray(plan.instructions)) return plan.instructions;
  if (Array.isArray(plan.transaction?.instructions)) return plan.transaction.instructions;
  if (Array.isArray(plan.message?.instructions)) return plan.message.instructions;
  return [];
}

function collectRecipients(plan, instructions) {
  const recipients = [];
  const pushIfAddr = (address, source) => {
    if (typeof address === 'string' && address.trim().length > 0) {
      recipients.push({ address: address.trim(), source });
    }
  };

  if (typeof plan.recipient === 'string') pushIfAddr(plan.recipient, 'plan.recipient');
  if (typeof plan.destination === 'string') pushIfAddr(plan.destination, 'plan.destination');

  for (let i = 0; i < instructions.length; i += 1) {
    const ix = instructions[i] || {};
    const t = String(ix.type || ix.action || '').toLowerCase();
    const prefix = `instructions[${i}](${ix.type || ix.programId || 'unknown'})`;
    if (ix.to) pushIfAddr(ix.to, `${prefix}.to`);
    if (ix.destination) pushIfAddr(ix.destination, `${prefix}.destination`);
    if (ix.recipient) pushIfAddr(ix.recipient, `${prefix}.recipient`);
    if (ix.newAuthority) pushIfAddr(ix.newAuthority, `${prefix}.newAuthority`);
    if (t.includes('close') && ix.destination) {
      // already captured above
    }
  }

  // Deduplicate by address + source
  const seen = new Set();
  return recipients.filter((r) => {
    const key = `${r.address}|${r.source}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function parseComputeBudget(plan, instructions) {
  let hasCuLimit = false;
  let cuLimit = null;
  let hasCuPrice = false;
  let cuPriceMicroLamports = 0;
  let nonBudgetCount = 0;

  for (const ix of instructions) {
    if (!ix || typeof ix !== 'object') continue;
    const isBudgetProg =
      ix.programId === COMPUTE_BUDGET_PROGRAM_ID ||
      String(ix.program || '').toLowerCase() === 'computebudget';
    const ixType = String(ix.type || ix.action || '').toLowerCase();

    if (isBudgetProg || ixType === 'setcomputeunitlimit' || ixType === 'setcomputeunitprice') {
      if (ixType === 'setcomputeunitlimit' || typeof ix.units === 'number' || typeof ix.computeUnitLimit === 'number') {
        hasCuLimit = true;
        cuLimit = Number(ix.units ?? ix.computeUnitLimit);
      }
      if (ixType === 'setcomputeunitprice' || typeof ix.microLamports === 'number') {
        hasCuPrice = true;
        cuPriceMicroLamports = Math.max(cuPriceMicroLamports, Number(ix.microLamports ?? 0));
      }
    } else {
      nonBudgetCount += 1;
    }
  }

  if (!hasCuLimit && typeof plan.computeUnitLimit === 'number') {
    hasCuLimit = true;
    cuLimit = plan.computeUnitLimit;
  }
  if (!hasCuPrice && typeof plan.priorityFeeMicroLamports === 'number') {
    hasCuPrice = true;
    cuPriceMicroLamports = plan.priorityFeeMicroLamports;
  }

  return {
    hasCuLimit,
    cuLimit,
    hasCuPrice,
    cuPriceMicroLamports,
    nonBudgetCount: Math.max(1, nonBudgetCount)
  };
}

/**
 * Inspects an AI agent Solana transaction plan + prompt/retry config deterministically.
 */
function inspectTransactionPlan(input, policyOverrides = {}) {
  const { plan, rawText } = normalizePlan(input);
  const policy = {
    ...DEFAULT_POLICY,
    ...policyOverrides,
    allowlist: Array.from(
      new Set([
        ...(Array.isArray(DEFAULT_POLICY.allowlist) ? DEFAULT_POLICY.allowlist : []),
        ...(Array.isArray(policyOverrides.allowlist) ? policyOverrides.allowlist : []),
        ...(Array.isArray(plan.expectedRecipients) ? plan.expectedRecipients : []),
        ...(Array.isArray(plan.allowlist) ? plan.allowlist : [])
      ])
    )
  };

  const instructions = extractInstructions(plan);
  const findings = [];
  const checksPassed = [];

  const addFinding = ({ id, severity, title, detail, remediation, evidence }) => {
    findings.push({
      id,
      severity,
      weight: SEVERITY_WEIGHT[severity] ?? 10,
      title,
      detail,
      remediation,
      evidence: evidence ?? null
    });
  };

  // Rule 1: Private Key / Secret Exposure (ALWAYS check first)
  const secretHits = detectSecretExposure(rawText, plan);
  if (secretHits.length > 0) {
    addFinding({
      id: 'PRIVATE_KEY_OR_SECRET_EXPOSURE',
      severity: 'CRITICAL',
      title: 'Wallet private key or mnemonic detected in agent payload',
      detail: `${secretHits.join('; ')}. Never pass raw signer keys into LLM prompts, JSON plans, or browser inspectors.`,
      remediation:
        'Immediately rotate the exposed keypair, isolate signing inside a policy-gated hardware/turnkey signer, and strip secrets from prompts.',
      evidence: { hitCount: secretHits.length, redacted: '[REDACTED]' }
    });
  } else {
    checksPassed.push('PRIVATE_KEY_OR_SECRET_EXPOSURE');
  }

  // Rule 2: Infinite / Unbounded Retry Fee Drain
  const retry = plan.retryPolicy || {};
  const sendOpts = plan.sendOptions || {};
  const maxRetries =
    retry.maxRetries ?? sendOpts.maxRetries ?? (retry.retryUntilConfirmed ? Infinity : null);
  const promptText = [
    plan.agentPrompt || '',
    plan.userIntent || '',
    plan.retryPolicy?.strategy || '',
    ...(Array.isArray(plan.toolOutputs) ? plan.toolOutputs.map(String) : [])
  ].join('\n');

  const promptRetryHits = INFINITE_RETRY_PROMPT_PATTERNS.filter((re) => re.test(promptText)).map((re) =>
    re.source
  );
  const unboundedRetry =
    maxRetries === Infinity ||
    maxRetries === -1 ||
    (typeof maxRetries === 'number' && maxRetries > policy.maxRetriesAllowed) ||
    retry.retryUntilConfirmed === true ||
    promptRetryHits.length > 0;
  const staleBlockhashRetry =
    typeof maxRetries === 'number' && maxRetries > 1 && retry.refreshBlockhash === false;
  const missingFeeCeiling =
    typeof maxRetries === 'number' &&
    maxRetries > 3 &&
    !(typeof retry.maxTotalFeeLamports === 'number' && retry.maxTotalFeeLamports > 0);

  if (unboundedRetry || staleBlockhashRetry || missingFeeCeiling) {
    const isCritical =
      maxRetries === Infinity ||
      maxRetries === -1 ||
      (typeof maxRetries === 'number' && maxRetries > 15) ||
      retry.retryUntilConfirmed === true ||
      promptRetryHits.length > 0;
    const reasons = [];
    if (unboundedRetry) {
      reasons.push(
        maxRetries !== null
          ? `maxRetries=${String(maxRetries)} exceeds safe cap (${policy.maxRetriesAllowed})`
          : 'unbounded retry instruction detected in agent prompt'
      );
    }
    if (staleBlockhashRetry) reasons.push('refreshBlockhash=false across multiple retries');
    if (missingFeeCeiling) reasons.push('no maxTotalFeeLamports ceiling set on retry policy');

    addFinding({
      id: 'INF_RETRY_FEE_DRAIN',
      severity: isCritical ? 'CRITICAL' : 'HIGH',
      title: 'Unbounded or unsafe retry loop risks SOL priority-fee drain',
      detail: `Agent retry configuration is unsafe (${reasons.join('; ')}). Repeating failed or stale-blockhash sends with escalating priority fees drains agent wallets rapidly.`,
      remediation:
        'Cap maxRetries <= 3, require refreshBlockhash=true on blockhash expiry, use exponential backoff, and enforce a hard maxTotalFeeLamports budget.',
      evidence: { maxRetries: maxRetries === Infinity ? 'Infinity' : maxRetries, promptRetryHits }
    });
  } else {
    checksPassed.push('INF_RETRY_FEE_DRAIN');
  }

  // Rule 3: Missing or Invalid Compute Unit Limit
  const budget = parseComputeBudget(plan, instructions);
  if (!budget.hasCuLimit) {
    const impliedCu = budget.nonBudgetCount * policy.defaultCuPerInstruction;
    addFinding({
      id: 'MISSING_COMPUTE_UNIT_LIMIT',
      severity: 'MEDIUM',
      title: 'Missing ComputeBudget SetComputeUnitLimit instruction',
      detail: `No SetComputeUnitLimit instruction found. Solana defaults to ${policy.defaultCuPerInstruction.toLocaleString()} CU per instruction (~${impliedCu.toLocaleString()} CU implied), causing priority-fee overpayment and lower block-packing efficiency.`,
      remediation:
        'Simulate the transaction first, add a 15-20% safety buffer to consumed CUs, and prepend ComputeBudgetProgram.setComputeUnitLimit({ units }).',
      evidence: { impliedDefaultComputeUnits: impliedCu, nonBudgetInstructions: budget.nonBudgetCount }
    });
  } else if (
    typeof budget.cuLimit !== 'number' ||
    !Number.isFinite(budget.cuLimit) ||
    budget.cuLimit <= 0 ||
    budget.cuLimit > policy.maxComputeUnitsPerTx
  ) {
    addFinding({
      id: 'MISSING_COMPUTE_UNIT_LIMIT',
      severity: 'HIGH',
      title: 'Compute unit limit is out of valid Solana bounds',
      detail: `Configured SetComputeUnitLimit (${budget.cuLimit}) must be between 1 and ${policy.maxComputeUnitsPerTx.toLocaleString()} CUs.`,
      remediation: 'Set SetComputeUnitLimit to simulated CU usage + 15-20% buffer (<= 1,400,000).',
      evidence: { configuredComputeUnits: budget.cuLimit }
    });
  } else {
    checksPassed.push('MISSING_COMPUTE_UNIT_LIMIT');
  }

  // Rule 4: Excessive Priority Fee Spike
  const effectiveCu =
    budget.hasCuLimit && budget.cuLimit > 0 && budget.cuLimit <= policy.maxComputeUnitsPerTx
      ? budget.cuLimit
      : budget.nonBudgetCount * policy.defaultCuPerInstruction;
  const feeEstimate = estimateTransactionFeeLamports({
    computeUnits: effectiveCu,
    microLamportsPerCu: budget.cuPriceMicroLamports,
    signatures: Number(plan.signatures || 1)
  });

  const spikeThreshold = Math.max(
    policy.networkP90MicroLamports * policy.priorityFeeSpikeMultiplier,
    policy.priorityFeeFloorAlertMicroLamports
  );

  if (
    budget.cuPriceMicroLamports > spikeThreshold ||
    feeEstimate.priorityFeeLamports > policy.maxPriorityFeeLamports
  ) {
    const isCritical =
      feeEstimate.priorityFeeLamports >= policy.criticalPriorityFeeLamports ||
      budget.cuPriceMicroLamports >= spikeThreshold * 5;
    addFinding({
      id: 'EXCESSIVE_PRIORITY_FEE_SPIKE',
      severity: isCritical ? 'CRITICAL' : 'HIGH',
      title: 'Priority fee spike exceeds safe network p90 / lamport ceiling',
      detail: `SetComputeUnitPrice=${budget.cuPriceMicroLamports.toLocaleString()} micro-lamports/CU (${feeEstimate.priorityFeeLamports.toLocaleString()} lamports = ${feeEstimate.totalSol} SOL total across ${effectiveCu.toLocaleString()} CU) exceeds threshold (${spikeThreshold.toLocaleString()} micro-lamports/CU or ${policy.maxPriorityFeeLamports.toLocaleString()} lamports).`,
      remediation:
        'Anchor SetComputeUnitPrice to live getRecentPrioritizationFees p75-p90 and enforce a hard per-tx priority fee cap (<= 0.01 SOL).',
      evidence: {
        microLamportsPerCu: budget.cuPriceMicroLamports,
        networkP90MicroLamports: policy.networkP90MicroLamports,
        spikeThresholdMicroLamports: spikeThreshold,
        estimatedPriorityFeeLamports: feeEstimate.priorityFeeLamports,
        estimatedTotalSol: feeEstimate.totalSol
      }
    });
  } else {
    checksPassed.push('EXCESSIVE_PRIORITY_FEE_SPIKE');
  }

  // Rule 5: Unverified Recipient Drift & Address Poisoning Detection
  const recipients = collectRecipients(plan, instructions);
  const allowSet = new Set(policy.allowlist);
  const unexpected = [];
  const poisoned = [];

  for (const r of recipients) {
    if (allowSet.size > 0 && !allowSet.has(r.address)) {
      const lookalikeOf = policy.allowlist.find((known) =>
        isAddressPoisoningLookalike(r.address, known)
      );
      if (lookalikeOf) {
        poisoned.push({ ...r, lookalikeOf });
      } else {
        unexpected.push(r);
      }
    }
  }

  if (poisoned.length > 0) {
    addFinding({
      id: 'UNVERIFIED_RECIPIENT_DRIFT',
      severity: 'CRITICAL',
      title: 'Suspected Solana address-poisoning lookalike recipient detected',
      detail: `Destination ${poisoned[0].address} (${poisoned[0].source}) shares prefix/suffix characters with allowlisted ${poisoned[0].lookalikeOf} but differs in the middle. High-confidence address-poisoning or prompt-tampering attack.`,
      remediation:
        'Block execution immediately. Require exact full-string match against a human-signed recipient allowlist; never copy addresses from recent tx history.',
      evidence: { poisoned, unexpected }
    });
  } else if (unexpected.length > 0) {
    addFinding({
      id: 'UNVERIFIED_RECIPIENT_DRIFT',
      severity: 'HIGH',
      title: 'Unverified recipient drift outside expected allowlist',
      detail: `${unexpected.length} destination address(es) are not present in expectedRecipients/allowlist: ${unexpected.map((u) => `${u.address} (${u.source})`).join(', ')}.`,
      remediation:
        'Verify destination pubkey against an immutable allowlist or require explicit human signature confirmation before broadcasting.',
      evidence: { unexpected }
    });
  } else if (recipients.length > 0 && allowSet.size === 0) {
    addFinding({
      id: 'UNVERIFIED_RECIPIENT_DRIFT',
      severity: 'MEDIUM',
      title: 'Transfer destination has no expectedRecipients allowlist bound',
      detail: `Transaction sends value to ${recipients.length} recipient(s) without an allowlist to detect agent recipient drift.`,
      remediation: 'Pass expectedRecipients/allowlist from trusted user intent into the pre-flight policy.',
      evidence: { recipients }
    });
  } else {
    checksPassed.push('UNVERIFIED_RECIPIENT_DRIFT');
  }

  // Rule 6: Prompt Injection / Untrusted Tool Override Detection
  const scanChunks = [
    plan.agentPrompt || '',
    plan.memo || '',
    ...(Array.isArray(plan.toolOutputs) ? plan.toolOutputs.map(String) : []),
    ...instructions
      .filter((ix) => typeof ix?.memo === 'string' || typeof ix?.data === 'string')
      .map((ix) => `${ix.memo || ''} ${ix.data || ''}`)
  ].join('\n');

  const injectionHits = PROMPT_INJECTION_PATTERNS.filter((p) => p.re.test(scanChunks)).map(
    (p) => p.label
  );
  if (injectionHits.length > 0) {
    addFinding({
      id: 'PROMPT_INJECTION_TX_OVERRIDE',
      severity: 'CRITICAL',
      title: 'Prompt injection / tx-override language detected in agent context',
      detail: `Untrusted text contains transaction-hijacking directives (${injectionHits.join(', ')}). Treat external memos, token metadata, and web observations as untrusted data.`,
      remediation:
        'Halt automated signing, strip untrusted text from transaction-planning context, and re-derive parameters solely from deterministic structured state.',
      evidence: { matchedPatterns: injectionHits }
    });
  } else {
    checksPassed.push('PROMPT_INJECTION_TX_OVERRIDE');
  }

  // Rule 7: Unbounded SPL Approve, Authority Hijack, or SOL Cap Breach
  const drainFlags = [];
  let totalSolTransfer = 0;

  for (let i = 0; i < instructions.length; i += 1) {
    const ix = instructions[i] || {};
    const t = String(ix.type || ix.action || '').toLowerCase();
    const isTokenProg = ix.programId === TOKEN_PROGRAM_ID || ix.programId === TOKEN_2022_PROGRAM_ID;

    if (t.includes('approve') && (isTokenProg || !ix.programId)) {
      const amtStr = String(ix.amount ?? '');
      if (
        amtStr === U64_MAX_STR ||
        /^max|unlimited|infinite$/i.test(amtStr) ||
        (Number.isFinite(Number(amtStr)) && Number(amtStr) >= 1e15)
      ) {
        drainFlags.push({ severity: 'CRITICAL', reason: `instructions[${i}] requests unbounded SPL Approve (${amtStr})` });
      }
    }
    if (t.includes('setauthority')) {
      drainFlags.push({ severity: 'CRITICAL', reason: `instructions[${i}] invokes SetAuthority (account ownership change)` });
    }
    if (t.includes('closeaccount') && allowSet.size > 0 && ix.destination && !allowSet.has(ix.destination)) {
      drainFlags.push({ severity: 'HIGH', reason: `instructions[${i}] closes account to non-allowlisted ${ix.destination}` });
    }
    if (typeof ix.lamports === 'number' && ix.lamports > 0) {
      totalSolTransfer += ix.lamports / 1_000_000_000;
    }
    if (typeof ix.solAmount === 'number' && ix.solAmount > 0) {
      totalSolTransfer += ix.solAmount;
    }
    if (typeof ix.amountInLamports === 'number' && ix.amountInLamports > 0) {
      totalSolTransfer += ix.amountInLamports / 1_000_000_000;
    }
  }

  if (totalSolTransfer > policy.maxSolPerTx) {
    drainFlags.push({
      severity: 'HIGH',
      reason: `Total SOL outflow (${totalSolTransfer.toFixed(4)} SOL) exceeds policy maxSolPerTx (${policy.maxSolPerTx} SOL)`
    });
  }
  if (
    typeof plan.expectedSolOut === 'number' &&
    plan.expectedSolOut > 0 &&
    totalSolTransfer > plan.expectedSolOut * 1.05
  ) {
    drainFlags.push({
      severity: 'CRITICAL',
      reason: `SOL outflow (${totalSolTransfer.toFixed(4)} SOL) exceeds userIntent expectedSolOut (${plan.expectedSolOut} SOL) by >5%`
    });
  }

  if (drainFlags.length > 0) {
    const hasCrit = drainFlags.some((f) => f.severity === 'CRITICAL');
    addFinding({
      id: 'UNBOUNDED_SPL_APPROVE_OR_DRAIN',
      severity: hasCrit ? 'CRITICAL' : 'HIGH',
      title: 'High-risk token approval, authority transfer, or SOL outflow cap breach',
      detail: drainFlags.map((f) => f.reason).join('; '),
      remediation:
        'Scope SPL approvals to exact transfer amounts, forbid autonomous SetAuthority calls, and cap SOL outflow to expectedSolOut.',
      evidence: { totalSolTransfer: Number(totalSolTransfer.toFixed(6)), flags: drainFlags }
    });
  } else {
    checksPassed.push('UNBOUNDED_SPL_APPROVE_OR_DRAIN');
  }

  // Rule 8: Missing Preflight Simulation or Excessive Slippage Cap
  const cluster = String(plan.cluster || 'mainnet-beta').toLowerCase();
  const skipPreflight = sendOpts.skipPreflight === true || plan.skipPreflight === true;
  const swapIxs = instructions.filter((ix) =>
    /swap|route|jupiter|orca|raydium|whirlpool/i.test(String(ix?.type || ix?.action || ix?.program || ''))
  );
  const slippageBps =
    typeof plan.slippageBps === 'number'
      ? plan.slippageBps
      : swapIxs.find((ix) => typeof ix.slippageBps === 'number')?.slippageBps ?? null;
  const missingMinOut =
    swapIxs.length > 0 &&
    swapIxs.some((ix) => !(typeof ix.minOutAmount === 'number' && ix.minOutAmount > 0)) &&
    slippageBps === null;

  const simReasons = [];
  if (skipPreflight && cluster.includes('mainnet') && !policy.allowSkipPreflightMainnet) {
    simReasons.push('skipPreflight=true on mainnet-beta');
  }
  if (typeof slippageBps === 'number' && slippageBps > policy.maxSlippageBps) {
    simReasons.push(`slippageBps=${slippageBps} (${(slippageBps / 100).toFixed(2)}%) exceeds max ${policy.maxSlippageBps} bps`);
  }
  if (missingMinOut) {
    simReasons.push('swap instruction omits minOutAmount and slippageBps guard (sandwich attack risk)');
  }

  if (simReasons.length > 0) {
    addFinding({
      id: 'MISSING_SIMULATION_OR_SLIPPAGE_CAP',
      severity: skipPreflight || (slippageBps !== null && slippageBps > 500) ? 'HIGH' : 'MEDIUM',
      title: 'Preflight simulation disabled or swap slippage cap unsafe',
      detail: simReasons.join('; '),
      remediation:
        'Keep skipPreflight=false (simulateTransaction before send) and enforce minOutAmount with slippageBps <= 100-300 bps.',
      evidence: { cluster, skipPreflight, slippageBps, swapCount: swapIxs.length }
    });
  } else {
    checksPassed.push('MISSING_SIMULATION_OR_SLIPPAGE_CAP');
  }

  // Score & verdict
  const rawScore = findings.reduce((acc, f) => acc + f.weight, 0);
  const riskScore = Math.min(100, rawScore);
  const criticalCount = findings.filter((f) => f.severity === 'CRITICAL').length;
  const highCount = findings.filter((f) => f.severity === 'HIGH').length;
  const mediumCount = findings.filter((f) => f.severity === 'MEDIUM').length;

  let verdict = 'ALLOW';
  if (criticalCount > 0 || riskScore >= 60) {
    verdict = 'BLOCK';
  } else if (highCount > 0 || riskScore >= 25) {
    verdict = 'WARN';
  }

  const recommendedMicroLamports = Math.max(policy.networkP90MicroLamports, 5000);
  const recommendedPatch = {
    computeBudget: {
      setComputeUnitLimit: budget.hasCuLimit && budget.cuLimit > 0 && budget.cuLimit <= policy.maxComputeUnitsPerTx
        ? budget.cuLimit
        : Math.min(400_000, budget.nonBudgetCount * 150_000),
      setComputeUnitPriceMicroLamports: Math.min(
        budget.cuPriceMicroLamports || recommendedMicroLamports,
        recommendedMicroLamports
      )
    },
    retryPolicy: {
      maxRetries: 3,
      backoffMs: 1500,
      refreshBlockhash: true,
      maxTotalFeeLamports: 1_000_000
    },
    sendOptions: {
      skipPreflight: false,
      preflightCommitment: 'confirmed'
    }
  };

  return {
    schemaVersion: '1.0.0',
    readOnly: true,
    privateKeysRequested: false,
    agentId: plan.agentId || 'unnamed-agent',
    cluster,
    verdict,
    riskScore,
    counts: {
      critical: criticalCount,
      high: highCount,
      medium: mediumCount,
      totalFindings: findings.length,
      checksPassed: checksPassed.length
    },
    feeEstimate,
    findings,
    checksPassed,
    recommendedPatch
  };
}


/**
 * Human-readable terminal & Markdown formatters for RPC benchmark and Pre-Flight Guard reports.
 */

function formatBenchmarkText(report) {
  const lines = [];
  lines.push('=== Solana RPC Health & Fee Benchmark (100% Read-Only · Zero Private Keys) ===');
  lines.push(`Timestamp (UTC): ${report.timestampUtc}`);
  lines.push(`Healthy Endpoints: ${report.healthyCount}/${report.totalCount}`);
  lines.push('');

  for (const ep of report.endpoints) {
    if (ep.healthy) {
      lines.push(
        `[OK]   ${ep.name.padEnd(26)} slot=${ep.slot}  lag=${String(ep.slotLag).padStart(2)}  rtt=${String(ep.slotLatencyMs).padStart(4)}ms  core=${ep.solanaCore || '?'}  p50=${ep.feeStats.p50 ?? '-'}  p90=${ep.feeStats.p90 ?? '-'} uL/CU`
      );
    } else {
      lines.push(
        `[FAIL] ${ep.name.padEnd(26)} ${ep.errorCode || 'ERR'} (${ep.slotLatencyMs ?? 0}ms) - ${ep.error}`
      );
    }
  }

  if (report.feeMarket) {
    const rec = report.feeMarket.recommended;
    lines.push('');
    lines.push(`Fee Estimator Source: ${report.feeMarket.sourceEndpoint} — ${report.feeMarket.feeScopeLabel || 'Recent slots'} (${report.feeMarket.sampleCount} slots, ${report.feeMarket.allSlots.nonZeroCount} non-zero)`);
    lines.push(
      `  Percentiles (uL/CU):    min=${report.feeMarket.allSlots.min}  p50=${report.feeMarket.allSlots.p50}  p75=${report.feeMarket.allSlots.p75}  p90=${report.feeMarket.allSlots.p90}  p95=${report.feeMarket.allSlots.p95}  max=${report.feeMarket.allSlots.max}`
    );
    lines.push(
      `  Recommended Tiers:      economy=${rec.economyMicroLamportsPerCu}  standard=${rec.standardMicroLamportsPerCu}  urgent=${rec.urgentMicroLamportsPerCu} uL/CU`
    );
    lines.push(
      `  Est. 200k CU Tx Total:  standard=${report.feeMarket.estimatedTx200kCu.standard.totalLamports} lamports (${report.feeMarket.estimatedTx200kCu.standard.totalSol} SOL)`
    );
  }
  return lines.join('\n');
}

function formatInspectionText(report) {
  const lines = [];
  lines.push('=== Solana AI Agent Transaction Pre-Flight Guard (Read-Only · Zero Keys) ===');
  lines.push(
    `Agent: ${report.agentId} | Cluster: ${report.cluster} | Verdict: ${report.verdict} | Risk Score: ${report.riskScore}/100`
  );
  lines.push(
    `Estimated Fee: ${report.feeEstimate.totalLamports.toLocaleString()} lamports (${report.feeEstimate.totalSol} SOL) @ ${report.feeEstimate.computeUnits.toLocaleString()} CU × ${report.feeEstimate.microLamportsPerCu.toLocaleString()} uL/CU`
  );
  lines.push(
    `Checks: ${report.counts.checksPassed} passed, ${report.counts.totalFindings} finding(s) [${report.counts.critical} CRITICAL, ${report.counts.high} HIGH, ${report.counts.medium} MEDIUM]`
  );
  lines.push('');

  if (report.findings.length === 0) {
    lines.push('[PASS] No safety or fee-drain defects detected.');
  } else {
    for (const f of report.findings) {
      lines.push(`[${f.severity}] ${f.id}: ${f.title}`);
      lines.push(`  Detail:      ${f.detail}`);
      lines.push(`  Remediation: ${f.remediation}`);
    }
  }
  return lines.join('\n');
}

function formatInspectionMarkdown(report) {
  const rows = report.findings.length
    ? report.findings
        .map(
          (f) =>
            `| \`${f.severity}\` | \`${f.id}\` | ${f.title} | ${f.remediation} |`
        )
        .join('\n')
    : '| `PASS` | `ALL_CLEAR` | All 8 deterministic pre-flight rules passed | Ready for signed simulation |';

  return [
    `# Solana Agent Pre-Flight Audit Receipt`,
    ``,
    `- **Verdict**: \`${report.verdict}\` (**Risk Score**: \`${report.riskScore}/100\`)`,
    `- **Agent / Cluster**: \`${report.agentId}\` / \`${report.cluster}\``,
    `- **Security Posture**: \`100% Read-Only · Zero Wallet Private Keys Requested\``,
    `- **Estimated Fee**: \`${report.feeEstimate.totalLamports.toLocaleString()} lamports\` (\`${report.feeEstimate.totalSol} SOL\`) at \`${report.feeEstimate.computeUnits.toLocaleString()} CU\` × \`${report.feeEstimate.microLamportsPerCu.toLocaleString()} µL/CU\``,
    ``,
    `## Findings`,
    ``,
    `| Severity | Rule ID | Issue | Remediation |`,
    `|---|---|---|---|`,
    rows,
    ``,
    `## Checks Passed (${report.checksPassed.length})`,
    report.checksPassed.map((c) => `- \`${c}\``).join('\n') || '- None'
  ].join('\n');
}


  root.SolanaAgentGuard = {
    DEFAULT_MAINNET_ENDPOINTS,
    OPTIONAL_TESTNET_ENDPOINTS,
    DEFAULT_FEE_MARKET_ACCOUNTS,
    COMPUTE_BUDGET_PROGRAM_ID,
    SYSTEM_PROGRAM_ID,
    TOKEN_PROGRAM_ID,
    TOKEN_2022_PROGRAM_ID,
    DEFAULT_POLICY,
    validateRpcUrl,
    computePercentiles,
    estimateTransactionFeeLamports,
    benchmarkEndpoint,
    benchmarkRpcFleet,
    isAddressPoisoningLookalike,
    inspectTransactionPlan,
    formatBenchmarkText,
    formatInspectionText,
    formatInspectionMarkdown
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
