/**
 * calculator-core.js
 * Pure ESM FinOps calculation engine for:
 *   Tab 1: LLM API Monthly Bill Comparator
 *   Tab 2: API vs Self-Hosted GPU Break-Even Calculator
 *   Tab 3: AI Voice / TTS & Agent Workflow Cost Estimator
 *   + Shareable URL-Hash State Serialization
 *
 * Shared cleanly by docs/calculator.js (browser) and test/calculator.test.mjs (Node v24).
 */

export const DAYS_PER_MONTH = 30;
export const HOURS_PER_MONTH = 730;
export const SECONDS_PER_MONTH = HOURS_PER_MONTH * 3600;

export const DEFAULT_STATE = Object.freeze({
  tab: 'llm',
  // Tab 1: LLM API Comparator
  dailyRequests: 25000,
  avgInputTokens: 1800,
  avgOutputTokens: 600,
  cacheHitRatio: 40,
  baselineModelId: 'anthropic/claude-sonnet-5.6',
  tierFilter: 'all',
  // Tab 2: API vs Self-Hosted GPU Break-Even
  gpuTierId: 'h100-80gb',
  gpuProviderId: 'novita',
  gpuHourlyRate: 3.39,
  gpuCount: 1,
  outputTokensPerSec: 1400,
  utilizationPct: 35,
  monthlyOverheadUsd: 40,
  gpuCompareModelId: 'anthropic/claude-sonnet-5.6',
  gpuAvgInputTokens: 1800,
  gpuAvgOutputTokens: 600,
  gpuCacheHitRatio: 40,
  gpuCurrentDailyRequests: 50000,
  // Tab 3: AI Voice / TTS & Agent Workflow
  ttsMonthlyChars: 2500000,
  ttsCharsPerMinute: 900,
  ttsSelfHostMode: 'batch',
  ttsGpuHourlyRate: 0.33,
  ttsIncludeAgentStack: true,
  ttsAgentTurnsPerMin: 4,
  ttsAgentLlmId: 'tencent/hy4.1-flash',
  ttsSelectedVoiceId: 'elevenlabs-turbo'
});

