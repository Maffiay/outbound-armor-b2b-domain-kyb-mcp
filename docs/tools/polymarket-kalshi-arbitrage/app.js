/**
 * Polymarket vs. Kalshi Arbitrage & Fee Curve Calculator (Browser + ESM Testable)
 *
 * Pure public mathematical formulas only — zero proprietary matching code.
 * Matches live Apify Actor #5 (`recallradar-hq/polymarket-kalshi-prediction-markets-arbitrage`)
 * Kalshi quadratic taker fee schedule: ceil(0.07 * P * (1 - P) * 10000) / 10000.
 *
 * Informational public market data and mathematical comparison only — not financial advice.
 */

export const SNAPSHOT_DATE = '2026-12-26';
export const SNAPSHOT_TIMESTAMP_UTC = '2026-12-26T08:31:43.917Z';
export const SNAPSHOT_RUN_ID = 'LJmJjur9S8afjB9rk';
export const SNAPSHOT_DATASET_ID = 'ENOHWZEFKOPtR8lSJ';

export const LEGAL_DISCLAIMER =
  'Informational public market data and mathematical probability comparison only. Not financial, investment, legal, or trading advice. Cross-venue spreads do not guarantee executable profit; fees, liquidity, slippage, and differing contract resolution rules apply.';

export const RESOLUTION_RISK_NOTE =
  'Polymarket and Kalshi use distinct settlement oracles, rule wording, expiration cutoffs, and fee schedules. Always verify official contract rules on both venues before making decisions.';

export const KALSHI_FEE_TIERS = Object.freeze({
  taker_standard: {
    id: 'taker_standard',
    label: 'Kalshi Taker Standard — 0.07 × P × (1 − P)',
    coefficient: 0.07,
  },
  maker_resting: {
    id: 'maker_resting',
    label: 'Kalshi Resting Maker — 0.0175 × P × (1 − P)',
    coefficient: 0.0175,
  },
  maker_zero: {
    id: 'maker_zero',
    label: 'Kalshi Zero-Fee / Rebate Tier — 0 bps',
    coefficient: 0,
  },
});

/**
 * Verified Live Cloud Snapshot captured 2026-12-26T08:31Z from Apify Run LJmJjur9S8afjB9rk
 * (800 open contracts scanned across Polymarket Gamma API + Kalshi Trade API v2).
 */
