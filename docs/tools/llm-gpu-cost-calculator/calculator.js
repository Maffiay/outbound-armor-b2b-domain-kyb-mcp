/**
 * calculator.js
 * Client-side controller for the 2026-2027 LLM API & GPU Cloud Real-Cost Calculator.
 * Zero external dependencies, strict HTML escaping on all dynamic strings,
 * instant URL-hash synchronization, CSV export, and crisp SVG/HTML charts.
 */

import {
  DEFAULT_STATE,
  HOURS_PER_MONTH,
  calculateGpuBreakEven,
  calculateLlmComparison,
  calculateTtsComparison,
  decodeStateFromHash,
  encodeStateToHash
} from './calculator-core.js';

import {
  FTC_DISCLOSURE_FULL,
  FTC_DISCLOSURE_SHORT,
  resolvePartnerLink
} from './affiliate-config.js';

let pricingData = null;
let state = { ...DEFAULT_STATE };
let latestResults = { llm: null, gpu: null, tts: null };

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtUsd(amount, decimals = 2) {
  if (!Number.isFinite(amount)) return '∞';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1000) {
    return `${sign}$${abs.toLocaleString('en-US', {
      minimumFractionDigits: abs >= 10000 ? 0 : decimals,
      maximumFractionDigits: abs >= 10000 ? 0 : decimals
    })}`;
  }
  if (abs > 0 && abs < 0.01) {
    return `${sign}$${abs.toFixed(4)}`;
  }
  return `${sign}$${abs.toFixed(decimals)}`;
}

function fmtCompact(num) {
  if (!Number.isFinite(num)) return '∞';
  const abs = Math.abs(num);
  if (abs >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${(num / 1e3).toFixed(1)}K`;
  return Math.round(num).toLocaleString('en-US');
}

function fmtRate(val) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '—';
  const n = Number(val);
  if (n === 0) return '$0.00';
  if (n < 0.01) return `$${n.toFixed(4)}`;
  if (n < 1) return `$${n.toFixed(3)}`;
  return `$${n.toFixed(2)}`;
}

function tierBadgeHtml(tier, openWeight) {
  const map = {
    'ultra-budget': ['Ultra-Flash', 'badge-emerald'],
    budget: ['Budget', 'badge-indigo'],
    'mid-tier': ['Mid-Tier', 'badge-slate'],
    frontier: ['Frontier', 'badge-amber']
  };
  const [label, cls] = map[tier] || [tier, 'badge-slate'];
  const ow = openWeight ? ' <span class="badge badge-slate">Open</span>' : '';
  return `<span class="badge ${cls}">${escapeHtml(label)}</span>${ow}`;
}

function showToast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.remove('visible'), 2400);
}

function syncHash() {
  const nextHash = encodeStateToHash(state);
  if (window.location.hash !== nextHash) {
    try {
      window.history.replaceState(null, '', nextHash);
    } catch {
      // Fallback for restricted environments
    }
  }
}

function setActiveTab(tabId, skipHashSync = false) {
  state.tab = tabId;
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const selected = btn.dataset.tab === tabId;
    btn.setAttribute('aria-selected', selected ? 'true' : 'false');
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `panel-${tabId}`);
  });
  if (!skipHashSync) syncHash();
}

function renderPartnerCards(containerId, slotConfigs) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = slotConfigs
    .map(({ slotId, pitch }) => {
      const link = resolvePartnerLink(slotId);
      if (!link) return '';
      return `
        <article class="partner-card">
          <div>
            <span class="badge badge-indigo">${escapeHtml(link.category)}</span>
            <h4>${escapeHtml(link.name)}</h4>
            <p>${escapeHtml(pitch)}</p>
          </div>
          <div class="partner-footer">
            <span class="disclosure-tag">${escapeHtml(link.disclosureTag)}</span>
            <a class="btn btn-sm btn-primary" href="${escapeHtml(link.href)}" target="_blank" rel="${escapeHtml(link.rel)}">
              ${escapeHtml(link.ctaLabel)} →
            </a>
          </div>
        </article>
      `;
    })
    .join('');
}

function populateSelects() {
  const models = pricingData.llmModels;
  const modelOptionsHtml = models
    .map(
      (m) =>
        `<option value="${escapeHtml(m.id)}">${escapeHtml(m.lab)}: ${escapeHtml(m.name)} (${fmtRate(m.inputPerM)} / ${fmtRate(m.outputPerM)})</option>`
    )
    .join('');

  document.getElementById('llm-baseline-model').innerHTML = modelOptionsHtml;
  document.getElementById('gpu-compare-model').innerHTML = modelOptionsHtml;
  document.getElementById('tts-llm-select').innerHTML = modelOptionsHtml;

  const gpuTiers = pricingData.gpu.gpuTiers;
  document.getElementById('gpu-tier-select').innerHTML = gpuTiers
    .map((t) => `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)}</option>`)
    .join('');

  const ttsProviders = pricingData.tts.providers;
  document.getElementById('tts-voice-select').innerHTML = ttsProviders
    .map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`)
    .join('');
}

function populateGpuProviderSelect(tierId, preferredProviderId = null) {
  const tier =
    pricingData.gpu.gpuTiers.find((t) => t.id === tierId) || pricingData.gpu.gpuTiers[0];
  const select = document.getElementById('gpu-provider-select');
  select.innerHTML = tier.providers
    .map(
      (p) =>
        `<option value="${escapeHtml(p.providerId)}">${escapeHtml(p.providerName)} — $${p.hourlyUsd.toFixed(2)}/hr (${escapeHtml(p.tierLabel)})</option>`
    )
    .join('');

  const chosen =
    tier.providers.find((p) => p.providerId === preferredProviderId) || tier.providers[0];
  select.value = chosen.providerId;
  state.gpuTierId = tier.id;
  state.gpuProviderId = chosen.providerId;
  document.getElementById('gpu-tier-hint').textContent = tier.bestFor;
  document.getElementById('gpu-provider-tier-name').textContent = tier.shortName;
  return { tier, chosen };
}

