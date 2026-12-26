/**
 * VeilPolicy — Section 7.1 BSC Privacy & Linkability Risk Auditor
 * Quantifies deposit-to-payout correlation hazards explicitly highlighted in:
 *   https://docs.near-intents.org/integration/distribution-channels/1click-api/quickstart/confidential-swaps
 * and generates concrete anti-correlation confidential payout & split schedules.
 */

export const SETTLEMENT_MODES = Object.freeze({
  public_intents: {
    id: 'public_intents',
    label: 'Public Intents (intents.near)',
    settlement_layer: 'NEAR Mainnet (Public)',
    base_risk: 92,
    summary: 'Origin BSC deposit, NEAR mainnet settlement, and destination BSC payout are all publicly visible.'
  },
  f2f_confidential_basic: {
    id: 'f2f_confidential_basic',
    label: 'Foreign-to-Foreign Confidential (confidentiality: "basic")',
    settlement_layer: 'NEAR Private Shard (intents.far)',
    base_risk: 68,
    summary:
      'Swap executes privately on intents.far, BUT per NEAR Terms Section 7.1, public BSC deposit and public BSC payout remain observable and pairable by amount + timing.'
  },
  f2f_confidential_advanced: {
    id: 'f2f_confidential_advanced',
    label: 'Foreign-to-Foreign Confidential (confidentiality: "advanced")',
    settlement_layer: 'NEAR Private Shard (intents.far)',
    base_risk: 54,
    summary:
      'Stronger private-shard settlement shielding, but immediate 1:1 public BSC deposit → BSC withdrawal still leaks timing and value correlation unless split & delayed.'
  },
  embedded_confidential_agent: {
    id: 'embedded_confidential_agent',
    label: 'Embedded Confidential Agent Balance (CONFIDENTIAL_INTENTS + Agent API)',
    settlement_layer: 'Attested TEE (outlayer.near) + intents.far',
    base_risk: 14,
    summary:
      'Funds live persistently inside the agent’s private intents.far balance. Internal swaps, limit orders, and confidential-to-confidential transfers never touch public BSC.'
  }
});

/**
 * Assess whether a USD amount looks uniquely fingerprinted (e.g. $4,327.83 vs common $500 / $1000).
 * @param {number} amountUsd
 * @returns {{ unique: boolean, penalty: number, note: string }}
 */
function analyzeAmountFingerprint(amountUsd) {
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
    return { unique: false, penalty: 0, note: 'Zero amount' };
  }
  const hasOddCents = Math.abs(amountUsd - Math.round(amountUsd)) > 0.001;
  const isCleanMultiple = amountUsd % 50 === 0 || amountUsd % 100 === 0 || amountUsd % 250 === 0;
  if (hasOddCents) {
    return {
      unique: true,
      penalty: 18,
      note: `Exact odd-cent value ($${amountUsd.toFixed(2)}) creates a unique BscScan amount fingerprint.`
    };
  }
  if (!isCleanMultiple && amountUsd > 500) {
    return {
      unique: true,
      penalty: 12,
      note: `Non-round value ($${amountUsd.toFixed(2)}) narrows candidate matching set on public chains.`
    };
  }
  return {
    unique: false,
    penalty: 3,
    note: `Common round denomination ($${amountUsd.toFixed(2)}) blends into larger anonymity set.`
  };
}

/**
 * Audit a proposed BNB Chain privacy flow across settlement mode, amount, timing delay,
 * and whether payout exits to public BSC or stays inside intents.far.
 * @param {object} input
 */