export const LIVE_SNAPSHOT_2026_12_26 = Object.freeze([
  {
    pair_id: 'will-gavin-newsom-win-the-2028-us-presidential-election__VS__KXPRESPERSON-28-GNEWS',
    short_label: 'Newsom 2028 (210 bps)',
    category: 'Elections',
    outcome_label: 'Gavin Newsom',
    polymarket_title: 'Will Gavin Newsom win the 2028 US Presidential Election?',
    kalshi_title: 'Who will win the next presidential election?',
    polymarket_market_id: 'will-gavin-newsom-win-the-2028-us-presidential-election',
    kalshi_market_id: 'KXPRESPERSON-28-GNEWS',
    polymarket_yes_prob: 0.0635,
    polymarket_no_prob: 0.9365,
    kalshi_yes_prob: 0.0845,
    kalshi_no_prob: 0.9165,
    best_executable_pair_cost: 0.98,
    executable_gross_edge_bps: 200,
    spread_bps: 210,
    kalshi_est_fee_bps: 55,
    polymarket_est_fee_bps: 20,
    estimated_total_fee_bps: 75,
    net_edge_after_fees_est: 0.0135,
    net_edge_after_fees_bps: 135,
    match_confidence: 0.8177,
    polymarket_volume_24h_usd: 68271.83,
    kalshi_volume_24h_usd: 22204.66,
    polymarket_url: 'https://polymarket.com/event/presidential-election-winner-2028',
    kalshi_url: 'https://kalshi.com/markets/kxpresperson',
    fetched_at_utc: '2026-12-26T08:31:43.917Z',
  },
  {
    pair_id: 'will-jean-luc-melenchon-win-the-2027-french-presidential-election__VS__KXFRENCHPRES-27-JLME',
    short_label: 'Mélenchon 2027 (155 bps)',
    category: 'Elections',
    outcome_label: 'Jean-Luc Mélenchon',
    polymarket_title: 'Will Jean-Luc Mélenchon win the 2027 French Presidential Election?',
    kalshi_title: 'Next French presidential election winner? (Jean-Luc Mélenchon)',
    polymarket_market_id: 'will-jean-luc-melenchon-win-the-2027-french-presidential-election',
    kalshi_market_id: 'KXFRENCHPRES-27-JLME',
    polymarket_yes_prob: 0.105,
    polymarket_no_prob: 0.895,
    kalshi_yes_prob: 0.0895,
    kalshi_no_prob: 0.9105,
    best_executable_pair_cost: 0.9845,
    executable_gross_edge_bps: 155,
    spread_bps: 155,
    kalshi_est_fee_bps: 58,
    polymarket_est_fee_bps: 20,
    estimated_total_fee_bps: 78,
    net_edge_after_fees_est: 0.0077,
    net_edge_after_fees_bps: 77,
    match_confidence: 1.0,
    polymarket_volume_24h_usd: 19420.0,
    kalshi_volume_24h_usd: 4180.0,
    polymarket_url: 'https://polymarket.com/event/french-presidential-election-winner-2027',
    kalshi_url: 'https://kalshi.com/markets/kxfrenchpres',
    fetched_at_utc: '2026-12-26T08:31:43.917Z',
  },
  {
    pair_id: 'will-jd-vance-win-the-2028-us-presidential-election__VS__KXPRESPERSON-28-JVAN',
    short_label: 'JD Vance 2028 (140 bps)',
    category: 'Elections',
    outcome_label: 'JD Vance',
    polymarket_title: 'Will JD Vance win the 2028 US Presidential Election?',
    kalshi_title: 'Who will win the next presidential election? (JD Vance)',
    polymarket_market_id: 'will-jd-vance-win-the-2028-us-presidential-election',
    kalshi_market_id: 'KXPRESPERSON-28-JVAN',
    polymarket_yes_prob: 0.0705,
    polymarket_no_prob: 0.9295,
    kalshi_yes_prob: 0.0845,
    kalshi_no_prob: 0.9155,
    best_executable_pair_cost: 0.986,
    executable_gross_edge_bps: 140,
    spread_bps: 140,
    kalshi_est_fee_bps: 55,
    polymarket_est_fee_bps: 20,
    estimated_total_fee_bps: 75,
    net_edge_after_fees_est: 0.0065,
    net_edge_after_fees_bps: 65,
    match_confidence: 0.6191,
    polymarket_volume_24h_usd: 54110.0,
    kalshi_volume_24h_usd: 18950.0,
    polymarket_url: 'https://polymarket.com/event/presidential-election-winner-2028',
    kalshi_url: 'https://kalshi.com/markets/kxpresperson',
    fetched_at_utc: '2026-12-26T08:31:43.917Z',
  },
  {
    pair_id: 'la-bola-negra-best-picture-99th-oscars__VS__KXOSCARPIC-27-LBN',
    short_label: 'Oscars Best Pic (100 bps)',
    category: 'Entertainment',
    outcome_label: 'La Bola Negra',
    polymarket_title: 'Will La Bola Negra win Best Picture at the 99th Oscars?',
    kalshi_title: 'Best Picture winner at the 99th Academy Awards (La Bola Negra)',
    polymarket_market_id: 'la-bola-negra-best-picture-99th-oscars',
    kalshi_market_id: 'KXOSCARPIC-27-LBN',
    polymarket_yes_prob: 0.055,
    polymarket_no_prob: 0.945,
    kalshi_yes_prob: 0.045,
    kalshi_no_prob: 0.955,
    best_executable_pair_cost: 0.99,
    executable_gross_edge_bps: 100,
    spread_bps: 100,
    kalshi_est_fee_bps: 31,
    polymarket_est_fee_bps: 20,
    estimated_total_fee_bps: 51,
    net_edge_after_fees_est: 0.0049,
    net_edge_after_fees_bps: 49,
    match_confidence: 0.8088,
    polymarket_volume_24h_usd: 8340.0,
    kalshi_volume_24h_usd: 2190.0,
    polymarket_url: 'https://polymarket.com/markets',
    kalshi_url: 'https://kalshi.com/markets/kxoscarpic',
    fetched_at_utc: '2026-12-26T08:31:43.917Z',
  },
  {
    pair_id: 'sarah-huckabee-sanders-2028-gop-nominee__VS__KXPRESNOMR-28-SHS',
    short_label: 'GOP Nominee (60 bps)',
    category: 'Elections',
    outcome_label: 'Sarah Huckabee Sanders',
    polymarket_title: 'Will Sarah Huckabee Sanders win the 2028 Republican presidential nomination?',
    kalshi_title: '2028 Republican Presidential Nominee (Sarah Huckabee Sanders)',
    polymarket_market_id: 'sarah-huckabee-sanders-2028-gop-nominee',
    kalshi_market_id: 'KXPRESNOMR-28-SHS',
    polymarket_yes_prob: 0.0065,
    polymarket_no_prob: 0.9935,
    kalshi_yes_prob: 0.0125,
    kalshi_no_prob: 0.9875,
    best_executable_pair_cost: 0.994,
    executable_gross_edge_bps: 60,
    spread_bps: 60,
    kalshi_est_fee_bps: 9,
    polymarket_est_fee_bps: 20,
    estimated_total_fee_bps: 29,
    net_edge_after_fees_est: 0.0031,
    net_edge_after_fees_bps: 31,
    match_confidence: 0.787,
    polymarket_volume_24h_usd: 3250.0,
    kalshi_volume_24h_usd: 1410.0,
    polymarket_url: 'https://polymarket.com/markets',
    kalshi_url: 'https://kalshi.com/markets/kxpresnomr',
    fetched_at_utc: '2026-12-26T08:31:43.917Z',
  },
]);

