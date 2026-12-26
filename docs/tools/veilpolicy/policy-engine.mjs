/**
 * VeilPolicy — NEAR Confidential Intents Agent Policy Compiler & Action Firewall
 * Implements the exact Policy schema & enforcement semantics from:
 *   https://api.agentsonintents.com/openapi.json (v1.11.0, outlayer.near)
 *   https://docs.near-intents.org/integration/agent-api/policies-and-limits
 */
import { computePolicyHashSync as computePolicyHash } from './crypto-browser.mjs';

export const ALLOWED_ACTIONS = Object.freeze(['swap', 'transfer', 'withdraw', 'limit_order']);
export const ALLOWED_DAYS = Object.freeze(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']);
export const ALLOWED_DEST_MODES = Object.freeze(['any', 'only', 'except']);
export const ALLOWED_SCHED_MODES = Object.freeze(['only', 'except']);

const ATOMIC_RE = /^[0-9]{1,78}$/;
const USD_RE = /^(0|[1-9][0-9]{0,8})(\.[0-9]{1,2})?$/;
const CHAIN_RE = /^[a-z][a-z0-9_-]{0,63}$/;
const HHMM_START_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const HHMM_END_RE = /^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/;
const MAX_TIMELOCK_MS = 2592000000; // 30 days per OpenAPI v1.11.0

export const BSC_ASSETS = Object.freeze({
  USDT: {
    symbol: 'USDT',
    name: 'Tether USD (BNB Smart Chain)',
    asset_id: 'nep141:bnb-0x55d398326f99059ff775485246999027b3197955.omdep.near',
    decimals: 18,
    blockchain: 'bsc',
    default_price: 0.999275
  },
  USDC: {
    symbol: 'USDC',
    name: 'USD Coin (BNB Smart Chain)',
    asset_id: 'nep141:bnb-0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d.omdep.near',
    decimals: 18,
    blockchain: 'bsc',
    default_price: 0.999652
  },
  BNB: {
    symbol: 'BNB',
    name: 'BNB Native (BNB Smart Chain)',
    asset_id: 'nep141:bnb.omdep.near',
    decimals: 18,
    blockchain: 'bsc',
    default_price: 466.51
  },
  USDY: {
    symbol: 'USDY',
    name: 'Ondo US Dollar Yield (BNB Smart Chain)',
    asset_id: 'nep141:bnb-0x608593d17a2decbbc4399e4185be4922f97ed32e.omdep.near',
    decimals: 18,
    blockchain: 'bsc',
    default_price: 1.16
  },
  SGOVon: {
    symbol: 'SGOVon',
    name: 'Tokenised 0-3M US Treasury ETF (BSC RWA)',
    asset_id: 'nep141:bnb-0xc008c5f579ec1450f20099c39f587547e27c7523.omdep.near',
    decimals: 18,
    blockchain: 'bsc',
    default_price: 103.5067
  },
  GLDon: {
    symbol: 'GLDon',
    name: 'Tokenised Gold Trust (BSC RWA)',
    asset_id: 'nep141:bnb-0xfa9a1e901085e269f6d428f79cd5252d8b919344.omdep.near',
    decimals: 18,
    blockchain: 'bsc',
    default_price: 334.1522
  },
  NVDAon: {
    symbol: 'NVDAon',
    name: 'Tokenised NVIDIA Equity (BSC RWA)',
    asset_id: 'nep141:bnb-0xa9ee28c80f960b889dfbd1902055218cba016f75.omdep.near',
    decimals: 18,
    blockchain: 'bsc',
    default_price: 141.4145
  }
});

/**
 * Exact BigInt conversion from human decimal string/number to atomic integer string.
 * Eliminates floating-point precision loss for 18-decimal BSC BEP-20 tokens.
 * @param {string|number} humanAmount
 * @param {number} decimals
 * @returns {string}
 */
export function toAtomicUnits(humanAmount, decimals = 18) {
  const s = String(humanAmount).trim();
  if (!/^\d+(?:\.\d+)?$/.test(s)) {
    throw new Error(`Invalid non-negative decimal amount: "${humanAmount}"`);
  }
  const [intPart, fracPart = ''] = s.split('.');
  if (fracPart.length > decimals) {
    throw new Error(`Amount "${s}" exceeds token decimals (${decimals})`);
  }
  const padded = fracPart.padEnd(decimals, '0');
  const raw = BigInt(intPart + padded);
  return raw.toString(10);
}

/**
 * Exact BigInt conversion from atomic integer string to human decimal string.
 * @param {string|bigint} atomicAmount
 * @param {number} decimals
 * @param {number} maxFrac
 * @returns {string}
 */
export function fromAtomicUnits(atomicAmount, decimals = 18, maxFrac = 6) {
  const raw = BigInt(String(atomicAmount));
  if (raw < 0n) throw new Error('Atomic amount cannot be negative');
  const base = 10n ** BigInt(decimals);
  const whole = raw / base;
  const rem = raw % base;
  if (rem === 0n) return whole.toString(10);
  const fracFull = rem.toString(10).padStart(decimals, '0').slice(0, maxFrac).replace(/0+$/, '');
  return fracFull ? `${whole.toString(10)}.${fracFull}` : whole.toString(10);
}

/**
 * Compute USD value from atomic amount, token decimals, and USD unit price.
 * Uses scaled integer arithmetic to stay accurate before rounding to cents.
 * @param {string} atomicAmount
 * @param {number} decimals
 * @param {number} priceUsd
 * @returns {number}
 */
export function atomicToUsd(atomicAmount, decimals, priceUsd) {
  if (!Number.isFinite(priceUsd) || priceUsd < 0) return 0;
  const human = Number(fromAtomicUnits(atomicAmount, decimals, Math.min(decimals, 8)));
  return Math.round(human * priceUsd * 100) / 100;
}

/**
 * Four production BNB Chain Confidential Agent Policy presets conforming 1:1 to OpenAPI v1.11.0.
 */
export const POLICY_PRESETS = Object.freeze({
  'bsc-confidential-payroll': {
    id: 'bsc-confidential-payroll',
    title: 'BSC Confidential Payroll & Vendor Payout Agent',
    nomination: 'Confidential Agents + Confidential Payments',
    description:
      'Pays verified contractors from the agent’s private intents.far confidential balance using internal confidential transfers and allowlisted BSC USDT/USDC withdrawals, guarded by daily/weekly USD caps, business-hours window, and 5-minute timelock.',
    policy: {
      frozen: false,
      actions: ['swap', 'transfer', 'withdraw'],
      confidential: true,
      owner_approval: false,
      assets: [BSC_ASSETS.USDT.asset_id, BSC_ASSETS.USDC.asset_id, BSC_ASSETS.BNB.asset_id],
      limits: {
        per_transaction: {
          [BSC_ASSETS.USDT.asset_id]: toAtomicUnits('1500', 18),
          [BSC_ASSETS.USDC.asset_id]: toAtomicUnits('1500', 18)
        },
        daily: {
          [BSC_ASSETS.USDT.asset_id]: toAtomicUnits('5000', 18),
          [BSC_ASSETS.USDC.asset_id]: toAtomicUnits('5000', 18)
        }
      },
      max_actions_per_hour: 12,
      destinations: {
        mode: 'only',
        list: [
          { action: 'transfer', address: 'contractor-a.near', confidential: true },
          { action: 'transfer', address: 'contractor-b.near', confidential: true },
          {
            action: 'withdraw',
            chain: 'bsc',
            address: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
            memo: null
          }
        ]
      },
      budget: {
        daily_usd: '5000.00',
        weekly_usd: '20000.00',
        monthly_usd: '60000.00'
      },
      timelock_ms: 300000,
      schedule: {
        mode: 'only',
        time_zone: 'UTC',
        windows: [{ days: ['mon', 'tue', 'wed', 'thu', 'fri'], start: '08:00', end: '20:00' }]
      }
    }
  },

  'bsc-shielded-rwa-rebalancer': {
    id: 'bsc-shielded-rwa-rebalancer',
    title: 'BSC Shielded Treasury & RWA Rebalancer (Zero-Exfiltration)',
    nomination: 'Confidential Agents + Confidential DeFi',
    description:
      'Autonomous treasury agent rebalancing privately across BSC USDT, USDC, USDY, tokenised US T-Bills (SGOVon), and Gold (GLDon) inside intents.far. Uses destinations.mode="only" with an EMPTY list so the agent can NEVER withdraw or exfiltrate funds externally.',
    policy: {
      frozen: false,
      actions: ['swap', 'limit_order'],
      confidential: true,
      owner_approval: false,
      assets: [
        BSC_ASSETS.USDT.asset_id,
        BSC_ASSETS.USDC.asset_id,
        BSC_ASSETS.USDY.asset_id,
        BSC_ASSETS.SGOVon.asset_id,
        BSC_ASSETS.GLDon.asset_id
      ],
      limits: {
        per_transaction: {
          [BSC_ASSETS.USDT.asset_id]: toAtomicUnits('10000', 18),
          [BSC_ASSETS.SGOVon.asset_id]: toAtomicUnits('100', 18)
        },
        daily: {
          [BSC_ASSETS.USDT.asset_id]: toAtomicUnits('25000', 18)
        }
      },
      max_actions_per_hour: 6,
      destinations: {
        mode: 'only',
        list: []
      },
      budget: {
        daily_usd: '25000.00',
        weekly_usd: '100000.00',
        monthly_usd: null
      },
      timelock_ms: 0,
      limit_order: {
        max_deviation_bps: 75
      }
    }
  },

  'bsc-confidential-defi-dca': {
    id: 'bsc-confidential-defi-dca',
    title: 'BSC Confidential Limit-Order & DCA Agent (Owner-Approved)',
    nomination: 'Confidential DeFi',
    description:
      'Accumulates BNB and tokenised equities (NVDAon) using confidential swaps and price-bounded limit orders (max 150 bps deviation) with mandatory human owner_approval=true before any execution.',
    policy: {
      frozen: false,
      actions: ['swap', 'limit_order'],
      confidential: true,
      owner_approval: true,
      assets: [BSC_ASSETS.USDT.asset_id, BSC_ASSETS.BNB.asset_id, BSC_ASSETS.NVDAon.asset_id],
      limits: {
        per_transaction: {
          [BSC_ASSETS.USDT.asset_id]: toAtomicUnits('500', 18)
        },
        hourly: {
          [BSC_ASSETS.USDT.asset_id]: toAtomicUnits('1000', 18)
        }
      },
      max_actions_per_hour: 4,
      destinations: {
        mode: 'only',
        list: []
      },
      budget: {
        daily_usd: '2000.00',
        weekly_usd: '8000.00',
        monthly_usd: '25000.00'
      },
      timelock_ms: 60000,
      limit_order: {
        max_deviation_bps: 150
      }
    }
  },

  'bsc-emergency-frozen': {
    id: 'bsc-emergency-frozen',
    title: 'Emergency Incident-Response Frozen Policy',
    nomination: 'Confidential Agents Security',
    description:
      'Zero-delay kill-switch state (frozen: true). Per NEAR Agent API spec, freezing bypasses the 10-minute policy cooldown and immediately blocks all actions and new deposit addresses.',
    policy: {
      frozen: true,
      actions: [],
      confidential: true,
      owner_approval: true,
      assets: [],
      limits: {},
      max_actions_per_hour: null,
      destinations: { mode: 'only', list: [] },
      budget: { daily_usd: '0', weekly_usd: '0', monthly_usd: '0' },
      timelock_ms: 0
    }
  }
});

/**
 * Strictly validate a Policy object against the live NEAR Agent API OpenAPI v1.11.0 Policy schema.
 * @param {object} policy
 * @returns {{ valid: boolean, errors: string[], warnings: string[], policy_hash: string | null }}
 */
export function validatePolicy(policy) {
  const errors = [];
  const warnings = [];

  if (!policy || typeof policy !== 'object' || Array.isArray(policy)) {
    return { valid: false, errors: ['Policy must be a JSON object'], warnings, policy_hash: null };
  }

  const requiredFields = [
    'frozen',
    'actions',
    'confidential',
    'owner_approval',
    'assets',
    'limits',
    'max_actions_per_hour',
    'destinations',
    'budget',
    'timelock_ms'
  ];
  const allowedTopFields = new Set([...requiredFields, 'schedule', 'limit_order', 'native']);

  for (const field of requiredFields) {
    if (!(field in policy)) {
      errors.push(`Missing required field: "${field}"`);
    }
  }
  for (const key of Object.keys(policy)) {
    if (!allowedTopFields.has(key)) {
      errors.push(`Unknown top-level field "${key}" (additionalProperties not allowed in OpenAPI Policy)`);
    }
  }

  if (typeof policy.frozen !== 'boolean') errors.push('"frozen" must be boolean');
  if (typeof policy.confidential !== 'boolean') errors.push('"confidential" must be boolean');
  if (typeof policy.owner_approval !== 'boolean') errors.push('"owner_approval" must be boolean');

  // Actions
  if (!Array.isArray(policy.actions)) {
    errors.push('"actions" must be an array');
  } else {
    if (policy.actions.length > 4) errors.push('"actions" maxItems is 4');
    const seen = new Set();
    for (const a of policy.actions) {
      if (!ALLOWED_ACTIONS.includes(a)) {
        errors.push(`Invalid action "${a}". Allowed: ${ALLOWED_ACTIONS.join(', ')}`);
      }
      if (seen.has(a)) warnings.push(`Duplicate action "${a}" in actions list`);
      seen.add(a);
    }
  }

  // Assets
  if (policy.assets !== 'any') {
    if (!Array.isArray(policy.assets)) {
      errors.push('"assets" must be "any" or an array of asset_id strings');
    } else {
      if (policy.assets.length > 128) errors.push('"assets" maxItems is 128');
      for (const id of policy.assets) {
        if (typeof id !== 'string' || id.length < 1 || id.length > 256) {
          errors.push(`Invalid asset_id in assets: ${JSON.stringify(id)}`);
        }
      }
    }
  } else {
    warnings.push('assets="any" allows agent to touch any supported token; consider pinning specific BSC asset_ids for least-privilege.');
  }

  // Limits
  if (!policy.limits || typeof policy.limits !== 'object' || Array.isArray(policy.limits)) {
    errors.push('"limits" must be an object');
  } else {
    const allowedPeriods = new Set(['per_transaction', 'hourly', 'daily', 'monthly']);
    for (const [period, map] of Object.entries(policy.limits)) {
      if (!allowedPeriods.has(period)) {
        errors.push(`Invalid limits period "${period}" (allowed: per_transaction, hourly, daily, monthly)`);
        continue;
      }
      if (!map || typeof map !== 'object' || Array.isArray(map)) {
        errors.push(`limits.${period} must be a map of asset_id -> atomic integer string`);
        continue;
      }
      for (const [assetId, atomicStr] of Object.entries(map)) {
        if (assetId.length < 1 || assetId.length > 256) {
          errors.push(`limits.${period} key "${assetId}" exceeds length bounds`);
        }
        if (typeof atomicStr !== 'string' || !ATOMIC_RE.test(atomicStr)) {
          errors.push(`limits.${period}["${assetId}"] must be an atomic integer string matching ^[0-9]{1,78}$ (got ${JSON.stringify(atomicStr)})`);
        }
      }
    }
  }

  // max_actions_per_hour
  if (policy.max_actions_per_hour !== null) {
    if (
      !Number.isInteger(policy.max_actions_per_hour) ||
      policy.max_actions_per_hour <= 0 ||
      policy.max_actions_per_hour > 1000000
    ) {
      errors.push('"max_actions_per_hour" must be null or integer in [1, 1000000]');
    }
  }

  // destinations
  if (!policy.destinations || typeof policy.destinations !== 'object' || Array.isArray(policy.destinations)) {
    errors.push('"destinations" must be an object { mode, list }');
  } else {
    if (!ALLOWED_DEST_MODES.includes(policy.destinations.mode)) {
      errors.push(`destinations.mode must be one of ${ALLOWED_DEST_MODES.join(', ')}`);
    }
    if (!Array.isArray(policy.destinations.list)) {
      errors.push('destinations.list must be an array');
    } else {
      if (policy.destinations.list.length > 256) errors.push('destinations.list maxItems is 256');
      policy.destinations.list.forEach((entry, idx) => {
        if (!entry || typeof entry !== 'object') {
          errors.push(`destinations.list[${idx}] must be an object`);
          return;
        }
        if (entry.action === 'withdraw') {
          const keys = Object.keys(entry);
          for (const k of ['action', 'chain', 'address', 'memo']) {
            if (!(k in entry)) errors.push(`destinations.list[${idx}] missing required "${k}" for withdraw`);
          }
          for (const k of keys) {
            if (!['action', 'chain', 'address', 'memo'].includes(k)) {
              errors.push(`destinations.list[${idx}] unexpected field "${k}"`);
            }
          }
          if (typeof entry.chain !== 'string' || !CHAIN_RE.test(entry.chain)) {
            errors.push(`destinations.list[${idx}].chain invalid: "${entry.chain}"`);
          }
          if (typeof entry.address !== 'string' || entry.address.length < 1 || entry.address.length > 256) {
            errors.push(`destinations.list[${idx}].address invalid`);
          }
          if (entry.memo !== null && (typeof entry.memo !== 'string' || entry.memo.length > 256)) {
            errors.push(`destinations.list[${idx}].memo must be null or string <= 256 chars`);
          }
        } else if (entry.action === 'transfer') {
          const keys = Object.keys(entry);
          for (const k of ['action', 'address', 'confidential']) {
            if (!(k in entry)) errors.push(`destinations.list[${idx}] missing required "${k}" for transfer`);
          }
          for (const k of keys) {
            if (!['action', 'address', 'confidential'].includes(k)) {
              errors.push(`destinations.list[${idx}] unexpected field "${k}"`);
            }
          }
          if (typeof entry.address !== 'string' || entry.address.length < 2 || entry.address.length > 64) {
            errors.push(`destinations.list[${idx}].address must be 2..64 chars`);
          }
          if (typeof entry.confidential !== 'boolean') {
            errors.push(`destinations.list[${idx}].confidential must be boolean`);
          } else if (!entry.confidential) {
            warnings.push(`destinations.list[${idx}] has confidential=false; Agent API rejects non-confidential transfers with public_balance_exit_only.`);
          }
        } else {
          errors.push(`destinations.list[${idx}].action must be "withdraw" or "transfer"`);
        }
      });
    }
  }

  // budget
  if (!policy.budget || typeof policy.budget !== 'object' || Array.isArray(policy.budget)) {
    errors.push('"budget" must be an object { daily_usd, weekly_usd, monthly_usd }');
  } else {
    const reqBudget = ['daily_usd', 'weekly_usd', 'monthly_usd'];
    for (const k of reqBudget) {
      if (!(k in policy.budget)) {
        errors.push(`budget missing required key "${k}"`);
      } else if (policy.budget[k] !== null && (typeof policy.budget[k] !== 'string' || !USD_RE.test(policy.budget[k]))) {
        errors.push(`budget.${k} must be null or USD string matching ^(0|[1-9][0-9]{0,8})(\\.[0-9]{1,2})?$`);
      }
    }
    for (const k of Object.keys(policy.budget)) {
      if (!reqBudget.includes(k)) errors.push(`budget unexpected field "${k}"`);
    }
  }

  // timelock_ms
  if (!Number.isInteger(policy.timelock_ms) || policy.timelock_ms < 0 || policy.timelock_ms > MAX_TIMELOCK_MS) {
    errors.push(`"timelock_ms" must be integer in [0, ${MAX_TIMELOCK_MS}]`);
  }

  // optional schedule
  if (policy.schedule !== undefined) {
    const sc = policy.schedule;
    if (!sc || typeof sc !== 'object' || Array.isArray(sc)) {
      errors.push('"schedule" must be an object');
    } else {
      if (!ALLOWED_SCHED_MODES.includes(sc.mode)) errors.push('schedule.mode must be "only" or "except"');
      if (typeof sc.time_zone !== 'string' || sc.time_zone.length < 1 || sc.time_zone.length > 64) {
        errors.push('schedule.time_zone must be valid IANA string (1..64 chars)');
      } else {
        try {
          new Intl.DateTimeFormat('en-US', { timeZone: sc.time_zone }).format(new Date());
        } catch {
          errors.push(`schedule.time_zone "${sc.time_zone}" is not a recognized IANA time zone`);
        }
      }
      if (!Array.isArray(sc.windows) || sc.windows.length < 1 || sc.windows.length > 28) {
        errors.push('schedule.windows must have 1..28 items');
      } else {
        sc.windows.forEach((w, idx) => {
          if (!Array.isArray(w.days) || w.days.length < 1 || w.days.length > 7) {
            errors.push(`schedule.windows[${idx}].days must have 1..7 items`);
          } else {
            for (const d of w.days) {
              if (!ALLOWED_DAYS.includes(d)) errors.push(`schedule.windows[${idx}] invalid day "${d}"`);
            }
          }
          if (typeof w.start !== 'string' || !HHMM_START_RE.test(w.start)) {
            errors.push(`schedule.windows[${idx}].start invalid HH:MM`);
          }
          if (typeof w.end !== 'string' || !HHMM_END_RE.test(w.end)) {
            errors.push(`schedule.windows[${idx}].end invalid HH:MM or 24:00`);
          } else if (typeof w.start === 'string' && w.start >= w.end) {
            errors.push(`schedule.windows[${idx}].start (${w.start}) must be before end (${w.end})`);
          }
        });
      }
    }
  }

  // optional limit_order
  if (policy.limit_order !== undefined) {
    const lo = policy.limit_order;
    if (!lo || typeof lo !== 'object' || Array.isArray(lo)) {
      errors.push('"limit_order" must be an object');
    } else if (!Number.isInteger(lo.max_deviation_bps) || lo.max_deviation_bps < 0 || lo.max_deviation_bps > 300) {
      errors.push('limit_order.max_deviation_bps must be integer in [0, 300]');
    }
  }

  // Security best-practice warnings
  if (policy.confidential === false) {
    warnings.push(
      'confidential=false disables swap, transfer, shield, and deposit on the NEAR Agent API (only legacy public withdraw works).'
    );
  }
  if (policy.actions?.includes('withdraw') && policy.destinations?.mode === 'any') {
    warnings.push(
      'HIGH RISK: actions includes "withdraw" with destinations.mode="any". A prompt-injected agent could drain funds to any external address!'
    );
  }
  if (policy.actions?.includes('limit_order') && !policy.limit_order) {
    warnings.push('actions includes "limit_order" without limit_order.max_deviation_bps price bound.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    policy_hash: errors.length === 0 ? computePolicyHash(policy) : null
  };
}

/**
 * Evaluate whether a UTC ISO timestamp falls inside the policy schedule window.
 */
export function isWithinSchedule(schedule, isoTimestamp) {
  if (!schedule) return { allowed: true, detail: 'No schedule restriction configured' };
  const dt = new Date(isoTimestamp || Date.now());
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: schedule.time_zone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(dt);

  const dayMap = { Mon: 'mon', Tue: 'tue', Wed: 'wed', Thu: 'thu', Fri: 'fri', Sat: 'sat', Sun: 'sun' };
  const weekday = dayMap[parts.find((p) => p.type === 'weekday')?.value] || 'mon';
  const hh = parts.find((p) => p.type === 'hour')?.value || '00';
  const mm = parts.find((p) => p.type === 'minute')?.value || '00';
  const hhmm = `${hh === '24' ? '00' : hh}:${mm}`;

  const matchesWindow = schedule.windows.some(
    (w) => w.days.includes(weekday) && hhmm >= w.start && hhmm < w.end
  );
  const allowed = schedule.mode === 'only' ? matchesWindow : !matchesWindow;
  return {
    allowed,
    local_time: `${weekday} ${hhmm} (${schedule.time_zone})`,
    detail: allowed
      ? `Inside allowed schedule (${weekday} ${hhmm} ${schedule.time_zone})`
      : `Blocked by schedule (${schedule.mode} mode; evaluated at ${weekday} ${hhmm} ${schedule.time_zone})`
  };
}

/**
 * Deterministic NEAR Confidential Intents Agent Firewall.
 * Simulates every pre-flight enforcement check performed by the attested Agent API TEE (outlayer.near)
 * before any execution hits solvers or chains.
 *
 * @param {object} policy Valid NEAR Agent API Policy
 * @param {object} actionRequest Proposed agent execution
 * @param {object} [context] Rolling usage state & price catalog
 */
export function evaluateAgentAction(policy, actionRequest, context = {}) {
  const checks = [];
  const fail = (code, message) => ({
    decision: 'DENY',
    error_code: code,
    reason: message,
    checks: [...checks, { check: code, passed: false, detail: message }]
  });

  // 0. Validate policy schema first
  const schemaRes = validatePolicy(policy);
  if (!schemaRes.valid) {
    return fail('invalid_policy_schema', `Policy invalid: ${schemaRes.errors[0]}`);
  }
  checks.push({ check: 'policy_schema', passed: true, detail: `Valid OpenAPI v1.11.0 policy (${schemaRes.policy_hash.slice(0, 12)}...)` });

  const action = actionRequest.action;
  const confidential = actionRequest.confidential !== undefined ? Boolean(actionRequest.confidential) : true;

  // 1. Hard protocol invariant: unshield is ALWAYS refused with public_balance_exit_only
  if (action === 'unshield') {
    return fail(
      'public_balance_exit_only',
      'NEAR Agent API permanently refuses moving a confidential balance back to public (HTTP 400 public_balance_exit_only).'
    );
  }

  // 2. Hard protocol invariant: swap / transfer / deposit / limit_order with confidential=false are ALWAYS refused
  if (['swap', 'transfer', 'deposit', 'limit_order'].includes(action) && confidential === false) {
    return fail(
      'public_balance_exit_only',
      `${action} with confidential=false is refused before any provider call; legacy public balance can only be shielded or withdrawn.`
    );
  }
  checks.push({ check: 'confidential_invariant', passed: true, detail: `Action "${action}" respects confidential-only invariant` });

  // 3. Freeze check (blocks everything, including deposit addresses)
  if (policy.frozen) {
    return fail('agent_frozen', 'Agent is frozen (policy.frozen=true). All executions and new deposit addresses are blocked.');
  }
  checks.push({ check: 'freeze_state', passed: true, detail: 'Agent active (frozen=false)' });

  // 4. Policy confidential flag check
  if (['swap', 'transfer', 'limit_order', 'shield', 'deposit'].includes(action) && !policy.confidential) {
    return fail('policy_action_denied', `policy.confidential must be true to execute "${action}".`);
  }
  if (action === 'withdraw' && confidential && !policy.confidential) {
    return fail('policy_action_denied', 'Confidential withdraw requires policy.confidential=true.');
  }

  // Deposit & shield only require !frozen and policy.confidential=true
  if (action === 'deposit' || action === 'shield') {
    return {
      decision: 'ALLOW',
      error_code: null,
      reason: `${action} permitted into agent’s intents.far confidential balance.`,
      policy_hash: schemaRes.policy_hash,
      checks: [...checks, { check: 'action_scope', passed: true, detail: `${action} requires only !frozen & confidential=true` }]
    };
  }

  // 5. Action allowlist
  if (!policy.actions.includes(action)) {
    return fail('policy_action_denied', `Action "${action}" is not in policy.actions [${policy.actions.join(', ')}].`);
  }
  checks.push({ check: 'action_allowlist', passed: true, detail: `Action "${action}" enabled` });

  // 6. Schedule window check
  const schedRes = isWithinSchedule(policy.schedule, actionRequest.timestamp || context.now);
  if (!schedRes.allowed) {
    return fail('schedule_window_closed', schedRes.detail);
  }
  checks.push({ check: 'schedule_window', passed: true, detail: schedRes.detail });

  // 7. Rate limit check
  const actionsLastHour = Number(context.actions_last_hour || 0);
  if (policy.max_actions_per_hour !== null && actionsLastHour >= policy.max_actions_per_hour) {
    return fail(
      'policy_rate_limit_exceeded',
      `Hourly rate limit reached (${actionsLastHour}/${policy.max_actions_per_hour} actions/hour).`
    );
  }
  checks.push({
    check: 'rate_limit',
    passed: true,
    detail: `Hourly count ${actionsLastHour}/${policy.max_actions_per_hour ?? 'unlimited'}`
  });

  // 8. Asset allowlist
  const originAsset = actionRequest.origin_asset;
  const destAsset = actionRequest.destination_asset;
  if (policy.assets !== 'any') {
    if (!originAsset || !policy.assets.includes(originAsset)) {
      return fail('policy_asset_denied', `Origin asset "${originAsset}" is not in policy.assets allowlist.`);
    }
    if (destAsset && !policy.assets.includes(destAsset)) {
      return fail('policy_asset_denied', `Destination asset "${destAsset}" is not in policy.assets allowlist.`);
    }
  }
  checks.push({ check: 'asset_allowlist', passed: true, detail: `Assets approved (${originAsset})` });

  // 9. Exact BigInt atomic asset limits (per_transaction, hourly, daily, monthly)
  const amountAtomic = BigInt(String(actionRequest.amount_atomic || '0'));
  if (amountAtomic <= 0n) {
    return fail('invalid_amount', 'amount_atomic must be a positive integer string.');
  }
  const usageByAsset = context.asset_usage || {};
  const checkPeriodLimit = (period, spentAtomicStr) => {
    const limitStr = policy.limits?.[period]?.[originAsset];
    if (!limitStr) return null;
    const limit = BigInt(limitStr);
    const projected = BigInt(spentAtomicStr || '0') + amountAtomic;
    if (projected > limit) {
      return `Projected ${period} amount (${projected.toString()}) exceeds policy.limits.${period} (${limit.toString()}) for ${originAsset}.`;
    }
    return null;
  };

  for (const [period, spent] of [
    ['per_transaction', '0'],
    ['hourly', usageByAsset.hourly?.[originAsset]],
    ['daily', usageByAsset.daily?.[originAsset]],
    ['monthly', usageByAsset.monthly?.[originAsset]]
  ]) {
    const errMsg = checkPeriodLimit(period, spent);
    if (errMsg) return fail('policy_limit_exceeded', errMsg);
  }
  checks.push({ check: 'atomic_limits', passed: true, detail: `Atomic amount ${amountAtomic.toString()} within per-tx/hourly/daily/monthly bounds` });

  // 10. USD Budget caps (using live token catalog prices)
  const tokenCatalog = context.tokens || Object.values(BSC_ASSETS);
  const tokMeta = tokenCatalog.find((t) => (t.asset_id || t.assetId) === originAsset);
  const decimals = actionRequest.decimals ?? tokMeta?.decimals ?? 18;
  const priceUsd = actionRequest.price_usd ?? tokMeta?.price ?? tokMeta?.default_price ?? 1;
  const txUsd = atomicToUsd(amountAtomic.toString(), decimals, priceUsd);

  const spentUsd = context.budget_spent_usd || { daily: 0, weekly: 0, monthly: 0 };
  for (const [key, spentVal] of [
    ['daily_usd', spentUsd.daily || 0],
    ['weekly_usd', spentUsd.weekly || 0],
    ['monthly_usd', spentUsd.monthly || 0]
  ]) {
    const capStr = policy.budget[key];
    if (capStr !== null) {
      const cap = Number(capStr);
      if (spentVal + txUsd > cap + 1e-9) {
        return fail(
          'policy_budget_exceeded',
          `Projected ${key} spend ($${(spentVal + txUsd).toFixed(2)}) exceeds cap ($${cap.toFixed(2)}).`
        );
      }
    }
  }
  checks.push({ check: 'usd_budget', passed: true, detail: `Tx value $${txUsd.toFixed(2)} within daily/weekly/monthly USD budgets` });

  // 11. Destinations rule for transfer & withdraw
  if (action === 'withdraw' || action === 'transfer') {
    const dest = actionRequest.destination || {};
    const { mode, list } = policy.destinations;
    const matched = list.some((entry) => {
      if (entry.action !== action) return false;
      if (action === 'withdraw') {
        return (
          entry.chain === dest.chain &&
          entry.address.toLowerCase() === String(dest.address || '').toLowerCase() &&
          (entry.memo ?? null) === (dest.memo ?? null)
        );
      }
      return entry.address === dest.address && entry.confidential === confidential;
    });

    if (mode === 'only' && !matched) {
      return fail(
        'policy_destination_denied',
        `Destination ${dest.chain ? dest.chain + ':' : ''}${dest.address || '(missing)'} is NOT in destinations.list (mode="only").`
      );
    }
    if (mode === 'except' && matched) {
      return fail(
        'policy_destination_denied',
        `Destination ${dest.chain ? dest.chain + ':' : ''}${dest.address || '(missing)'} is explicitly blocked (mode="except").`
      );
    }
    checks.push({ check: 'destination_guard', passed: true, detail: `Destination approved under mode="${mode}"` });
  }

  // 12. Limit-order price deviation bound
  if (action === 'limit_order' && policy.limit_order) {
    const devBps = Math.abs(Number(actionRequest.price_deviation_bps || 0));
    if (devBps > policy.limit_order.max_deviation_bps) {
      return fail(
        'limit_order_price_out_of_bounds',
        `Order price deviation (${devBps} bps) exceeds policy.limit_order.max_deviation_bps (${policy.limit_order.max_deviation_bps} bps).`
      );
    }
    checks.push({
      check: 'limit_order_bound',
      passed: true,
      detail: `Deviation ${devBps} bps <= ${policy.limit_order.max_deviation_bps} bps`
    });
  }

  // 13. Owner approval / Timelock queue state
  if (policy.owner_approval) {
    return {
      decision: 'OWNER_APPROVAL_REQUIRED',
      error_code: null,
      usd_value: txUsd,
      policy_hash: schemaRes.policy_hash,
      reason: 'All policy checks passed; queued for human owner signature (policy.owner_approval=true).',
      checks: [...checks, { check: 'owner_approval', passed: true, detail: 'Awaiting owner approval signature' }]
    };
  }
  if (policy.timelock_ms > 0) {
    const executeAfter = new Date(
      new Date(actionRequest.timestamp || context.now || Date.now()).getTime() + policy.timelock_ms
    ).toISOString();
    return {
      decision: 'TIMELOCK_QUEUED',
      error_code: null,
      usd_value: txUsd,
      execute_after: executeAfter,
      timelock_ms: policy.timelock_ms,
      policy_hash: schemaRes.policy_hash,
      reason: `All policy checks passed; queued in ${policy.timelock_ms}ms timelock window (cancellable via execution_cancel until ${executeAfter}).`,
      checks: [...checks, { check: 'timelock_guard', passed: true, detail: `Delayed ${policy.timelock_ms}ms for cancel review` }]
    };
  }

  return {
    decision: 'ALLOW',
    error_code: null,
    usd_value: txUsd,
    policy_hash: schemaRes.policy_hash,
    reason: 'All NEAR Agent API v1.11.0 confidential policy checks passed. Ready for attested TEE execution.',
    checks
  };
}