function applyStateToInputs() {
  // Tab 1
  document.getElementById('llm-daily-req').value = state.dailyRequests;
  document.getElementById('llm-daily-req-range').value = Math.min(500000, Math.max(500, state.dailyRequests));
  document.getElementById('llm-in-tok').value = state.avgInputTokens;
  document.getElementById('llm-out-tok').value = state.avgOutputTokens;
  document.getElementById('llm-cache-ratio').value = state.cacheHitRatio;
  document.getElementById('llm-baseline-model').value = state.baselineModelId;
  document.getElementById('llm-tier-filter').value = state.tierFilter;

  // Tab 2
  document.getElementById('gpu-tier-select').value = state.gpuTierId;
  populateGpuProviderSelect(state.gpuTierId, state.gpuProviderId);
  document.getElementById('gpu-hourly-rate').value = state.gpuHourlyRate;
  document.getElementById('gpu-count').value = state.gpuCount;
  document.getElementById('gpu-tps').value = state.outputTokensPerSec;
  document.getElementById('gpu-tps-range').value = Math.min(4000, Math.max(50, state.outputTokensPerSec));
  document.getElementById('gpu-util').value = state.utilizationPct;
  document.getElementById('gpu-compare-model').value = state.gpuCompareModelId;
  document.getElementById('gpu-current-req').value = state.gpuCurrentDailyRequests;
  document.getElementById('gpu-in-tok').value = state.gpuAvgInputTokens;
  document.getElementById('gpu-out-tok').value = state.gpuAvgOutputTokens;
  document.getElementById('gpu-overhead').value = state.monthlyOverheadUsd;

  // Tab 3
  document.getElementById('tts-chars').value = state.ttsMonthlyChars;
  document.getElementById('tts-chars-range').value = Math.min(25000000, Math.max(100000, state.ttsMonthlyChars));
  document.getElementById('tts-gpu-rate').value = state.ttsGpuHourlyRate;
  document.getElementById('tts-include-agent').checked = state.ttsIncludeAgentStack;
  document.getElementById('tts-voice-select').value = state.ttsSelectedVoiceId;
  document.getElementById('tts-llm-select').value = state.ttsAgentLlmId;
  document.getElementById('tts-turns-min').value = state.ttsAgentTurnsPerMin;
  document.getElementById('tts-mode-batch').classList.toggle('active', state.ttsSelfHostMode === 'batch');
  document.getElementById('tts-mode-dedicated').classList.toggle('active', state.ttsSelfHostMode === 'dedicated');
}

function formatModelTitle(model) {
  if (!model) return '—';
  const lab = String(model.lab || '').trim();
  const name = String(model.name || '').trim();
  if (!lab || name.toLowerCase().startsWith(lab.toLowerCase())) return name;
  return `${lab} ${name}`;
}

function renderTab1() {
  const res = calculateLlmComparison(pricingData.llmModels, {
    dailyRequests: state.dailyRequests,
    avgInputTokens: state.avgInputTokens,
    avgOutputTokens: state.avgOutputTokens,
    cacheHitRatio: state.cacheHitRatio,
    baselineModelId: state.baselineModelId,
    tierFilter: state.tierFilter
  });
  latestResults.llm = res;

  document.getElementById('llm-monthly-req-label').textContent = `${fmtCompact(res.inputs.monthlyRequests)} / mo`;
  document.getElementById('llm-cache-label').textContent = `${res.inputs.cacheHitRatio}%`;
  document.getElementById('llm-visible-count').textContent = `${res.rows.length} live models`;

  document.getElementById('kpi-llm-baseline').textContent = fmtUsd(res.baseline?.monthlyCost || 0);
  document.getElementById('kpi-llm-baseline-name').textContent = formatModelTitle(res.baseline);

  document.getElementById('kpi-llm-cheapest').textContent = fmtUsd(res.cheapest?.monthlyCost || 0);
  document.getElementById('kpi-llm-cheapest-name').textContent = formatModelTitle(res.cheapest);

  document.getElementById('kpi-llm-savings').textContent = fmtUsd(res.maxMonthlySavings);
  document.getElementById('kpi-llm-savings-sub').textContent = `${res.maxSavingsPct.toFixed(1)}% off (${fmtUsd(res.maxAnnualSavings, 0)}/yr)`;

  document.getElementById('kpi-llm-tokens').textContent = fmtCompact(res.inputs.totalMonthlyTokens);
  document.getElementById('kpi-llm-tokens-sub').textContent = `${fmtCompact(res.inputs.totalMonthlyInputTokens)} in · ${fmtCompact(res.inputs.totalMonthlyOutputTokens)} out`;

  // Bar Chart (show top 12 + ensure baseline is always visible)
  const topRows = res.rows.slice(0, 12);
  if (res.baseline && !topRows.some((r) => r.id === res.baseline.id)) {
    const baseRow = res.rows.find((r) => r.id === res.baseline.id);
    if (baseRow) topRows.push(baseRow);
  }
  const maxBar = Math.max(1e-9, ...topRows.map((r) => r.monthlyCost));

  document.getElementById('llm-bar-chart').innerHTML = topRows
    .map((row, idx) => {
      const pct = Math.max(1.5, (row.monthlyCost / maxBar) * 100);
      const isWinner = idx === 0 && !row.isBaseline;
      const rowCls = row.isBaseline ? 'is-baseline' : isWinner ? 'is-winner' : '';
      const fillCls = row.isBaseline
        ? ''
        : isWinner
          ? 'fill-emerald'
          : row.monthlyCost > (res.baseline?.monthlyCost || Infinity)
            ? 'fill-rose'
            : 'fill-slate';
      let deltaHtml = '<span class="bar-delta delta-base">Baseline</span>';
      if (!row.isBaseline) {
        if (row.savingsVsBaseline >= 0) {
          deltaHtml = `<span class="bar-delta delta-save">Save ${row.savingsPct.toFixed(1)}%</span>`;
        } else {
          deltaHtml = `<span class="bar-delta delta-more">+${Math.abs(row.savingsPct).toFixed(0)}% more</span>`;
        }
      }
      return `
        <div class="bar-row ${rowCls}">
          <div class="bar-label">
            <div class="bar-model-name" title="${escapeHtml(row.fullName)}">${escapeHtml(row.name)}</div>
            <div class="bar-model-sub">
              <span>${escapeHtml(row.lab)}</span>
              <span>·</span>
              <span>${fmtCompact(row.contextLength)} ctx</span>
            </div>
          </div>
          <div class="bar-track" aria-hidden="true">
            <div class="bar-fill ${fillCls}" style="width:${pct.toFixed(2)}%"></div>
          </div>
          <div class="bar-amount">
            ${fmtUsd(row.monthlyCost)}
            ${deltaHtml}
          </div>
        </div>
      `;
    })
    .join('');

  // Full Rate Card Table
  document.getElementById('llm-table-body').innerHTML = res.rows
    .map((row) => {
      const deltaCell = row.isBaseline
        ? '<span class="badge badge-indigo">Baseline</span>'
        : Math.abs(row.savingsVsBaseline) < 0.005
          ? '<span style="color:#64748b;">$0.00 (Same)</span>'
          : row.savingsVsBaseline > 0
            ? `<span class="delta-save">-${fmtUsd(row.savingsVsBaseline)} (${row.savingsPct.toFixed(1)}%)</span>`
            : `<span class="delta-more">+${fmtUsd(Math.abs(row.savingsVsBaseline))}</span>`;
      const cacheStr =
        row.cacheReadPerM !== null ? fmtRate(row.cacheReadPerM) : '<span style="color:#94a3b8;">n/a</span>';
      return `
        <tr class="${row.isBaseline ? 'row-highlight' : ''}">
          <td>
            <strong>${escapeHtml(row.name)}</strong>
            <span class="model-cell-id">${escapeHtml(row.id)}</span>
          </td>
          <td>${tierBadgeHtml(row.tier, row.openWeight)}</td>
          <td class="num">${fmtRate(row.inputPerM)}</td>
          <td class="num">${fmtRate(row.outputPerM)}</td>
          <td class="num">${cacheStr}</td>
          <td class="num">${fmtUsd(row.costPer1kRequests, 3)}</td>
          <td class="num"><strong>${fmtUsd(row.monthlyCost)}</strong></td>
          <td class="num">${deltaCell}</td>
        </tr>
      `;
    })
    .join('');

  renderPartnerCards('llm-partner-grid', [
    {
      slotId: 'novita',
      pitch: `Cut open-weight inference spend on DeepSeek V4.1, Tencent Hy4.1 & Qwen4 with Novita AI serverless APIs and on-demand RTX 4090 / H100 GPUs.`
    },
    {
      slotId: 'digitalocean',
      pitch: `Run private, predictable GPU Droplets (HGX H100, RTX 6000 Ada) alongside managed Postgres and Kubernetes without hyperscaler egress surprises.`
    },
    {
      slotId: 'cloudways',
      pitch: `Deploy production AI wrapper apps, prompt queues, and webhook workers on managed cloud servers with zero sysadmin overhead.`
    }
  ]);
}