export function auditPrivacyFlow(input = {}) {
  const modeKey = SETTLEMENT_MODES[input.mode] ? input.mode : 'f2f_confidential_basic';
  const mode = SETTLEMENT_MODES[modeKey];
  const amountUsd = Math.max(1, Number(input.amount_usd || 2500));
  const delaySeconds = Math.max(0, Number(input.delay_seconds ?? 30));
  const splitCount = Math.max(1, Math.min(12, Math.floor(Number(input.split_count || 1))));
  const internalRecipient = Boolean(input.internal_confidential_recipient);

  const amountInfo = analyzeAmountFingerprint(amountUsd);
  let riskScore = mode.base_risk;
  const findings = [];
  const mitigations = [];

  if (modeKey === 'embedded_confidential_agent' && internalRecipient) {
    riskScore = 6;
    findings.push({
      severity: 'LOW',
      title: 'Zero Public-Chain Leg Exposure',
      detail: 'Funds stay inside intents.far via Agent API confidential transfer; BscScan sees zero deposit/withdrawal correlation.'
    });
  } else {
    // Timing correlation factor
    if (delaySeconds < 120) {
      riskScore += 14;
      findings.push({
        severity: 'HIGH',
        title: 'Tight Deposit-to-Payout Timing Window',
        detail: `Exit occurs within ${delaySeconds}s of entry. Chain-analytics heuristics easily pair same-block / <2min BSC legs.`
      });
      mitigations.push('Configure policy.timelock_ms >= 900000 (15+ min) or staggered jittered payout tranches.');
    } else if (delaySeconds < 1800) {
      riskScore += 5;
      findings.push({
        severity: 'MEDIUM',
        title: 'Moderate Timing Window',
        detail: `${Math.round(delaySeconds / 60)}m gap reduces naive block-level pairing, but large values remain trackable.`
      });
      mitigations.push('Increase random withdrawal jitter across 30–180 minutes.');
    } else {
      riskScore -= 8;
      findings.push({
        severity: 'LOW',
        title: 'Strong Temporal Decoupling',
        detail: `${Math.round(delaySeconds / 60)}m separation breaks naive deposit↔withdrawal timestamp matching.`
      });
    }

    // Amount fingerprint factor
    riskScore += amountInfo.penalty;
    if (amountInfo.unique) {
      findings.push({
        severity: 'HIGH',
        title: 'Amount Fingerprinting Hazard (Section 7.1)',
        detail: amountInfo.note
      });
      mitigations.push('Split into >=3 standard denominations (e.g., $500 / $1,000 tranches) or settle internally inside intents.far.');
    }

    // Splitting reduction
    if (splitCount >= 3) {
      riskScore -= 12;
      findings.push({
        severity: 'LOW',
        title: `Denomination Splitting Active (${splitCount} tranches)`,
        detail: 'Breaking a single lump sum into multiple delayed tranches obscures 1:1 input-output value matching.'
      });
    } else if (modeKey !== 'embedded_confidential_agent') {
      mitigations.push('Upgrade from Foreign-to-Foreign swap to Embedded Confidential Agent Balance (deposit once, disburse privately over days).');
    }
  }

  if (modeKey === 'public_intents') {
    findings.push({
      severity: 'CRITICAL',
      title: 'Public NEAR Mainnet Settlement Exposed',
      detail: 'Settling on intents.near exposes intent graph, solver quote, counterparty, and amounts publicly.'
    });
    mitigations.push('Switch immediately to Agent API confidential balance (policy.confidential=true) or set confidentiality="advanced".');
  }

  riskScore = Math.max(4, Math.min(99, Math.round(riskScore)));
  const grade =
    riskScore <= 20 ? 'A (Shielded)' : riskScore <= 45 ? 'B (Hardened)' : riskScore <= 70 ? 'C (Linkable)' : 'F (Exposed)';

  // Five-observer visibility matrix
  const visibility_matrix = [
    {
      observer: 'BscScan / Public BSC Observer',
      sees_deposit: modeKey !== 'embedded_confidential_agent',
      sees_swap_route: modeKey === 'public_intents',
      sees_payout: !internalRecipient,
      linkability:
        modeKey === 'embedded_confidential_agent' && internalRecipient
          ? 'None (no public BSC tx)'
          : riskScore >= 70
          ? 'High (amount + timestamp matchable)'
          : riskScore >= 40
          ? 'Moderate (mitigated by split/delay)'
          : 'Low (pre-funded shielded pool + delayed/split exit)'
    },
    {
      observer: 'NEAR Mainnet Public Explorer',
      sees_deposit: modeKey === 'public_intents',
      sees_swap_route: modeKey === 'public_intents',
      sees_payout: modeKey === 'public_intents',
      linkability: modeKey === 'public_intents' ? 'Full intent ledger visible' : 'Hidden (settled on intents.far private shard)'
    },
    {
      observer: 'Private Shard Solvers (intents.far)',
      sees_deposit: false,
      sees_swap_route: true,
      sees_payout: false,
      linkability: 'Scoped to private quote settlement only'
    },
    {
      observer: 'Attested Agent API TEE (outlayer.near)',
      sees_deposit: modeKey === 'embedded_confidential_agent',
      sees_swap_route: modeKey === 'embedded_confidential_agent',
      sees_payout: modeKey === 'embedded_confidential_agent',
      linkability: 'Verifiable via TEE attestation compose_hash & cryptographic receipts'
    },
    {
      observer: 'Human Owner & Authorized Recipient',
      sees_deposit: true,
      sees_swap_route: true,
      sees_payout: true,
      linkability: 'Full auditability & policy compliance receipts'
    }
  ];

  // Generate concrete anti-correlation split plan
  const plan = buildAntiCorrelationPlan(amountUsd, Math.max(splitCount, riskScore > 50 ? 3 : 1), internalRecipient);

  return {
    mode: modeKey,
    mode_label: mode.label,
    settlement_layer: mode.settlement_layer,
    risk_score: riskScore,
    privacy_score: 100 - riskScore,
    grade,
    section_7_1_warning_applies: modeKey === 'f2f_confidential_basic' || modeKey === 'f2f_confidential_advanced',
    findings,
    mitigations: [...new Set(mitigations)],
    visibility_matrix,
    recommended_plan: plan
  };
}