export const SNIPPETS = Object.freeze({
  mcp: `{
  "mcpServers": {
    "polymarket-kalshi": {
      "url": "https://mcp.apify.com/?actors=recallradar-hq/polymarket-kalshi-prediction-markets-arbitrage",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}`,
  rest: `# Live Cross-Venue Arbitrage Scan via Apify Standby REST (GET /api/v1/arbitrage)
curl -H "Authorization: Bearer YOUR_APIFY_TOKEN" \\
  "https://recallradar-hq--polymarket-kalshi-prediction-markets-arbitrage.apify.actor/api/v1/arbitrage?minSpreadBps=50&minMatchConfidence=0.60&polymarketFeeBps=20&limit=15"

# Live Single-Market Snapshot (Kalshi ticker or Polymarket slug)
curl -H "Authorization: Bearer YOUR_APIFY_TOKEN" \\
  "https://recallradar-hq--polymarket-kalshi-prediction-markets-arbitrage.apify.actor/api/v1/snapshot?venue=kalshi&marketId=KXFRENCHPRES-27-MLEP"`,
  inspector: `# Test Streamable HTTP MCP tools/list & find_polymarket_kalshi_spreads
npx @modelcontextprotocol/inspector

# Or inspect directly via JSON-RPC 2.0 POST /mcp:
curl -X POST "https://recallradar-hq--polymarket-kalshi-prediction-markets-arbitrage.apify.actor/mcp" \\
  -H "Authorization: Bearer YOUR_APIFY_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"find_polymarket_kalshi_spreads","arguments":{"minSpreadBps":50,"limit":10}}}'`,
  n8n: `// Free n8n Cloud Workflow Included in GitHub Repo:
// n8n-templates/polymarket-kalshi-arbitrage-alert.json
//
// 1. Schedule Trigger (every 15 min, 24/7 incl. weekends)
// 2. HTTP Request -> GET /api/v1/arbitrage (Header Auth: Bearer YOUR_APIFY_TOKEN)
// 3. Split Out spreads[] -> IF net_edge_after_fees_est >= 0.005 (50 bps)
// 4. Route formatted spread + resolution_risk_note to Slack & Discord
// 5. Error Trigger catches HTTP 402 / upstream timeouts cleanly`,
});

export function clampProb(value) {
  const num = typeof value === 'number' ? value : Number(String(value ?? '').replace(/,/g, '').trim());
  if (!Number.isFinite(num)) return null;
  const clamped = Math.max(0, Math.min(1, num));
  return Number(clamped.toFixed(4));
}