function buildBreakEvenSvg(res) {
  const width = 760;
  const height = 285;
  const pad = { top: 24, right: 28, bottom: 44, left: 74 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxX = Math.max(1, res.chartMaxDaily);
  const maxApiAtEdge = maxX * 30 * res.apiCostPerRequest;
  const maxY = Math.max(100, res.gpuMonthlyFixedCost * 1.45, maxApiAtEdge * 1.08);

  const sx = (x) => pad.left + (Math.min(maxX, Math.max(0, x)) / maxX) * plotW;
  const sy = (y) => pad.top + plotH - (Math.min(maxY, Math.max(0, y)) / maxY) * plotH;

  // Gridlines (4 horizontal)
  let gridSvg = '';
  for (let i = 0; i <= 4; i++) {
    const val = (maxY / 4) * i;
    const y = sy(val);
    gridSvg += `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-width="1" />`;
    gridSvg += `<text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#64748b">${escapeHtml(fmtUsd(val, 0))}</text>`;
  }

  // X ticks (4 intervals)
  for (let i = 0; i <= 4; i++) {
    const val = (maxX / 4) * i;
    const x = sx(val);
    gridSvg += `<text x="${x.toFixed(1)}" y="${height - 14}" text-anchor="middle" font-size="11" fill="#64748b">${escapeHtml(fmtCompact(val))}/d</text>`;
  }

  // Lines
  const apiPath = `M ${sx(0).toFixed(1)} ${sy(0).toFixed(1)} L ${sx(maxX).toFixed(1)} ${sy(maxApiAtEdge).toFixed(1)}`;
  const gpuY = sy(res.gpuMonthlyFixedCost);
  const gpuPath = `M ${sx(0).toFixed(1)} ${gpuY.toFixed(1)} L ${sx(maxX).toFixed(1)} ${gpuY.toFixed(1)}`;

  // Break-even marker if inside chart bounds
  let beMarker = '';
  let shadedWinZone = '';
  if (Number.isFinite(res.breakEvenDailyRequests) && res.breakEvenDailyRequests <= maxX) {
    const bx = sx(res.breakEvenDailyRequests);
    const by = gpuY;
    // Shaded green zone to right of break-even
    shadedWinZone = `<rect x="${bx.toFixed(1)}" y="${pad.top}" width="${(width - pad.right - bx).toFixed(1)}" height="${plotH}" fill="#10b981" fill-opacity="0.06" />`;
    const beLabel = `Break-Even: ${fmtCompact(res.breakEvenDailyRequests)} req/d`;
    const boxW = Math.max(148, beLabel.length * 6.8 + 16);
    const placeRight = bx + 12 + boxW < width - pad.right;
    const boxX = placeRight ? bx + 10 : Math.max(pad.left + 4, bx - boxW - 10);
    // Place badge cleanly below the horizontal GPU line if near bottom? No, below GPU line if enough room, else above-left away from rising API curve
    const belowY = by + 10;
    const boxY = belowY + 22 < pad.top + plotH ? belowY : Math.max(pad.top + 4, by - 32);
    beMarker = `
      <line x1="${bx.toFixed(1)}" y1="${pad.top}" x2="${bx.toFixed(1)}" y2="${pad.top + plotH}" stroke="#059669" stroke-dasharray="4 4" stroke-width="1.5" />
      <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="6" fill="#059669" stroke="#ffffff" stroke-width="2.5" />
      <rect x="${boxX.toFixed(1)}" y="${boxY.toFixed(1)}" width="${boxW.toFixed(1)}" height="22" rx="5" fill="#ecfdf5" stroke="#6ee7b7" stroke-width="1" />
      <text x="${(boxX + boxW / 2).toFixed(1)}" y="${(boxY + 14.5).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#065f46">
        ${escapeHtml(beLabel)}
      </text>
    `;
  }

  // Current daily workload marker
  let curMarker = '';
  if (res.inputs.currentDailyRequests > 0 && res.inputs.currentDailyRequests <= maxX) {
    const cx = sx(res.inputs.currentDailyRequests);
    const cy = sy(res.currentMonthlyApiCost);
    const curLabel = `Your Load: ${fmtCompact(res.inputs.currentDailyRequests)}/d (${fmtUsd(res.currentMonthlyApiCost, 0)}/mo)`;
    const cBoxW = Math.max(166, curLabel.length * 6.4 + 16);
    const cBoxX = Math.min(width - pad.right - cBoxW - 4, Math.max(pad.left + 4, cx - cBoxW / 2));
    const cBoxY = Math.max(pad.top + 4, cy - 32);
    curMarker = `
      <line x1="${cx.toFixed(1)}" y1="${pad.top}" x2="${cx.toFixed(1)}" y2="${pad.top + plotH}" stroke="#f59e0b" stroke-dasharray="3 3" stroke-width="1.6" />
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5.5" fill="#f59e0b" stroke="#ffffff" stroke-width="2" />
      <rect x="${cBoxX.toFixed(1)}" y="${cBoxY.toFixed(1)}" width="${cBoxW.toFixed(1)}" height="22" rx="5" fill="#fffbeb" stroke="#fcd34d" stroke-width="1" />
      <text x="${(cBoxX + cBoxW / 2).toFixed(1)}" y="${(cBoxY + 14.5).toFixed(1)}" text-anchor="middle" font-size="10.8" font-weight="700" fill="#92400e">
        ${escapeHtml(curLabel)}
      </text>
    `;
  }

  return `
    <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="API vs Self-Hosted GPU monthly spend crossover chart">
      ${shadedWinZone}
      ${gridSvg}
      <path d="${apiPath}" fill="none" stroke="#4f46e5" stroke-width="3" stroke-linecap="round" />
      <path d="${gpuPath}" fill="none" stroke="#059669" stroke-width="3" stroke-linecap="round" />
      ${beMarker}
      ${curMarker}
      <text x="${pad.left + plotW / 2}" y="${height - 1}" text-anchor="middle" font-size="11" font-weight="600" fill="#475569">Daily Request Volume (Requests / Day)</text>
    </svg>
  `;
}

function renderTab2() {
  const apiModel =
    pricingData.llmModels.find((m) => m.id === state.gpuCompareModelId) || pricingData.llmModels[0];

  const res = calculateGpuBreakEven({
    gpuHourlyRate: state.gpuHourlyRate,
    gpuCount: state.gpuCount,
    outputTokensPerSec: state.outputTokensPerSec,
    utilizationPct: state.utilizationPct,
    monthlyOverheadUsd: state.monthlyOverheadUsd,
    apiModel,
    avgInputTokens: state.gpuAvgInputTokens,
    avgOutputTokens: state.gpuAvgOutputTokens,
    cacheHitRatio: state.gpuCacheHitRatio,
    currentDailyRequests: state.gpuCurrentDailyRequests
  });
  latestResults.gpu = res;

  document.getElementById('gpu-tps-label').textContent = `${Math.round(res.inputs.outputTokensPerSecPerGpu).toLocaleString('en-US')} tok/s`;
  document.getElementById('gpu-util-label').textContent = `${res.inputs.utilizationPct}%`;
  document.getElementById('gpu-current-req-label').textContent = `${fmtCompact(res.currentMonthlyRequests)} / mo`;

  // Verdict Banner
  const banner = document.getElementById('gpu-verdict-banner');
  const vTitle = document.getElementById('gpu-verdict-title');
  const vDesc = document.getElementById('gpu-verdict-desc');
  const vBadge = document.getElementById('gpu-verdict-badge');

  banner.classList.remove('gpu-wins', 'api-wins', 'capacity-warn');
  if (res.verdict === 'gpu-wins') {
    banner.classList.add('gpu-wins');
    vTitle.textContent = `Self-Hosted GPU Wins — Save ${fmtUsd(res.currentMonthlySavingsWithGpu)}/mo at ${fmtCompact(res.inputs.currentDailyRequests)} req/day`;
    vDesc.textContent = `Your workload (${fmtUsd(res.currentMonthlyApiCost)}/mo on ${apiModel.name} API) exceeds the ${fmtCompact(res.breakEvenDailyRequests)} req/day break-even point. Needs ${res.currentGpuNodesNeeded} cluster node(s) (${fmtUsd(res.currentScaledGpuMonthlyCost)}/mo total).`;
    vBadge.className = 'badge badge-emerald';
    vBadge.textContent = 'GPU Self-Host Wins';
  } else if (res.verdict === 'api-wins-exceeds-gpu-capacity') {
    banner.classList.add('capacity-warn');
    vTitle.textContent = `API Wins — ${apiModel.name} Is Cheaper Than Your GPU Max Throughput`;
    vDesc.textContent = `Breaking even requires ${fmtCompact(res.breakEvenDailyRequests)} req/day (${res.requiredUtilizationForBreakEvenPct.toFixed(0)}% utilization), which exceeds this cluster's 100% decode ceiling (${fmtCompact(res.maxMonthlyRequestsAt100 / 30)} req/day). Stick to per-token API or increase batched tok/s.`;
    vBadge.className = 'badge badge-amber';
    vBadge.textContent = 'API Beats Max GPU Capacity';
  } else {
    banner.classList.add('api-wins');
    vTitle.textContent = `Stay on API for Now — Break-Even Starts at ${fmtCompact(res.breakEvenDailyRequests)} req/day`;
    vDesc.textContent = `At ${fmtCompact(res.inputs.currentDailyRequests)} req/day, ${apiModel.name} API costs ${fmtUsd(res.currentMonthlyApiCost)}/mo vs ${fmtUsd(res.gpuMonthlyFixedCost)}/mo fixed GPU spend (API saves ${fmtUsd(Math.abs(res.currentMonthlySavingsWithGpu))}/mo). Self-hosting pays off above ${res.requiredUtilizationForBreakEvenPct.toFixed(1)}% utilization.`;
    vBadge.className = 'badge badge-indigo';
    vBadge.textContent = 'Pay-Per-Token API Wins';
  }

  // KPI Cards
  document.getElementById('kpi-gpu-be-daily').textContent = fmtCompact(res.breakEvenDailyRequests);
  document.getElementById('kpi-gpu-be-monthly').textContent = `${fmtCompact(res.breakEvenMonthlyRequests)} req/mo (${fmtCompact(res.breakEvenMonthlyTotalTokens)} tok)`;
  document.getElementById('kpi-gpu-fixed').textContent = fmtUsd(res.gpuMonthlyFixedCost);
  document.getElementById('kpi-gpu-fixed-sub').textContent = `${res.inputs.gpuCount}× $${res.inputs.gpuHourlyRate.toFixed(2)}/h × ${HOURS_PER_MONTH}h + $${res.inputs.monthlyOverheadUsd}`;
  document.getElementById('kpi-gpu-eff-tok').textContent = fmtRate(res.effectiveGpuCostPer1MOutputTokens);
  document.getElementById('kpi-gpu-eff-sub').textContent = `at ${res.inputs.utilizationPct}% util vs ${fmtRate(apiModel.outputPerM)} API out`;
  document.getElementById('kpi-gpu-req-util').textContent = Number.isFinite(res.requiredUtilizationForBreakEvenPct)
    ? `${res.requiredUtilizationForBreakEvenPct.toFixed(1)}%`
    : '∞';
  document.getElementById('kpi-gpu-capacity-sub').textContent = res.isFeasibleWithinCapacity
    ? `Feasible (max ${fmtCompact(res.maxMonthlyRequestsAt100 / 30)} req/d)`
    : `Exceeds 100% single-cluster cap`;

  // SVG Crossover Chart
  document.getElementById('gpu-svg-container').innerHTML = buildBreakEvenSvg(res);

  // GPU Providers Table for selected hardware tier (sorted cheapest first)
  const tier =
    pricingData.gpu.gpuTiers.find((t) => t.id === state.gpuTierId) || pricingData.gpu.gpuTiers[0];
  const sortedProviders = [...tier.providers].sort((a, b) => a.hourlyUsd - b.hourlyUsd);
  document.getElementById('gpu-providers-body').innerHTML = sortedProviders
    .map((p) => {
      const monthly = p.hourlyUsd * HOURS_PER_MONTH;
      const isSelected = p.providerId === state.gpuProviderId;
      const verBadge =
        p.verifiedMethod === 'live-html-parse'
          ? '<span class="badge badge-emerald">Live Parsed</span>'
          : '<span class="badge badge-slate">Verified Rate Card</span>';
      const partner = p.affiliateSlot ? resolvePartnerLink(p.affiliateSlot) : null;
      const externalUrl = partner ? partner.href : p.sourceUrl;
      const externalRel = partner ? partner.rel : 'noopener noreferrer';
      return `
        <tr class="${isSelected ? 'row-highlight' : ''}">
          <td><strong>${escapeHtml(p.providerName)}</strong></td>
          <td>${escapeHtml(p.tierLabel)}</td>
          <td class="num"><strong>$${p.hourlyUsd.toFixed(2)}/hr</strong></td>
          <td class="num">${fmtUsd(monthly)}</td>
          <td>${verBadge}</td>
          <td class="num">
            <button type="button" class="btn btn-sm" data-apply-gpu-prov="${escapeHtml(p.providerId)}">Use Rate</button>
            <a class="btn btn-sm btn-primary" href="${escapeHtml(externalUrl)}" target="_blank" rel="${escapeHtml(externalRel)}">Visit</a>
          </td>
        </tr>
      `;
    })
    .join('');

  renderPartnerCards('gpu-partner-grid', [
    {
      slotId: 'novita',
      pitch: 'Spin up on-demand RTX 4090 ($0.33/hr) or H100 SXM ($3.39/hr, spot $1.70/hr) instances for vLLM / SGLang inference with zero long-term lock-in.'
    },
    {
      slotId: 'digitalocean',
      pitch: 'Enterprise-grade DigitalOcean GPU Droplets (HGX H100 $4.41/hr on-demand, $3.26/hr 12-mo reserved; RTX 6000 Ada $1.57/hr) with predictable networking.'
    },
    {
      slotId: 'cloudways',
      pitch: 'Host your API gateway, rate-limiting proxy, and billing dashboard on managed cloud infrastructure while offloading inference to cloud GPUs.'
    }
  ]);
}

function renderTab3() {
  const res = calculateTtsComparison(pricingData.tts, pricingData.llmModels, {
    monthlyChars: state.ttsMonthlyChars,
    charsPerMinute: state.ttsCharsPerMinute,
    selfHostMode: state.ttsSelfHostMode,
    rtx4090HourlyRate: state.ttsGpuHourlyRate,
    includeAgentStack: state.ttsIncludeAgentStack,
    agentTurnsPerMin: state.ttsAgentTurnsPerMin,
    agentLlmId: state.ttsAgentLlmId,
    selectedVoiceId: state.ttsSelectedVoiceId
  });
  latestResults.tts = res;

  document.getElementById('tts-hours-label').textContent = `${res.estimatedAudioHours.toFixed(1)} audio hrs`;
  document.getElementById('tts-turns-label').textContent = `${res.inputs.agentTurnsPerMin} turns/min`;
  document.getElementById('tts-agent-controls').style.display = state.ttsIncludeAgentStack ? 'block' : 'none';
  document.getElementById('tts-agent-stack-card').style.display = state.ttsIncludeAgentStack ? 'block' : 'none';

  const elTurbo = res.rows.find((r) => r.id === 'elevenlabs-turbo');
  const elV4 = res.rows.find((r) => r.id === 'elevenlabs-v4');
  const kokoro = res.rows.find((r) => r.id === 'selfhost-kokoro-82m');

  document.getElementById('kpi-tts-el-turbo').textContent = fmtUsd(elTurbo?.monthlyCost || 0);
  document.getElementById('kpi-tts-el-v4').textContent = fmtUsd(elV4?.monthlyCost || 0);
  document.getElementById('kpi-tts-kokoro').textContent = fmtUsd(kokoro?.monthlyCost || 0);
  document.getElementById('kpi-tts-kokoro-sub').textContent = kokoro?.modeLabel || '—';

  const stack = res.agentStack;
  document.getElementById('kpi-tts-agent-min').textContent = `$${stack.costPerAgentMinuteUsd.toFixed(4)}`;
  document.getElementById('kpi-tts-agent-sub').textContent = `${fmtUsd(stack.totalAgentMonthlyUsd)}/mo full stack`;

  // Stacked breakdown bar
  const totalStack = Math.max(1e-9, stack.totalAgentMonthlyUsd);
  const sttPct = (stack.sttMonthlyUsd / totalStack) * 100;
  const llmPct = (stack.llmMonthlyUsd / totalStack) * 100;
  const ttsPct = Math.max(0, 100 - sttPct - llmPct);
  document.getElementById('stack-seg-stt').style.width = `${sttPct.toFixed(1)}%`;
  document.getElementById('stack-seg-llm').style.width = `${llmPct.toFixed(1)}%`;
  document.getElementById('stack-seg-tts').style.width = `${ttsPct.toFixed(1)}%`;
  document.getElementById('tts-agent-total-badge').textContent = `${fmtUsd(stack.totalAgentMonthlyUsd)} / mo`;
  document.getElementById('stack-val-stt').textContent = fmtUsd(stack.sttMonthlyUsd);
  document.getElementById('stack-lbl-llm').textContent = `LLM (${stack.llmModel?.name || 'LLM'})`;
  document.getElementById('stack-val-llm').textContent = fmtUsd(stack.llmMonthlyUsd);
  document.getElementById('stack-lbl-tts').textContent = `TTS (${stack.voiceProvider?.vendor || 'Voice'})`;
  document.getElementById('stack-val-tts').textContent = fmtUsd(stack.ttsMonthlyUsd);
  document.getElementById('stack-val-min').textContent = `$${stack.costPerAgentMinuteUsd.toFixed(4)} / min`;

  // Bar Chart
  const maxBar = Math.max(1e-9, res.maxMonthlyCost);
  document.getElementById('tts-bar-chart').innerHTML = res.rows
    .map((row, idx) => {
      const pct = Math.max(1.5, (row.monthlyCost / maxBar) * 100);
      const isWinner = idx === 0;
      const fillCls = isWinner
        ? 'fill-emerald'
        : row.deprecationWarning
          ? 'fill-amber'
          : row.vendor === 'ElevenLabs'
            ? ''
            : 'fill-slate';
      return `
        <div class="bar-row ${isWinner ? 'is-winner' : ''}">
          <div class="bar-label">
            <div class="bar-model-name">${escapeHtml(row.name)}</div>
            <div class="bar-model-sub">
              <span>${escapeHtml(row.modeLabel)}</span>
            </div>
          </div>
          <div class="bar-track" aria-hidden="true">
            <div class="bar-fill ${fillCls}" style="width:${pct.toFixed(2)}%"></div>
          </div>
          <div class="bar-amount">
            ${fmtUsd(row.monthlyCost)}
            <span class="bar-delta ${isWinner ? 'delta-save' : ''}">${fmtUsd(row.costPer1kChars, 4)}/1K</span>
          </div>
        </div>
      `;
    })
    .join('');

  // Table
  document.getElementById('tts-table-body').innerHTML = res.rows
    .map((row) => {
      const statusBadge = row.deprecationWarning
        ? `<span class="badge badge-amber" title="${escapeHtml(row.deprecationWarning)}">${escapeHtml(row.statusNote)}</span>`
        : row.type === 'self-hosted-gpu'
          ? `<span class="badge badge-emerald">${escapeHtml(row.modeLabel)}</span>`
          : `<span class="badge badge-indigo">${escapeHtml(row.statusNote)}</span>`;
      return `
        <tr>
          <td>
            <strong>${escapeHtml(row.name)}</strong>
            <span class="model-cell-id">${escapeHtml(row.qualityNote)}</span>
          </td>
          <td>${statusBadge}</td>
          <td>${escapeHtml(row.latencyLabel)}</td>
          <td class="num">${fmtUsd(row.costPer1kChars, 4)}</td>
          <td class="num">${fmtUsd(row.costPerAudioHour, 2)}</td>
          <td class="num"><strong>${fmtUsd(row.monthlyCost)}</strong></td>
        </tr>
      `;
    })
    .join('');

  renderPartnerCards('tts-partner-grid', [
    {
      slotId: 'elevenlabs',
      pitch: 'Production-ready Eleven v4 Turbo (~100ms latency, $0.04/1K chars) + Scribe v3 Live STT + Speech Engine for real-time voice agents across 90+ languages.'
    },
    {
      slotId: 'novita',
      pitch: 'Self-host open-weight Kokoro-82M, Fish Speech S2, or Orpheus-3B on RTX 4090 GPUs from $0.33/hr when volume exceeds 10M+ characters/month.'
    },
    {
      slotId: 'digitalocean',
      pitch: 'Scale WebRTC voice agent relays, Twilio/SIP bridges, and audio storage pipelines cleanly on DigitalOcean Droplets and GPU infrastructure.'
    }
  ]);
}

function renderAll() {
  renderTab1();
  renderTab2();
  renderTab3();
  syncHash();
}

function exportActiveTabCsv() {
  let headers = [];
  let rows = [];
  let filename = 'cost-estimate.csv';

  if (state.tab === 'llm' && latestResults.llm) {
    filename = `llm-api-costs-${pricingData.syncedDateUtc}.csv`;
    headers = ['Model ID', 'Lab', 'Name', 'Tier', 'Input $/1M', 'Output $/1M', 'Cache $/1M', 'Monthly Bill ($)', 'Savings vs Baseline ($)'];
    rows = latestResults.llm.rows.map((r) => [
      r.id,
      r.lab,
      r.name,
      r.tier,
      r.inputPerM,
      r.outputPerM,
      r.cacheReadPerM ?? '',
      r.monthlyCost.toFixed(2),
      r.savingsVsBaseline.toFixed(2)
    ]);
  } else if (state.tab === 'gpu' && latestResults.gpu) {
    filename = `gpu-breakeven-${pricingData.syncedDateUtc}.csv`;
    headers = ['Daily Requests', 'Monthly Requests', 'API Monthly Cost ($)', 'Self-Hosted GPU Fixed Cost ($)'];
    rows = latestResults.gpu.curvePoints.map((pt) => [
      pt.dailyRequests,
      pt.monthlyRequests,
      pt.apiMonthlyUsd.toFixed(2),
      pt.gpuMonthlyUsd.toFixed(2)
    ]);
  } else if (latestResults.tts) {
    filename = `tts-voice-costs-${pricingData.syncedDateUtc}.csv`;
    headers = ['Voice Engine', 'Vendor', 'Mode', 'Eff $/1K Chars', '$/Audio Hour', 'Monthly Cost ($)'];
    rows = latestResults.tts.rows.map((r) => [
      r.name,
      r.vendor,
      r.modeLabel,
      r.costPer1kChars.toFixed(4),
      r.costPerAudioHour.toFixed(2),
      r.monthlyCost.toFixed(2)
    ]);
  }

  const csvCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(csvCell).join(','), ...rows.map((row) => row.map(csvCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast(`Exported ${filename}`);
}

function wireEvents() {
  // Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
  });

  // Header Actions
  document.getElementById('btn-share-link').addEventListener('click', async () => {
    syncHash();
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable scenario link copied to clipboard!');
    } catch {
      showToast('URL hash updated — copy address bar to share');
    }
  });

  document.getElementById('btn-export-csv').addEventListener('click', exportActiveTabCsv);

  document.getElementById('btn-reset').addEventListener('click', () => {
    const activeTab = state.tab;
    state = { ...DEFAULT_STATE, tab: activeTab };
    applyStateToInputs();
    renderAll();
    showToast('Reset calculator to live defaults');
  });

  // Tab 1 Inputs
  document.getElementById('llm-daily-req').addEventListener('input', (e) => {
    state.dailyRequests = Number(e.target.value) || 0;
    document.getElementById('llm-daily-req-range').value = Math.min(500000, Math.max(500, state.dailyRequests));
    renderTab1();
    syncHash();
  });
  document.getElementById('llm-daily-req-range').addEventListener('input', (e) => {
    state.dailyRequests = Number(e.target.value) || 0;
    document.getElementById('llm-daily-req').value = state.dailyRequests;
    renderTab1();
    syncHash();
  });
  document.getElementById('llm-in-tok').addEventListener('input', (e) => {
    state.avgInputTokens = Number(e.target.value) || 0;
    renderTab1();
    syncHash();
  });
  document.getElementById('llm-out-tok').addEventListener('input', (e) => {
    state.avgOutputTokens = Number(e.target.value) || 0;
    renderTab1();
    syncHash();
  });
  document.getElementById('llm-cache-ratio').addEventListener('input', (e) => {
    state.cacheHitRatio = Number(e.target.value) || 0;
    renderTab1();
    syncHash();
  });
  document.getElementById('llm-baseline-model').addEventListener('change', (e) => {
    state.baselineModelId = e.target.value;
    renderTab1();
    syncHash();
  });
  document.getElementById('llm-tier-filter').addEventListener('change', (e) => {
    state.tierFilter = e.target.value;
    renderTab1();
    syncHash();
  });
  document.querySelectorAll('[data-llm-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const presets = {
        startup: { dailyRequests: 5000, avgInputTokens: 1200, avgOutputTokens: 400, cacheHitRatio: 30 },
        growth: { dailyRequests: 25000, avgInputTokens: 1800, avgOutputTokens: 600, cacheHitRatio: 40 },
        scale: { dailyRequests: 250000, avgInputTokens: 2500, avgOutputTokens: 800, cacheHitRatio: 60 }
      };
      Object.assign(state, presets[btn.dataset.llmPreset] || {});
      applyStateToInputs();
      renderTab1();
      syncHash();
    });
  });

  // Tab 2 Inputs
  document.getElementById('gpu-tier-select').addEventListener('change', (e) => {
    const { tier, chosen } = populateGpuProviderSelect(e.target.value);
    state.gpuHourlyRate = chosen.hourlyUsd;
    state.outputTokensPerSec = tier.defaultTokensPerSec;
    document.getElementById('gpu-hourly-rate').value = state.gpuHourlyRate;
    document.getElementById('gpu-tps').value = state.outputTokensPerSec;
    document.getElementById('gpu-tps-range').value = Math.min(4000, Math.max(50, state.outputTokensPerSec));
    renderTab2();
    syncHash();
  });
  document.getElementById('gpu-provider-select').addEventListener('change', (e) => {
    const tier = pricingData.gpu.gpuTiers.find((t) => t.id === state.gpuTierId);
    const chosen = tier?.providers.find((p) => p.providerId === e.target.value);
    if (chosen) {
      state.gpuProviderId = chosen.providerId;
      state.gpuHourlyRate = chosen.hourlyUsd;
      document.getElementById('gpu-hourly-rate').value = state.gpuHourlyRate;
    }
    renderTab2();
    syncHash();
  });
  document.getElementById('gpu-hourly-rate').addEventListener('input', (e) => {
    state.gpuHourlyRate = Number(e.target.value) || 0.05;
    renderTab2();
    syncHash();
  });
  document.getElementById('gpu-count').addEventListener('input', (e) => {
    state.gpuCount = Math.max(1, Math.round(Number(e.target.value) || 1));
    renderTab2();
    syncHash();
  });
  document.getElementById('gpu-tps').addEventListener('input', (e) => {
    state.outputTokensPerSec = Number(e.target.value) || 50;
    document.getElementById('gpu-tps-range').value = Math.min(4000, Math.max(50, state.outputTokensPerSec));
    renderTab2();
    syncHash();
  });
  document.getElementById('gpu-tps-range').addEventListener('input', (e) => {
    state.outputTokensPerSec = Number(e.target.value) || 50;
    document.getElementById('gpu-tps').value = state.outputTokensPerSec;
    renderTab2();
    syncHash();
  });
  document.getElementById('gpu-util').addEventListener('input', (e) => {
    state.utilizationPct = Number(e.target.value) || 35;
    renderTab2();
    syncHash();
  });
  document.getElementById('gpu-compare-model').addEventListener('change', (e) => {
    state.gpuCompareModelId = e.target.value;
    renderTab2();
    syncHash();
  });
  document.getElementById('gpu-current-req').addEventListener('input', (e) => {
    state.gpuCurrentDailyRequests = Number(e.target.value) || 0;
    renderTab2();
    syncHash();
  });
  document.getElementById('gpu-in-tok').addEventListener('input', (e) => {
    state.gpuAvgInputTokens = Number(e.target.value) || 0;
    renderTab2();
    syncHash();
  });
  document.getElementById('gpu-out-tok').addEventListener('input', (e) => {
    state.gpuAvgOutputTokens = Math.max(1, Number(e.target.value) || 1);
    renderTab2();
    syncHash();
  });
  document.getElementById('gpu-overhead').addEventListener('input', (e) => {
    state.monthlyOverheadUsd = Math.max(0, Number(e.target.value) || 0);
    renderTab2();
    syncHash();
  });

  // Delegate "Use Rate" button clicks inside GPU providers table
  document.getElementById('gpu-providers-body').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-apply-gpu-prov]');
    if (!btn) return;
    const provId = btn.dataset.applyGpuProv;
    const tier = pricingData.gpu.gpuTiers.find((t) => t.id === state.gpuTierId);
    const chosen = tier?.providers.find((p) => p.providerId === provId);
    if (!chosen) return;
    state.gpuProviderId = chosen.providerId;
    state.gpuHourlyRate = chosen.hourlyUsd;
    document.getElementById('gpu-provider-select').value = chosen.providerId;
    document.getElementById('gpu-hourly-rate').value = chosen.hourlyUsd;
    renderTab2();
    syncHash();
    showToast(`Applied ${chosen.providerName} ($${chosen.hourlyUsd.toFixed(2)}/hr)`);
  });

  // Tab 3 Inputs
  document.getElementById('tts-chars').addEventListener('input', (e) => {
    state.ttsMonthlyChars = Number(e.target.value) || 0;
    document.getElementById('tts-chars-range').value = Math.min(25000000, Math.max(100000, state.ttsMonthlyChars));
    renderTab3();
    syncHash();
  });
  document.getElementById('tts-chars-range').addEventListener('input', (e) => {
    state.ttsMonthlyChars = Number(e.target.value) || 0;
    document.getElementById('tts-chars').value = state.ttsMonthlyChars;
    renderTab3();
    syncHash();
  });
  document.querySelectorAll('[data-tts-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.ttsSelfHostMode = btn.dataset.ttsMode;
      document.getElementById('tts-mode-batch').classList.toggle('active', state.ttsSelfHostMode === 'batch');
      document.getElementById('tts-mode-dedicated').classList.toggle('active', state.ttsSelfHostMode === 'dedicated');
      renderTab3();
      syncHash();
    });
  });
  document.querySelectorAll('[data-tts-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const presets = { pod: 500000, saas: 2500000, callcenter: 20000000 };
      state.ttsMonthlyChars = presets[btn.dataset.ttsPreset] || 2500000;
      applyStateToInputs();
      renderTab3();
      syncHash();
    });
  });
  document.getElementById('tts-gpu-rate').addEventListener('input', (e) => {
    state.ttsGpuHourlyRate = Number(e.target.value) || 0.33;
    renderTab3();
    syncHash();
  });
  document.getElementById('tts-include-agent').addEventListener('change', (e) => {
    state.ttsIncludeAgentStack = Boolean(e.target.checked);
    renderTab3();
    syncHash();
  });
  document.getElementById('tts-voice-select').addEventListener('change', (e) => {
    state.ttsSelectedVoiceId = e.target.value;
    renderTab3();
    syncHash();
  });
  document.getElementById('tts-llm-select').addEventListener('change', (e) => {
    state.ttsAgentLlmId = e.target.value;
    renderTab3();
    syncHash();
  });
  document.getElementById('tts-turns-min').addEventListener('input', (e) => {
    state.ttsAgentTurnsPerMin = Number(e.target.value) || 4;
    renderTab3();
    syncHash();
  });

  window.addEventListener('hashchange', () => {
    state = decodeStateFromHash(window.location.hash, DEFAULT_STATE);
    applyStateToInputs();
    setActiveTab(state.tab, true);
    renderAll();
  });
}

async function init() {
  document.getElementById('ftc-short-text').textContent = FTC_DISCLOSURE_SHORT.replace(/^FTC Disclosure:\s*/i, '');
  document.getElementById('ftc-full-text').textContent = FTC_DISCLOSURE_FULL;

  const response = await fetch('./pricing-data.json', { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`Failed to load pricing-data.json (HTTP ${response.status})`);
  }
  pricingData = await response.json();

  document.getElementById('live-sync-badge').textContent =
    `Live Synced ${pricingData.syncedDateUtc} UTC · ${pricingData.llmModels.length} Dec-2026 Models`;
  document.getElementById('footer-sync-date').textContent = pricingData.syncedDateUtc;

  populateSelects();
  state = decodeStateFromHash(window.location.hash, DEFAULT_STATE);
  applyStateToInputs();
  setActiveTab(state.tab, true);
  wireEvents();
  renderAll();
}

init().catch((err) => {
  console.error('Calculator initialization failed:', err);
  const badge = document.getElementById('live-sync-badge');
  if (badge) badge.textContent = 'Error loading pricing-data.json (serve via HTTP)';
});