export function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function roundMoney(value, decimals = 2) {
  if (!Number.isFinite(value)) return value;
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Computes the exact USD cost of a single LLM API request.
 */
export function computeSingleRequestCost(model, avgInputTokens, avgOutputTokens, cacheHitRatioPct = 0) {
  const inTok = Math.max(0, Number(avgInputTokens) || 0);
  const outTok = Math.max(0, Number(avgOutputTokens) || 0);
  const cacheRatio = clampNumber(cacheHitRatioPct, 0, 100, 0) / 100;

  const inputPerM = Math.max(0, Number(model?.inputPerM) || 0);
  const outputPerM = Math.max(0, Number(model?.outputPerM) || 0);
  const hasCacheRate =
    model?.cacheReadPerM !== null &&
    model?.cacheReadPerM !== undefined &&
    Number.isFinite(Number(model.cacheReadPerM)) &&
    Number(model.cacheReadPerM) >= 0;

  const cachedTokens = inTok * cacheRatio;
  const uncachedTokens = inTok - cachedTokens;

  const fullInputCost = (inTok / 1e6) * inputPerM;
  const effectiveInputCost = hasCacheRate
    ? (uncachedTokens / 1e6) * inputPerM + (cachedTokens / 1e6) * Number(model.cacheReadPerM)
    : fullInputCost;

  const outputCost = (outTok / 1e6) * outputPerM;
  const totalCost = effectiveInputCost + outputCost;
  const cacheSavingsPerReq = Math.max(0, fullInputCost - effectiveInputCost);

  return {
    inputCost: effectiveInputCost,
    outputCost,
    totalCost,
    cacheSavingsPerReq,
    usedCacheDiscount: hasCacheRate && cacheRatio > 0
  };
}

/**
 * Tab 1: LLM API Monthly Bill Comparator
 */
export function calculateLlmComparison(models, params = {}) {
  const dailyRequests = clampNumber(params.dailyRequests, 0, 50_000_000, DEFAULT_STATE.dailyRequests);
  const avgInputTokens = clampNumber(params.avgInputTokens, 0, 1_000_000, DEFAULT_STATE.avgInputTokens);
  const avgOutputTokens = clampNumber(params.avgOutputTokens, 0, 500_000, DEFAULT_STATE.avgOutputTokens);
  const cacheHitRatio = clampNumber(params.cacheHitRatio, 0, 95, DEFAULT_STATE.cacheHitRatio);
  const tierFilter = typeof params.tierFilter === 'string' ? params.tierFilter : 'all';

  const monthlyRequests = dailyRequests * DAYS_PER_MONTH;
  const totalMonthlyInputTokens = monthlyRequests * avgInputTokens;
  const totalMonthlyOutputTokens = monthlyRequests * avgOutputTokens;
  const totalMonthlyTokens = totalMonthlyInputTokens + totalMonthlyOutputTokens;

  const allComputed = models.map((model) => {
    const req = computeSingleRequestCost(model, avgInputTokens, avgOutputTokens, cacheHitRatio);
    const monthlyInputCost = req.inputCost * monthlyRequests;
    const monthlyOutputCost = req.outputCost * monthlyRequests;
    const monthlyCost = req.totalCost * monthlyRequests;
    const monthlyCacheSavings = req.cacheSavingsPerReq * monthlyRequests;
    const costPer1kRequests = req.totalCost * 1000;
    const blendedPerMTokens = totalMonthlyTokens > 0 ? (monthlyCost / totalMonthlyTokens) * 1e6 : 0;

    return {
      ...model,
      monthlyInputCost,
      monthlyOutputCost,
      monthlyCost,
      annualCost: monthlyCost * 12,
      monthlyCacheSavings,
      costPer1kRequests,
      blendedPerMTokens,
      usedCacheDiscount: req.usedCacheDiscount
    };
  });

  const baseline =
    allComputed.find((m) => m.id === params.baselineModelId) ||
    allComputed.find((m) => m.id === DEFAULT_STATE.baselineModelId) ||
    allComputed[0];

  const baselineMonthlyCost = baseline ? baseline.monthlyCost : 0;

  const filtered = allComputed
    .filter((m) => {
      if (tierFilter === 'all') return true;
      if (tierFilter === 'open-weight') return Boolean(m.openWeight);
      return m.tier === tierFilter;
    })
    .map((m) => {
      const savingsVsBaseline = baselineMonthlyCost - m.monthlyCost;
      const savingsPct = baselineMonthlyCost > 0 ? (savingsVsBaseline / baselineMonthlyCost) * 100 : 0;
      return {
        ...m,
        isBaseline: baseline ? m.id === baseline.id : false,
        savingsVsBaseline,
        annualSavingsVsBaseline: savingsVsBaseline * 12,
        savingsPct
      };
    })
    .sort((a, b) => a.monthlyCost - b.monthlyCost);

  const cheapest = filtered[0] || null;
  const maxCost = filtered.reduce((acc, row) => Math.max(acc, row.monthlyCost), 0);

  return {
    inputs: {
      dailyRequests,
      monthlyRequests,
      avgInputTokens,
      avgOutputTokens,
      cacheHitRatio,
      totalMonthlyInputTokens,
      totalMonthlyOutputTokens,
      totalMonthlyTokens,
      tierFilter
    },
    baseline,
    cheapest,
    maxMonthlyCost: maxCost,
    maxMonthlySavings: cheapest ? Math.max(0, baselineMonthlyCost - cheapest.monthlyCost) : 0,
    maxAnnualSavings: cheapest ? Math.max(0, (baselineMonthlyCost - cheapest.monthlyCost) * 12) : 0,
    maxSavingsPct:
      cheapest && baselineMonthlyCost > 0
        ? Math.max(0, ((baselineMonthlyCost - cheapest.monthlyCost) / baselineMonthlyCost) * 100)
        : 0,
    rows: filtered
  };
}

/**
 * Tab 2: API vs Self-Hosted GPU Break-Even Calculator
 */
export function calculateGpuBreakEven(params = {}) {
  const gpuHourlyRate = clampNumber(params.gpuHourlyRate, 0.05, 200, DEFAULT_STATE.gpuHourlyRate);
  const gpuCount = Math.round(clampNumber(params.gpuCount, 1, 128, DEFAULT_STATE.gpuCount));
  const outputTokensPerSecPerGpu = clampNumber(
    params.outputTokensPerSec,
    5,
    50000,
    DEFAULT_STATE.outputTokensPerSec
  );
  const utilizationPct = clampNumber(params.utilizationPct, 1, 100, DEFAULT_STATE.utilizationPct);
  const monthlyOverheadUsd = clampNumber(params.monthlyOverheadUsd, 0, 100_000, DEFAULT_STATE.monthlyOverheadUsd);
  const avgInputTokens = clampNumber(params.avgInputTokens, 0, 1_000_000, DEFAULT_STATE.gpuAvgInputTokens);
  const avgOutputTokens = clampNumber(params.avgOutputTokens, 1, 500_000, DEFAULT_STATE.gpuAvgOutputTokens);
  const cacheHitRatio = clampNumber(params.cacheHitRatio, 0, 95, DEFAULT_STATE.gpuCacheHitRatio);
  const currentDailyRequests = clampNumber(
    params.currentDailyRequests,
    0,
    50_000_000,
    DEFAULT_STATE.gpuCurrentDailyRequests
  );

  const apiModel = params.apiModel;
  const reqCostObj = computeSingleRequestCost(apiModel, avgInputTokens, avgOutputTokens, cacheHitRatio);
  const apiCostPerRequest = reqCostObj.totalCost;

  const gpuComputeMonthlyCost = gpuCount * gpuHourlyRate * HOURS_PER_MONTH;
  const gpuMonthlyFixedCost = gpuComputeMonthlyCost + monthlyOverheadUsd;

  const maxMonthlyOutputTokensAt100 = gpuCount * outputTokensPerSecPerGpu * SECONDS_PER_MONTH;
  const effectiveMonthlyOutputTokens = maxMonthlyOutputTokensAt100 * (utilizationPct / 100);
  const maxMonthlyRequestsAt100 = maxMonthlyOutputTokensAt100 / avgOutputTokens;
  const effectiveMonthlyRequestsCapacity = effectiveMonthlyOutputTokens / avgOutputTokens;

  const breakEvenMonthlyRequests =
    apiCostPerRequest > 0 ? gpuMonthlyFixedCost / apiCostPerRequest : Number.POSITIVE_INFINITY;
  const breakEvenDailyRequests = breakEvenMonthlyRequests / DAYS_PER_MONTH;
  const breakEvenMonthlyOutputTokens = breakEvenMonthlyRequests * avgOutputTokens;
  const breakEvenMonthlyTotalTokens = breakEvenMonthlyRequests * (avgInputTokens + avgOutputTokens);

  const requiredUtilizationForBreakEvenPct =
    maxMonthlyRequestsAt100 > 0 && Number.isFinite(breakEvenMonthlyRequests)
      ? (breakEvenMonthlyRequests / maxMonthlyRequestsAt100) * 100
      : Number.POSITIVE_INFINITY;

  const isFeasibleWithinCapacity =
    Number.isFinite(breakEvenMonthlyRequests) && breakEvenMonthlyRequests <= maxMonthlyRequestsAt100;

  const effectiveGpuCostPer1MOutputTokens =
    effectiveMonthlyOutputTokens > 0 ? (gpuMonthlyFixedCost / effectiveMonthlyOutputTokens) * 1e6 : Infinity;

  const effectiveTotalTokensAtUtil = effectiveMonthlyRequestsCapacity * (avgInputTokens + avgOutputTokens);
  const effectiveGpuCostPer1MBlendedTokens =
    effectiveTotalTokensAtUtil > 0 ? (gpuMonthlyFixedCost / effectiveTotalTokensAtUtil) * 1e6 : Infinity;

  const currentMonthlyRequests = currentDailyRequests * DAYS_PER_MONTH;
  const currentMonthlyApiCost = currentMonthlyRequests * apiCostPerRequest;
  const currentGpuNodesNeeded =
    currentMonthlyRequests > 0
      ? Math.max(1, Math.ceil(currentMonthlyRequests / Math.max(1, effectiveMonthlyRequestsCapacity)))
      : 1;
  const currentScaledGpuMonthlyCost =
    currentGpuNodesNeeded * gpuComputeMonthlyCost + monthlyOverheadUsd;
  const currentMonthlySavingsWithGpu = currentMonthlyApiCost - currentScaledGpuMonthlyCost;

  let verdict = 'api-wins-below-breakeven';
  if (!isFeasibleWithinCapacity) {
    verdict = 'api-wins-exceeds-gpu-capacity';
  } else if (currentMonthlyRequests >= breakEvenMonthlyRequests && currentMonthlySavingsWithGpu > 0) {
    verdict = 'gpu-wins';
  }

  // Generate clean curve points for the break-even SVG chart
  const chartMaxDaily = Math.max(
    1000,
    currentDailyRequests * 1.6,
    Number.isFinite(breakEvenDailyRequests)
      ? Math.min(breakEvenDailyRequests * 1.8, (maxMonthlyRequestsAt100 / DAYS_PER_MONTH) * 1.4)
      : (maxMonthlyRequestsAt100 / DAYS_PER_MONTH) * 1.2
  );
  const steps = 10;
  const curvePoints = [];
  for (let i = 0; i <= steps; i++) {
    const dReq = (chartMaxDaily / steps) * i;
    const mReq = dReq * DAYS_PER_MONTH;
    curvePoints.push({
      dailyRequests: Math.round(dReq),
      monthlyRequests: Math.round(mReq),
      apiMonthlyUsd: mReq * apiCostPerRequest,
      gpuMonthlyUsd: gpuMonthlyFixedCost
    });
  }

  return {
    inputs: {
      gpuHourlyRate,
      gpuCount,
      outputTokensPerSecPerGpu,
      utilizationPct,
      monthlyOverheadUsd,
      avgInputTokens,
      avgOutputTokens,
      cacheHitRatio,
      currentDailyRequests
    },
    apiModel,
    apiCostPerRequest,
    gpuComputeMonthlyCost,
    gpuMonthlyFixedCost,
    maxMonthlyOutputTokensAt100,
    effectiveMonthlyOutputTokens,
    maxMonthlyRequestsAt100,
    effectiveMonthlyRequestsCapacity,
    effectiveDailyRequestsCapacity: effectiveMonthlyRequestsCapacity / DAYS_PER_MONTH,
    breakEvenMonthlyRequests,
    breakEvenDailyRequests,
    breakEvenMonthlyOutputTokens,
    breakEvenMonthlyTotalTokens,
    requiredUtilizationForBreakEvenPct,
    isFeasibleWithinCapacity,
    effectiveGpuCostPer1MOutputTokens,
    effectiveGpuCostPer1MBlendedTokens,
    currentMonthlyRequests,
    currentMonthlyApiCost,
    currentGpuNodesNeeded,
    currentScaledGpuMonthlyCost,
    currentMonthlySavingsWithGpu,
    verdict,
    chartMaxDaily,
    curvePoints
  };
}

/**
 * Tab 3: AI Voice / TTS & Agent Workflow Cost Estimator
 */
export function calculateTtsComparison(ttsConfig, llmModels, params = {}) {
  const monthlyChars = clampNumber(params.monthlyChars, 0, 1_000_000_000, DEFAULT_STATE.ttsMonthlyChars);
  const charsPerMinute = clampNumber(params.charsPerMinute, 300, 2000, DEFAULT_STATE.ttsCharsPerMinute);
  const selfHostMode = params.selfHostMode === 'dedicated' ? 'dedicated' : 'batch';
  const rtx4090HourlyRate = clampNumber(params.rtx4090HourlyRate, 0.1, 10, DEFAULT_STATE.ttsGpuHourlyRate);
  const includeAgentStack = Boolean(params.includeAgentStack);
  const agentTurnsPerMin = clampNumber(params.agentTurnsPerMin, 1, 20, DEFAULT_STATE.ttsAgentTurnsPerMin);

  const estimatedAudioMinutes = monthlyChars / charsPerMinute;
  const estimatedAudioHours = estimatedAudioMinutes / 60;

  const rows = ttsConfig.providers.map((provider) => {
    if (provider.type === 'commercial-api') {
      const monthlyCost = (monthlyChars / 1000) * provider.pricePer1kChars;
      const costPer1kChars = provider.pricePer1kChars;
      const costPerAudioHour = estimatedAudioHours > 0 ? monthlyCost / estimatedAudioHours : 0;
      return {
        ...provider,
        monthlyCost,
        costPer1kChars,
        costPerAudioHour,
        computeHoursNeeded: null,
        gpusRequired: null,
        modeLabel: 'Pay-per-character API'
      };
    }

    // Self-hosted open-weight TTS on RTX 4090
    const rawHours = monthlyChars > 0 ? monthlyChars / provider.charsPerSecOn4090 / 3600 : 0;
    const coldStartFactor = 1.25;
    const computeHoursNeeded = monthlyChars > 0 ? Math.max(0.5, rawHours * coldStartFactor) : 0;
    const storageUsd = monthlyChars > 0 ? Number(provider.storageMonthlyUsd || 5) : 0;

    let gpusRequired = monthlyChars > 0 ? 1 : 0;
    let monthlyCost = 0;
    let modeLabel = '';

    if (selfHostMode === 'dedicated') {
      gpusRequired = monthlyChars > 0 ? Math.max(1, Math.ceil(rawHours / (HOURS_PER_MONTH * 0.6))) : 0;
      monthlyCost = gpusRequired * rtx4090HourlyRate * HOURS_PER_MONTH + storageUsd;
      modeLabel = `24/7 Dedicated (${gpusRequired}× RTX 4090)`;
    } else {
      monthlyCost = computeHoursNeeded * rtx4090HourlyRate + storageUsd;
      modeLabel = `On-Demand Batch (${computeHoursNeeded.toFixed(1)} GPU-hrs)`;
    }

    const costPer1kChars = monthlyChars > 0 ? (monthlyCost / monthlyChars) * 1000 : 0;
    const costPerAudioHour = estimatedAudioHours > 0 ? monthlyCost / estimatedAudioHours : 0;

    return {
      ...provider,
      gpuHourlyUsd: rtx4090HourlyRate,
      monthlyCost,
      costPer1kChars,
      costPerAudioHour,
      computeHoursNeeded,
      gpusRequired,
      modeLabel
    };
  });

  rows.sort((a, b) => a.monthlyCost - b.monthlyCost);

  // Voice Agent Full-Stack Calculation (STT + LLM Brain + TTS)
  const selectedVoice =
    rows.find((r) => r.id === params.selectedVoiceId) ||
    rows.find((r) => r.id === DEFAULT_STATE.ttsSelectedVoiceId) ||
    rows[0];

  const agentLlm =
    llmModels.find((m) => m.id === params.agentLlmId) ||
    llmModels.find((m) => m.id === DEFAULT_STATE.ttsAgentLlmId) ||
    llmModels[0];

  const sttUsdPerHour = Number(ttsConfig?.sttReference?.usdPerHour || 0.22);
  const sttMonthlyUsd = estimatedAudioHours * sttUsdPerHour;

  // Typical voice agent turn: 1,200 input tokens (system prompt + conversation history, 60% cached), 150 output tokens
  const totalAgentTurns = estimatedAudioMinutes * agentTurnsPerMin;
  const llmTurnCost = computeSingleRequestCost(agentLlm, 1200, 150, 60).totalCost;
  const llmMonthlyUsd = totalAgentTurns * llmTurnCost;
  const ttsMonthlyUsd = selectedVoice ? selectedVoice.monthlyCost : 0;
  const totalAgentMonthlyUsd = sttMonthlyUsd + llmMonthlyUsd + ttsMonthlyUsd;
  const costPerAgentMinuteUsd =
    estimatedAudioMinutes > 0 ? totalAgentMonthlyUsd / estimatedAudioMinutes : 0;

  return {
    inputs: {
      monthlyChars,
      charsPerMinute,
      selfHostMode,
      rtx4090HourlyRate,
      includeAgentStack,
      agentTurnsPerMin
    },
    estimatedAudioMinutes,
    estimatedAudioHours,
    maxMonthlyCost: rows.reduce((acc, r) => Math.max(acc, r.monthlyCost), 0),
    rows,
    agentStack: {
      enabled: includeAgentStack,
      sttProvider: ttsConfig?.sttReference?.provider || 'ElevenLabs Scribe v3 Live',
      sttUsdPerHour,
      sttMonthlyUsd,
      llmModel: agentLlm,
      totalAgentTurns,
      llmMonthlyUsd,
      voiceProvider: selectedVoice,
      ttsMonthlyUsd,
      totalAgentMonthlyUsd,
      costPerAgentMinuteUsd
    }
  };
}

const VALID_TABS = new Set(['llm', 'gpu', 'tts']);
const VALID_FILTERS = new Set(['all', 'frontier', 'mid-tier', 'budget', 'ultra-budget', 'open-weight']);
const VALID_TTS_MODES = new Set(['batch', 'dedicated']);

/**
 * Serializes calculator state into a compact, shareable URL hash string.
 */
export function encodeStateToHash(state) {
  const s = { ...DEFAULT_STATE, ...state };
  const params = new URLSearchParams();
  params.set('tab', VALID_TABS.has(s.tab) ? s.tab : 'llm');
  params.set('req', String(Math.round(s.dailyRequests)));
  params.set('in', String(Math.round(s.avgInputTokens)));
  params.set('out', String(Math.round(s.avgOutputTokens)));
  params.set('cache', String(Math.round(s.cacheHitRatio)));
  params.set('base', String(s.baselineModelId));
  params.set('tier', String(s.tierFilter));
  params.set('gtier', String(s.gpuTierId));
  params.set('gprov', String(s.gpuProviderId));
  params.set('grate', String(Number(s.gpuHourlyRate).toFixed(2)));
  params.set('gcnt', String(Math.round(s.gpuCount)));
  params.set('gtps', String(Math.round(s.outputTokensPerSec)));
  params.set('gutil', String(Math.round(s.utilizationPct)));
  params.set('govh', String(Math.round(s.monthlyOverheadUsd)));
  params.set('gmod', String(s.gpuCompareModelId));
  params.set('greq', String(Math.round(s.gpuCurrentDailyRequests)));
  params.set('tchr', String(Math.round(s.ttsMonthlyChars)));
  params.set('tmod', VALID_TTS_MODES.has(s.ttsSelfHostMode) ? s.ttsSelfHostMode : 'batch');
  params.set('tllm', String(s.ttsAgentLlmId));
  params.set('tvoi', String(s.ttsSelectedVoiceId));
  return `#${params.toString()}`;
}

/**
 * Safely decodes & clamps state from a URL hash string.
 */
export function decodeStateFromHash(hashString, defaults = DEFAULT_STATE) {
  const result = { ...defaults };
  if (typeof hashString !== 'string' || !hashString.trim()) return result;

  const raw = hashString.startsWith('#') ? hashString.slice(1) : hashString;
  const params = new URLSearchParams(raw);

  const tab = params.get('tab');
  if (tab && VALID_TABS.has(tab)) result.tab = tab;

  if (params.has('req')) result.dailyRequests = clampNumber(params.get('req'), 0, 50_000_000, result.dailyRequests);
  if (params.has('in')) {
    const v = clampNumber(params.get('in'), 0, 1_000_000, result.avgInputTokens);
    result.avgInputTokens = v;
    result.gpuAvgInputTokens = v;
  }
  if (params.has('out')) {
    const v = clampNumber(params.get('out'), 1, 500_000, result.avgOutputTokens);
    result.avgOutputTokens = v;
    result.gpuAvgOutputTokens = v;
  }
  if (params.has('cache')) {
    const v = clampNumber(params.get('cache'), 0, 95, result.cacheHitRatio);
    result.cacheHitRatio = v;
    result.gpuCacheHitRatio = v;
  }
  if (params.get('base')) result.baselineModelId = params.get('base').slice(0, 120);
  if (params.has('tier') && VALID_FILTERS.has(params.get('tier'))) result.tierFilter = params.get('tier');

  if (params.get('gtier')) result.gpuTierId = params.get('gtier').slice(0, 60);
  if (params.get('gprov')) result.gpuProviderId = params.get('gprov').slice(0, 60);
  if (params.has('grate')) result.gpuHourlyRate = clampNumber(params.get('grate'), 0.05, 200, result.gpuHourlyRate);
  if (params.has('gcnt')) result.gpuCount = Math.round(clampNumber(params.get('gcnt'), 1, 128, result.gpuCount));
  if (params.has('gtps')) result.outputTokensPerSec = clampNumber(params.get('gtps'), 5, 50000, result.outputTokensPerSec);
  if (params.has('gutil')) result.utilizationPct = clampNumber(params.get('gutil'), 1, 100, result.utilizationPct);
  if (params.has('govh')) result.monthlyOverheadUsd = clampNumber(params.get('govh'), 0, 100_000, result.monthlyOverheadUsd);
  if (params.get('gmod')) result.gpuCompareModelId = params.get('gmod').slice(0, 120);
  if (params.has('greq')) result.gpuCurrentDailyRequests = clampNumber(params.get('greq'), 0, 50_000_000, result.gpuCurrentDailyRequests);

  if (params.has('tchr')) result.ttsMonthlyChars = clampNumber(params.get('tchr'), 0, 1_000_000_000, result.ttsMonthlyChars);
  if (params.has('tmod') && VALID_TTS_MODES.has(params.get('tmod'))) result.ttsSelfHostMode = params.get('tmod');
  if (params.get('tllm')) result.ttsAgentLlmId = params.get('tllm').slice(0, 120);
  if (params.get('tvoi')) result.ttsSelectedVoiceId = params.get('tvoi').slice(0, 80);

  return result;
}