export function roundTo(value, digits = 4) {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/**
 * Exact Kalshi quadratic fee curve (probability points per $1 contract).
 * Default coefficient = 0.07 matches live Apify Actor #5 (`estimateKalshiTakerFeeProb`) 1:1:
 *   ceil(0.07 * P * (1 - P) * 10_000) / 10_000
 */
export function estimateKalshiFeeProb(prob, coefficient = 0.07) {
  const p = clampProb(prob);
  const coeff = Number.isFinite(Number(coefficient)) ? Math.max(0, Number(coefficient)) : 0.07;
  if (p === null) return roundTo(coeff * 0.25, 4) ?? 0.0175;
  if (coeff === 0) return 0;
  const rawBps = Number((coeff * p * (1 - p) * 10_000).toFixed(6));
  return Math.ceil(rawBps) / 10_000;
}

/**
 * Compute full cross-venue Polymarket vs. Kalshi spread, fee curve, executable pair cost,
 * breakeven thresholds, and hypothetical capital ROI.
 */
export function computeArbitrageMetrics({
  pmYes,
  pmNo,
  kalshiYes,
  kalshiNo,
  positionSizeUsd = 1000,
  kalshiTier = 'taker_standard',
  polymarketFeeBps = 20,
} = {}) {
  const pPmYes = clampProb(pmYes) ?? 0.5;
  const pKalshiYes = clampProb(kalshiYes) ?? 0.5;
  const pPmNo = pmNo === undefined || pmNo === null || pmNo === '' ? roundTo(1 - pPmYes, 4) : (clampProb(pmNo) ?? roundTo(1 - pPmYes, 4));
  const pKalshiNo = kalshiNo === undefined || kalshiNo === null || kalshiNo === '' ? roundTo(1 - pKalshiYes, 4) : (clampProb(kalshiNo) ?? roundTo(1 - pKalshiYes, 4));

  const capital = Math.max(0, Number.isFinite(Number(positionSizeUsd)) ? Number(positionSizeUsd) : 0);
  const tierObj = KALSHI_FEE_TIERS[kalshiTier] || KALSHI_FEE_TIERS.taker_standard;
  const pmFeeBpsClamped = Math.max(0, Math.min(500, Math.round(Number.isFinite(Number(polymarketFeeBps)) ? Number(polymarketFeeBps) : 20)));

  // Raw cross-venue YES implied-probability spread (exact parity with live Actor)
  const rawDiff = pPmYes - pKalshiYes;
  const spreadProb = Math.abs(rawDiff);
  const spreadBps = Math.round(spreadProb * 10_000);

  const impliedDirection =
    rawDiff > 0
      ? 'BUY_KALSHI_YES_VS_POLYMARKET_NO'
      : rawDiff < 0
        ? 'BUY_POLYMARKET_YES_VS_KALSHI_NO'
        : 'PRICE_PARITY';

  // Exact fee calculation
  const kalshiFeeProb = estimateKalshiFeeProb(pKalshiYes, tierObj.coefficient);
  const kalshiEstFeeBps = Math.round(kalshiFeeProb * 10_000);
  const polymarketFeeProb = pmFeeBpsClamped / 10_000;
  const totalFeeProb = kalshiFeeProb + polymarketFeeProb;
  const estimatedTotalFeeBps = Math.round(totalFeeProb * 10_000);

  // Net edge after fees on YES implied spread (exact parity with live Actor #5)
  const netEdgeAfterFeesEst = roundTo(spreadProb - totalFeeProb, 4) ?? 0;
  const netEdgeAfterFeesBps = Math.round(netEdgeAfterFeesEst * 10_000);

  // Cross-book executable pair cost (buy YES on Venue A + buy NO on Venue B)
  const costBuyKalshiYesPmNo = roundTo(pKalshiYes + pPmNo, 4);
  const costBuyPmYesKalshiNo = roundTo(pPmYes + pKalshiNo, 4);

  const bestExecutablePairCost = Math.min(costBuyKalshiYesPmNo, costBuyPmYesKalshiNo);
  const bestExecutableDirection =
    costBuyPmYesKalshiNo <= costBuyKalshiYesPmNo
      ? 'BUY_POLYMARKET_YES_VS_KALSHI_NO'
      : 'BUY_KALSHI_YES_VS_POLYMARKET_NO';

  const executableGrossEdgeProb = roundTo(1 - bestExecutablePairCost, 4) ?? 0;
  const executableGrossEdgeBps = Math.round(executableGrossEdgeProb * 10_000);

  const executableNetEdgeProb = roundTo(executableGrossEdgeProb - totalFeeProb, 4) ?? 0;
  const executableNetEdgeBps = Math.round(executableNetEdgeProb * 10_000);

  // Breakeven thresholds
  const breakevenPairCost = roundTo(Math.max(0, 1 - totalFeeProb), 4) ?? 0;
  const breakevenSpreadBps = estimatedTotalFeeBps;
  const breakevenActiveLegLabel =
    bestExecutableDirection === 'BUY_POLYMARKET_YES_VS_KALSHI_NO'
      ? 'Max PM YES'
      : 'Max Kalshi YES';
  const breakevenActiveLegPrice =
    bestExecutableDirection === 'BUY_POLYMARKET_YES_VS_KALSHI_NO'
      ? roundTo(Math.max(0, Math.min(1, 1 - pKalshiNo - totalFeeProb)), 4)
      : roundTo(Math.max(0, Math.min(1, 1 - pPmNo - totalFeeProb)), 4);

  // Capital sizing & hypothetical ROI (based on executable pair cost + estimated fees)
  const allInPairCost = roundTo(bestExecutablePairCost + totalFeeProb, 4) ?? 1;
  const contracts = allInPairCost > 0 && capital > 0 ? capital / allInPairCost : 0;
  const grossContractCostUsd = roundTo(contracts * bestExecutablePairCost, 2) ?? 0;
  const estKalshiFeeUsd = roundTo(contracts * kalshiFeeProb, 2) ?? 0;
  const estPolymarketFeeUsd = roundTo(contracts * polymarketFeeProb, 2) ?? 0;
  const estTotalFeesUsd = roundTo(contracts * totalFeeProb, 2) ?? 0;
  const settlementPayoutUsd = roundTo(contracts * 1.0, 2) ?? 0;
  const estNetPnlUsd = roundTo(settlementPayoutUsd - capital, 2) ?? 0;
  const estRoiPct = allInPairCost > 0 ? roundTo(((1 - allInPairCost) / allInPairCost) * 100, 2) ?? 0 : 0;

  let arbitrageSignal = 'ALIGNED';
  let verdictTone = 'negative';
  if (netEdgeAfterFeesBps > 0 && executableNetEdgeBps > 0) {
    arbitrageSignal = 'POSITIVE_NET_EDGE_RESEARCH';
    verdictTone = 'positive';
  } else if (spreadBps >= 50 || executableGrossEdgeBps > 0) {
    arbitrageSignal = 'GROSS_DIVERGENCE_MONITOR';
    verdictTone = 'caution';
  }

  return {
    polymarket_yes_prob: pPmYes,
    polymarket_no_prob: pPmNo,
    kalshi_yes_prob: pKalshiYes,
    kalshi_no_prob: pKalshiNo,
    kalshi_tier: tierObj.id,
    kalshi_fee_coefficient: tierObj.coefficient,
    spread_prob: roundTo(spreadProb, 4) ?? 0,
    spread_bps: spreadBps,
    implied_direction: impliedDirection,
    kalshi_est_fee_prob: kalshiFeeProb,
    kalshi_est_fee_bps: kalshiEstFeeBps,
    polymarket_est_fee_bps: pmFeeBpsClamped,
    estimated_total_fee_bps: estimatedTotalFeeBps,
    net_edge_after_fees_est: netEdgeAfterFeesEst,
    net_edge_after_fees_bps: netEdgeAfterFeesBps,
    cost_buy_kalshi_yes_pm_no: costBuyKalshiYesPmNo,
    cost_buy_pm_yes_kalshi_no: costBuyPmYesKalshiNo,
    best_executable_pair_cost: bestExecutablePairCost,
    best_executable_direction: bestExecutableDirection,
    executable_gross_edge_bps: executableGrossEdgeBps,
    executable_net_edge_est: executableNetEdgeProb,
    executable_net_edge_bps: executableNetEdgeBps,
    breakeven_pair_cost: breakevenPairCost,
    breakeven_spread_bps: breakevenSpreadBps,
    breakeven_active_leg_label: breakevenActiveLegLabel,
    breakeven_active_leg_price: breakevenActiveLegPrice,
    all_in_pair_cost: allInPairCost,
    position_size_usd: capital,
    contracts_est: roundTo(contracts, 2) ?? 0,
    gross_contract_cost_usd: grossContractCostUsd,
    est_kalshi_fee_usd: estKalshiFeeUsd,
    est_polymarket_fee_usd: estPolymarketFeeUsd,
    est_total_fees_usd: estTotalFeesUsd,
    settlement_payout_usd: settlementPayoutUsd,
    est_net_pnl_usd: estNetPnlUsd,
    est_roi_pct: estRoiPct,
    arbitrage_signal: arbitrageSignal,
    verdict_tone: verdictTone,
    resolution_risk_note: RESOLUTION_RISK_NOTE,
    legal_disclaimer: LEGAL_DISCLAIMER,
  };
}

export function buildCsvExport(rows = LIVE_SNAPSHOT_2026_12_26) {
  const headers = [
    'snapshot_utc',
    'pair_id',
    'category',
    'outcome_label',
    'polymarket_yes_prob',
    'kalshi_yes_prob',
    'spread_bps',
    'kalshi_est_fee_bps',
    'polymarket_est_fee_bps',
    'estimated_total_fee_bps',
    'net_edge_after_fees_est',
    'net_edge_after_fees_bps',
    'best_executable_pair_cost',
    'match_confidence',
    'polymarket_url',
    'kalshi_url',
  ];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.fetched_at_utc,
        r.pair_id,
        r.category,
        r.outcome_label,
        r.polymarket_yes_prob,
        r.kalshi_yes_prob,
        r.spread_bps,
        r.kalshi_est_fee_bps,
        r.polymarket_est_fee_bps,
        r.estimated_total_fee_bps,
        r.net_edge_after_fees_est,
        r.net_edge_after_fees_bps,
        r.best_executable_pair_cost,
        r.match_confidence,
        r.polymarket_url,
        r.kalshi_url,
      ]
        .map(esc)
        .join(','),
    );
  }
  return lines.join('\n');
}