/**
 * Deterministically split a USD payout into clean denominations with staggered delays
 * so BscScan observers cannot match 1:1 deposit-to-payout amounts or timestamps.
 * @param {number} totalUsd
 * @param {number} tranches
 * @param {boolean} internalRecipient
 */
export function buildAntiCorrelationPlan(totalUsd, tranches = 3, internalRecipient = false) {
  const safeTotal = Math.round(Math.max(10, totalUsd) * 100) / 100;
  if (internalRecipient) {
    return {
      strategy: 'Direct intents.far Confidential Transfer',
      tranches: [
        {
          index: 1,
          usd_amount: safeTotal.toFixed(2),
          delay_minutes: 0,
          channel: 'POST /v1/agents/{agent_id}/transfer (confidential: true)',
          public_bsc_footprint: '0 bytes on BscScan'
        }
      ]
    };
  }

  const n = Math.max(1, Math.min(6, tranches));
  if (n === 1) {
    return {
      strategy: 'Single Delayed Confidential Withdrawal',
      tranches: [
        {
          index: 1,
          usd_amount: safeTotal.toFixed(2),
          delay_minutes: 45,
          channel: 'POST /v1/agents/{agent_id}/withdraw (confidential: true)',
          public_bsc_footprint: 'Single delayed BSC withdrawal'
        }
      ]
    };
  }

  // Deterministic non-equal weights (e.g. 42%, 33%, 25%) rounded to clean $50 steps when large enough
  const rawWeights = n === 2 ? [0.58, 0.42] : n === 3 ? [0.42, 0.35, 0.23] : Array.from({ length: n }, (_, i) => n - i + 1);
  const wSum = rawWeights.reduce((a, b) => a + b, 0);
  const step = safeTotal >= 500 ? 50 : safeTotal >= 100 ? 10 : 1;
  const amounts = [];
  let allocated = 0;

  for (let i = 0; i < n - 1; i++) {
    const raw = (safeTotal * rawWeights[i]) / wSum;
    const rounded = Math.max(step, Math.round(raw / step) * step);
    const bounded = Math.min(rounded, Math.max(1, Math.round((safeTotal - allocated - (n - 1 - i)) * 100) / 100));
    amounts.push(bounded);
    allocated = Math.round((allocated + bounded) * 100) / 100;
  }
  amounts.push(Math.round((safeTotal - allocated) * 100) / 100);

  const delayOffsets = [15, 55, 130, 240, 390, 540];
  return {
    strategy: 'Pre-Funded Confidential Balance + Staggered Non-Uniform BSC Withdrawals',
    tranches: amounts.map((amt, idx) => ({
      index: idx + 1,
      usd_amount: amt.toFixed(2),
      delay_minutes: delayOffsets[idx] ?? (idx + 1) * 90,
      channel: 'POST /v1/agents/{agent_id}/withdraw (confidential: true)',
      public_bsc_footprint: `Tranche #${idx + 1} (${amt.toFixed(2)} USD) staggered +${delayOffsets[idx] ?? (idx + 1) * 90}m`
    }))
  };
}