export function buildJsonExport(currentCalc, snapshotRows = LIVE_SNAPSHOT_2026_12_26) {
  return JSON.stringify(
    {
      snapshot_date: SNAPSHOT_DATE,
      snapshot_timestamp_utc: SNAPSHOT_TIMESTAMP_UTC,
      apify_actor: 'recallradar-hq/polymarket-kalshi-prediction-markets-arbitrage',
      apify_run_id: SNAPSHOT_RUN_ID,
      calculator_state: currentCalc,
      verified_live_snapshot_pairs: snapshotRows,
      legal_disclaimer: LEGAL_DISCLAIMER,
    },
    null,
    2,
  );
}

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtUsd(val, signed = false) {
  const num = Number(val) || 0;
  const absStr = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (signed) return `${num >= 0 ? '+' : '-'}$${absStr}`;
  return `$${absStr}`;
}

function fmtSignedBps(val) {
  const n = Math.round(Number(val) || 0);
  return `${n > 0 ? '+' : ''}${n} bps`;
}

function directionBadgeText(dir) {
  if (dir === 'BUY_POLYMARKET_YES_VS_KALSHI_NO') return 'LEG: BUY POLYMARKET YES + KALSHI NO';
  if (dir === 'BUY_KALSHI_YES_VS_POLYMARKET_NO') return 'LEG: BUY KALSHI YES + POLYMARKET NO';
  return 'LEG: PRICE PARITY (0 SPREAD)';
}

function renderFeeCurveSvg(kalshiProb, coefficient, currentFeeBps) {
  const W = 340;
  const H = 92;
  const padL = 26;
  const padR = 12;
  const padT = 12;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const maxBps = Math.max(180, Math.ceil((coefficient * 0.25 * 10_000) / 10) * 10 + 10);

  const xOf = (p) => padL + p * plotW;
  const yOf = (bps) => padT + plotH - (Math.min(maxBps, Math.max(0, bps)) / maxBps) * plotH;

  const pts = [];
  for (let i = 0; i <= 50; i++) {
    const p = i / 50;
    const bps = coefficient * p * (1 - p) * 10_000;
    pts.push(`${xOf(p).toFixed(1)},${yOf(bps).toFixed(1)}`);
  }
  const linePath = `M ${pts.join(' L ')}`;
  const areaPath = `M ${xOf(0).toFixed(1)},${yOf(0).toFixed(1)} L ${pts.join(' L ')} L ${xOf(1).toFixed(1)},${yOf(0).toFixed(1)} Z`;

  const dotX = xOf(kalshiProb);
  const dotY = yOf(currentFeeBps);
  const peakBps = Math.round(coefficient * 0.25 * 10_000);

  return `
    <defs>
      <linearGradient id="feeFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.34" />
        <stop offset="100%" stop-color="#22d3ee" stop-opacity="0.02" />
      </linearGradient>
    </defs>
    <line x1="${padL}" y1="${yOf(0)}" x2="${W - padR}" y2="${yOf(0)}" stroke="#22324f" stroke-width="1" />
    <line x1="${padL}" y1="${yOf(peakBps)}" x2="${W - padR}" y2="${yOf(peakBps)}" stroke="#22324f" stroke-dasharray="3 3" stroke-width="1" />
    <path d="${areaPath}" fill="url(#feeFill)" />
    <path d="${linePath}" fill="none" stroke="#22d3ee" stroke-width="2" />
    <line x1="${dotX.toFixed(1)}" y1="${dotY.toFixed(1)}" x2="${dotX.toFixed(1)}" y2="${yOf(0).toFixed(1)}" stroke="#34d399" stroke-dasharray="2 2" stroke-width="1.2" />
    <circle cx="${dotX.toFixed(1)}" cy="${dotY.toFixed(1)}" r="4.5" fill="#10b981" stroke="#ecfdf5" stroke-width="1.6" />
    <text x="${padL - 4}" y="${yOf(peakBps) + 3}" text-anchor="end" fill="#8fa3c0" font-size="9" font-family="monospace">${peakBps}</text>
    <text x="${padL - 4}" y="${yOf(0) + 3}" text-anchor="end" fill="#8fa3c0" font-size="9" font-family="monospace">0</text>
    <text x="${xOf(0)}" y="${H - 4}" text-anchor="start" fill="#8fa3c0" font-size="9" font-family="monospace">P=0.00</text>
    <text x="${xOf(0.5)}" y="${H - 4}" text-anchor="middle" fill="#8fa3c0" font-size="9" font-family="monospace">0.50 (peak ${peakBps} bps)</text>
    <text x="${xOf(1)}" y="${H - 4}" text-anchor="end" fill="#8fa3c0" font-size="9" font-family="monospace">1.00</text>
  `;
}

export function initBrowserApp() {
  if (typeof document === 'undefined') return;

  const els = {
    pmYes: document.getElementById('pmYesInput'),
    pmNo: document.getElementById('pmNoInput'),
    kalshiYes: document.getElementById('kalshiYesInput'),
    kalshiNo: document.getElementById('kalshiNoInput'),
    syncNo: document.getElementById('syncNoToggle'),
    positionSize: document.getElementById('positionSizeInput'),
    kalshiTier: document.getElementById('kalshiTierSelect'),
    pmFeeBps: document.getElementById('pmFeeBpsInput'),
    pmYesPct: document.getElementById('pmYesPct'),
    pmNoPct: document.getElementById('pmNoPct'),
    kalshiYesPct: document.getElementById('kalshiYesPct'),
    kalshiNoPct: document.getElementById('kalshiNoPct'),
    verdictBar: document.getElementById('verdictBar'),
    verdictSignal: document.getElementById('verdictSignal'),
    verdictDir: document.getElementById('verdictDir'),
    kpiSpread: document.getElementById('kpiSpread'),
    kpiSpreadSub: document.getElementById('kpiSpreadSub'),
    kpiNetEdge: document.getElementById('kpiNetEdge'),
    kpiNetEdgeSub: document.getElementById('kpiNetEdgeSub'),
    kpiPairCost: document.getElementById('kpiPairCost'),
    kpiPairCostSub: document.getElementById('kpiPairCostSub'),
    kpiTotalFees: document.getElementById('kpiTotalFees'),
    kpiTotalFeesSub: document.getElementById('kpiTotalFeesSub'),
    kpiBreakeven: document.getElementById('kpiBreakeven'),
    kpiBreakevenSub: document.getElementById('kpiBreakevenSub'),
    kpiRoi: document.getElementById('kpiRoi'),
    kpiRoiSub: document.getElementById('kpiRoiSub'),
    feeCurveSvg: document.getElementById('feeCurveSvg'),
    feeCurveNote: document.getElementById('feeCurveNote'),
    bkContracts: document.getElementById('bkContracts'),
    bkGrossCost: document.getElementById('bkGrossCost'),
    bkKalshiFee: document.getElementById('bkKalshiFee'),
    bkPmFee: document.getElementById('bkPmFee'),
    bkPayout: document.getElementById('bkPayout'),
    bkNetPnl: document.getElementById('bkNetPnl'),
    presetStrip: document.getElementById('presetStrip'),
    snapshotBody: document.getElementById('snapshotBody'),
    snippetBox: document.getElementById('snippetBox'),
    copySnippetBtn: document.getElementById('copySnippetBtn'),
    exportJsonBtn: document.getElementById('exportJsonBtn'),
    exportCsvBtn: document.getElementById('exportCsvBtn'),
    loadTopBtn: document.getElementById('loadTopBtn'),
    statusToast: document.getElementById('statusToast'),
  };

  let activePairId = LIVE_SNAPSHOT_2026_12_26[0].pair_id;
  let activeTab = 'mcp';
  let lastCalc = null;

  function showToast(msg) {
    if (!els.statusToast) return;
    els.statusToast.textContent = msg;
    setTimeout(() => {
      if (els.statusToast.textContent === msg) els.statusToast.textContent = '';
    }, 2400);
  }

  function syncComplementaryNoFields() {
    const sync = Boolean(els.syncNo?.checked);
    if (els.pmNo) els.pmNo.disabled = sync;
    if (els.kalshiNo) els.kalshiNo.disabled = sync;
    if (sync) {
      const py = clampProb(els.pmYes.value) ?? 0.5;
      const ky = clampProb(els.kalshiYes.value) ?? 0.5;
      els.pmNo.value = roundTo(1 - py, 4).toFixed(4);
      els.kalshiNo.value = roundTo(1 - ky, 4).toFixed(4);
    }
  }

  function renderCalculation() {
    syncComplementaryNoFields();
    const res = computeArbitrageMetrics({
      pmYes: els.pmYes.value,
      pmNo: els.pmNo.value,
      kalshiYes: els.kalshiYes.value,
      kalshiNo: els.kalshiNo.value,
      positionSizeUsd: els.positionSize.value,
      kalshiTier: els.kalshiTier.value,
      polymarketFeeBps: els.pmFeeBps.value,
    });
    lastCalc = res;

    els.pmYesPct.textContent = `${(res.polymarket_yes_prob * 100).toFixed(2)}%`;
    els.pmNoPct.textContent = `${(res.polymarket_no_prob * 100).toFixed(2)}%`;
    els.kalshiYesPct.textContent = `${(res.kalshi_yes_prob * 100).toFixed(2)}%`;
    els.kalshiNoPct.textContent = `${(res.kalshi_no_prob * 100).toFixed(2)}%`;

    els.verdictBar.className = `verdict-bar ${res.verdict_tone}`;
    els.verdictSignal.textContent = res.arbitrage_signal;
    els.verdictDir.textContent = directionBadgeText(res.best_executable_direction);

    els.kpiSpread.textContent = `${res.spread_bps} bps`;
    els.kpiSpreadSub.textContent = `${(res.spread_prob * 100).toFixed(2)} pp raw YES diff`;

    els.kpiNetEdge.textContent = fmtSignedBps(res.net_edge_after_fees_bps);
    els.kpiNetEdge.className = `kpi-val ${res.net_edge_after_fees_bps > 0 ? 'pos' : res.net_edge_after_fees_bps === 0 ? 'warn' : 'neg'}`;
    els.kpiNetEdgeSub.textContent = `net_edge_after_fees_est: ${res.net_edge_after_fees_est.toFixed(4)}`;

    els.kpiPairCost.textContent = `$${res.best_executable_pair_cost.toFixed(4)}`;
    els.kpiPairCost.className = `kpi-val ${res.executable_gross_edge_bps > 0 ? 'cyan' : 'warn'}`;
    els.kpiPairCostSub.textContent = `Exec gross: ${fmtSignedBps(res.executable_gross_edge_bps)} | net: ${fmtSignedBps(res.executable_net_edge_bps)}`;

    els.kpiTotalFees.textContent = `${res.estimated_total_fee_bps} bps`;
    els.kpiTotalFees.className = 'kpi-val warn';
    els.kpiTotalFeesSub.textContent = `Kalshi ${res.kalshi_est_fee_bps} bps + PM ${res.polymarket_est_fee_bps} bps`;

    els.kpiBreakeven.textContent = `$${res.breakeven_pair_cost.toFixed(4)}`;
    els.kpiBreakevenSub.textContent = `${res.breakeven_active_leg_label}: $${res.breakeven_active_leg_price.toFixed(4)} (${res.breakeven_spread_bps} bps min)`;

    els.kpiRoi.textContent = `${res.est_roi_pct >= 0 ? '+' : ''}${res.est_roi_pct.toFixed(2)}%`;
    els.kpiRoi.className = `kpi-val ${res.est_roi_pct > 0 ? 'pos' : res.est_roi_pct < 0 ? 'neg' : 'warn'}`;
    els.kpiRoiSub.textContent = `Hypoth. P&L: ${fmtUsd(res.est_net_pnl_usd, true)} on ${fmtUsd(res.position_size_usd)}`;

    els.feeCurveSvg.innerHTML = renderFeeCurveSvg(
      res.kalshi_yes_prob,
      res.kalshi_fee_coefficient,
      res.kalshi_est_fee_bps,
    );
    els.feeCurveNote.textContent = `P=${res.kalshi_yes_prob.toFixed(4)} -> ${res.kalshi_est_fee_bps} bps`;

    els.bkContracts.textContent = `${res.contracts_est.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} pairs`;
    els.bkGrossCost.textContent = fmtUsd(res.gross_contract_cost_usd);
    els.bkKalshiFee.textContent = `${fmtUsd(res.est_kalshi_fee_usd)} (${res.kalshi_est_fee_bps} bps)`;
    els.bkPmFee.textContent = `${fmtUsd(res.est_polymarket_fee_usd)} (${res.polymarket_est_fee_bps} bps)`;
    els.bkPayout.textContent = fmtUsd(res.settlement_payout_usd);
    els.bkNetPnl.textContent = `${fmtUsd(res.est_net_pnl_usd, true)} (${res.est_roi_pct >= 0 ? '+' : ''}${res.est_roi_pct.toFixed(2)}%)`;
    els.bkNetPnl.style.color = res.est_net_pnl_usd >= 0 ? '#34d399' : '#fda4af';
  }

  function loadSnapshotPair(pair) {
    activePairId = pair.pair_id;
    const isExactComplement =
      Math.abs(pair.polymarket_yes_prob + pair.polymarket_no_prob - 1) < 1e-6 &&
      Math.abs(pair.kalshi_yes_prob + pair.kalshi_no_prob - 1) < 1e-6;
    els.syncNo.checked = isExactComplement;
    els.pmYes.value = pair.polymarket_yes_prob.toFixed(4);
    els.pmNo.value = pair.polymarket_no_prob.toFixed(4);
    els.kalshiYes.value = pair.kalshi_yes_prob.toFixed(4);
    els.kalshiNo.value = pair.kalshi_no_prob.toFixed(4);
    els.kalshiTier.value = 'taker_standard';
    els.pmFeeBps.value = String(pair.polymarket_est_fee_bps);
    renderPresets();
    renderSnapshotTable();
    renderCalculation();
  }

  function renderPresets() {
    els.presetStrip.innerHTML = LIVE_SNAPSHOT_2026_12_26.map(
      (p) =>
        `<button type="button" class="preset-btn ${p.pair_id === activePairId ? 'active' : ''}" data-pair-id="${escHtml(p.pair_id)}">${escHtml(p.short_label)}</button>`,
    ).join('');
    els.presetStrip.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = LIVE_SNAPSHOT_2026_12_26.find((x) => x.pair_id === btn.dataset.pairId);
        if (found) {
          loadSnapshotPair(found);
          showToast(`Loaded 2026-12-26 snapshot: ${found.outcome_label}`);
        }
      });
    });
  }

  function renderSnapshotTable() {
    els.snapshotBody.innerHTML = LIVE_SNAPSHOT_2026_12_26.map((p) => {
      const isActive = p.pair_id === activePairId;
      return `<tr class="${isActive ? 'active-row' : ''}" data-pair-id="${escHtml(p.pair_id)}">
        <td>
          <div class="market-title-cell">${escHtml(p.outcome_label)} — ${escHtml(p.polymarket_title)}</div>
          <div class="market-sub-cell">${escHtml(p.category)} &bull; Kalshi: ${escHtml(p.kalshi_market_id)} &bull; Conf: ${(p.match_confidence * 100).toFixed(1)}%</div>
        </td>
        <td class="num">${(p.polymarket_yes_prob * 100).toFixed(2)}%</td>
        <td class="num">${(p.kalshi_yes_prob * 100).toFixed(2)}%</td>
        <td class="num"><strong>${p.spread_bps} bps</strong></td>
        <td class="num">${p.estimated_total_fee_bps} bps<div class="market-sub-cell">${p.kalshi_est_fee_bps}K + ${p.polymarket_est_fee_bps}P</div></td>
        <td class="num"><span class="edge-pill ${p.net_edge_after_fees_bps >= 50 ? 'pos' : 'neutral'}">+${p.net_edge_after_fees_bps} bps</span></td>
        <td class="num">$${p.best_executable_pair_cost.toFixed(4)}</td>
        <td><button type="button" class="btn btn-xs load-row-btn" data-pair-id="${escHtml(p.pair_id)}">${isActive ? 'Loaded' : 'Load'}</button></td>
      </tr>`;
    }).join('');

    els.snapshotBody.querySelectorAll('.load-row-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = LIVE_SNAPSHOT_2026_12_26.find((x) => x.pair_id === btn.dataset.pairId);
        if (found) {
          loadSnapshotPair(found);
          showToast(`Loaded ${found.outcome_label} (${found.spread_bps} bps spread)`);
        }
      });
    });
  }

  function setSnippetTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    els.snippetBox.textContent = SNIPPETS[tab] || SNIPPETS.mcp;
  }

  function triggerDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Bind input events
  [els.pmYes, els.pmNo, els.kalshiYes, els.kalshiNo, els.positionSize, els.kalshiTier, els.pmFeeBps].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', () => {
      activePairId = '';
      renderPresets();
      renderSnapshotTable();
      renderCalculation();
    });
    el.addEventListener('change', renderCalculation);
  });

  els.syncNo?.addEventListener('change', renderCalculation);

  document.querySelectorAll('.size-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      els.positionSize.value = chip.dataset.size;
      renderCalculation();
    });
  });

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => setSnippetTab(btn.dataset.tab));
  });

  els.copySnippetBtn?.addEventListener('click', () => {
    const txt = SNIPPETS[activeTab] || '';
    navigator.clipboard?.writeText(txt).then(() => {
      els.copySnippetBtn.textContent = 'Copied!';
      setTimeout(() => {
        els.copySnippetBtn.textContent = 'Copy Snippet';
      }, 1500);
    });
  });

  els.loadTopBtn?.addEventListener('click', () => {
    loadSnapshotPair(LIVE_SNAPSHOT_2026_12_26[0]);
    showToast('Loaded top 2026-12-26 spread (210 bps / +135 bps net)');
  });

  els.exportJsonBtn?.addEventListener('click', () => {
    const json = buildJsonExport(lastCalc, LIVE_SNAPSHOT_2026_12_26);
    triggerDownload(`polymarket-kalshi-arb-${SNAPSHOT_DATE}.json`, json, 'application/json;charset=utf-8;');
    showToast('Exported JSON snapshot + calculator state');
  });

  els.exportCsvBtn?.addEventListener('click', () => {
    const csv = buildCsvExport(LIVE_SNAPSHOT_2026_12_26);
    triggerDownload(`polymarket-kalshi-arb-${SNAPSHOT_DATE}.csv`, csv, 'text/csv;charset=utf-8;');
    showToast('Exported 2026-12-26 CSV snapshot');
  });

  // Expose lightweight hook for automated QA tests
  window.__arbTerminal = {
    computeArbitrageMetrics,
    estimateKalshiFeeProb,
    loadSnapshotByIndex: (idx) => {
      if (LIVE_SNAPSHOT_2026_12_26[idx]) loadSnapshotPair(LIVE_SNAPSHOT_2026_12_26[idx]);
    },
    getLastCalc: () => lastCalc,
  };

  setSnippetTab('mcp');
  loadSnapshotPair(LIVE_SNAPSHOT_2026_12_26[0]);
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBrowserApp);
  } else {
    initBrowserApp();
  }
}
