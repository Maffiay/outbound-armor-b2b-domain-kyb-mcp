import { LIVE_SNAPSHOT } from './snapshot-data.js';
import {
  BSC_ASSETS,
  POLICY_PRESETS,
  evaluateAgentAction,
  toAtomicUnits,
  validatePolicy
} from './policy-engine.mjs';
import { auditPrivacyFlow } from './privacy-auditor.mjs';
import {
  computePolicyHashSync,
  generateBrowserEd25519Demo,
  sha256HexSync,
  stableStringify,
  verifyBrowserEd25519
} from './crypto-browser.mjs';

const IS_LOCAL_PROXY = ['localhost', '127.0.0.1'].includes(window.location.hostname);

let liveState = {
  source_mode: 'snapshot_embedded',
  fetched_at: LIVE_SNAPSHOT.captured_at,
  network: LIVE_SNAPSHOT.network,
  release: LIVE_SNAPSHOT.release,
  counts: LIVE_SNAPSHOT.counts,
  bsc_tokens: LIVE_SNAPSHOT.bsc_tokens
};

const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// --- TAB NAVIGATION ---
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    $('tab-' + btn.dataset.tab).classList.add('active');
  });
});

// --- TAB 1: LIVE RADAR ---
function renderLiveRadar() {
  const rel = liveState.release || {};
  const net = liveState.network || {};
  $('stat-bsc').textContent = String(liveState.bsc_tokens?.length || 39);
  $('stat-release').textContent = 'v' + (rel.version || '1.11.0');
  $('pill-source').textContent =
    liveState.source_mode === 'live'
      ? `LIVE API · TEE v${rel.version}`
      : `SNAPSHOT ${String(liveState.fetched_at).slice(0, 16)}Z · TEE v${rel.version}`;
  $('pill-network').textContent = `BNB Smart Chain · ${liveState.bsc_tokens?.length || 39} Active Assets`;

  $('tee-details').innerHTML = `
    <ul class="check-list">
      <li><span class="badge pass">CONTRACT</span> <span class="mono">${esc(net.contract_id || 'outlayer.near')} (${esc(net.network || 'mainnet')})</span></li>
      <li><span class="badge pass">VERSION</span> <span class="mono">v${esc(rel.version)} · effective ${esc(rel.effective_at)}</span></li>
      <li><span class="badge pass">COMPOSE</span> <span class="mono">${esc(rel.compose_hash)}</span></li>
      <li><span class="badge pass">MANIFEST</span> <span class="mono">${esc(rel.manifest_digest)}</span></li>
      <li><span class="badge pass">SERVER</span> <span class="mono">${esc(rel.images?.server)}</span></li>
      <li><span class="badge pass">ATTEST</span> <span class="mono">${esc(rel.images?.attestation)}</span></li>
    </ul>`;
  if (!$('pin-compose').value && rel.compose_hash) {
    $('pin-compose').value = rel.compose_hash;
  }

  const overall = net.status?.overall || 'operational';
  $('net-overall').textContent = overall.toUpperCase();
  $('net-overall').className = 'badge ' + (overall === 'operational' ? 'pass' : 'mid');
  const comps = net.status?.components || [];
  $('net-components').innerHTML = `<ul class="check-list">${comps
    .map(
      (c) => `<li><span class="badge ${c.status === 'operational' ? 'pass' : 'fail'}">${esc(c.status)}</span>
        <div><strong>${esc(c.id)}</strong> — affects <code>${esc((c.affects || []).join(', '))}</code></div></li>`
    )
    .join('')}</ul>`;
  $('net-meta').textContent = JSON.stringify(
    {
      source_mode: liveState.source_mode,
      checked_at: net.status?.checked_at || liveState.fetched_at,
      supported_owner_types: net.supported_owner_types,
      total_agent_tokens: liveState.counts?.agent_tokens_total,
      total_1click_chains: liveState.counts?.one_click_chains_total
    },
    null,
    2
  );

  renderTokenTable($('token-filter').value);
}

function renderTokenTable(filter = '') {
  const q = filter.trim().toLowerCase();
  const rows = (liveState.bsc_tokens || []).filter(
    (t) => !q || String(t.symbol).toLowerCase().includes(q) || String(t.asset_id).toLowerCase().includes(q)
  );
  $('bsc-tokens-body').innerHTML = rows
    .map(
      (t) => `<tr>
        <td><strong>${esc(t.symbol)}</strong></td>
        <td class="mono">${t.price != null ? '$' + Number(t.price).toFixed(t.price < 1 ? 6 : 2) : 'N/A'}</td>
        <td class="mono">${esc(t.decimals)}</td>
        <td class="mono">${esc(t.asset_id)}</td>
      </tr>`
    )
    .join('');
}

async function syncLiveApi() {
  $('btn-refresh-live').textContent = 'Syncing...';
  try {
    if (IS_LOCAL_PROXY) {
      const res = await fetch('/api/live').catch(() => null);
      if (res && res.ok) {
        liveState = await res.json();
      }
    } else {
      // Public GitHub Pages host: api.agentsonintents.com restricts browser CORS,
      // so confirm the bundled verified mainnet snapshot cleanly without CORS errors.
      liveState.source_mode = 'snapshot_embedded';
    }
  } catch {
    // Keep embedded verified snapshot cleanly
  } finally {
    $('btn-refresh-live').textContent = '↻ Sync Live API';
    renderLiveRadar();
  }
}

$('token-filter').addEventListener('input', (e) => renderTokenTable(e.target.value));
$('btn-refresh-live').addEventListener('click', syncLiveApi);
$('btn-verify-pin').addEventListener('click', () => {
  const expected = $('pin-compose').value.trim();
  const actual = liveState.release?.compose_hash || '';
  const match = expected && expected === actual;
  $('pin-result').innerHTML = `<div class="verdict-box ${match ? 'allow' : 'deny'}">
    <div class="verdict-title">${match ? 'TEE COMPOSE HASH PIN MATCHED' : 'TEE COMPOSE HASH MISMATCH'}</div>
    <div class="mono" style="font-size:12px;">${
      match
        ? 'Active Agent API TEE release matches your pinned compose_hash.'
        : `Expected ${esc(expected || '(empty)')} != Active ${esc(actual)}`
    }</div></div>`;
});

// --- TAB 2: POLICY COMPILER ---
function loadPreset(id) {
  const preset = POLICY_PRESETS[id] || POLICY_PRESETS['bsc-confidential-payroll'];
  $('policy-json').value = JSON.stringify(preset.policy, null, 2);
  compilePolicy();
}

function getActivePolicy() {
  return JSON.parse($('policy-json').value);
}

function compilePolicy() {
  let parsed;
  try {
    parsed = getActivePolicy();
  } catch (err) {
    $('policy-validation-out').innerHTML = `<div class="verdict-box deny"><div class="verdict-title">JSON SYNTAX ERROR</div><div>${esc(err.message)}</div></div>`;
    return;
  }
  const res = validatePolicy(parsed);
  const cls = res.valid ? 'allow' : 'deny';
  $('policy-validation-out').innerHTML = `
    <div class="verdict-box ${cls}">
      <div class="verdict-title">${res.valid ? 'VALID OPENAPI v1.11.0 POLICY' : 'SCHEMA VALIDATION FAILED'}</div>
      ${res.policy_hash ? `<div class="mono">policy_hash: ${esc(res.policy_hash)}</div>` : ''}
      ${res.errors.length ? `<ul class="check-list">${res.errors.map((e) => `<li><span class="badge fail">ERR</span> ${esc(e)}</li>`).join('')}</ul>` : ''}
      ${res.warnings.length ? `<ul class="check-list">${res.warnings.map((w) => `<li><span class="badge mid">WARN</span> ${esc(w)}</li>`).join('')}</ul>` : ''}
    </div>`;

  const owner = $('grant-owner').value.trim() || 'bnb-treasury-owner.near';
  const agentId = sha256HexSync(`agent:${owner}:${res.policy_hash || 'draft'}`);
  const expiresAt = new Date(Date.now() + 30 * 86400 * 1000).toISOString();
  const ownerMessage = {
    domain: 'near-intents-agent-api.agent-grant.v6',
    owner: { type: 'near', account_id: owner },
    tenant_id: 'bnb-privacy-studio',
    agent_id: agentId,
    wallet_id: `intents.far:${agentId.slice(0, 16)}`,
    label: 'veilpolicy-bsc-agent',
    credential: sha256HexSync(`grant:${agentId}:${expiresAt}`),
    expires_at: expiresAt
  };
  $('grant-commitment-out').textContent = JSON.stringify(
    {
      policy_hash: res.policy_hash || computePolicyHashSync(parsed),
      grant_commitment_sha256: sha256HexSync(stableStringify(ownerMessage)),
      owner_message: ownerMessage
    },
    null,
    2
  );
}

const presetBox = $('preset-buttons');
Object.values(POLICY_PRESETS).forEach((p) => {
  const b = document.createElement('button');
  b.className = 'btn secondary';
  b.textContent = p.id.replace('bsc-', '').replace(/-/g, ' ');
  b.title = p.description;
  b.addEventListener('click', () => loadPreset(p.id));
  presetBox.appendChild(b);
});
$('btn-validate-policy').addEventListener('click', compilePolicy);
$('grant-owner').addEventListener('input', compilePolicy);
$('btn-copy-policy').addEventListener('click', () => navigator.clipboard?.writeText($('policy-json').value));
$('btn-download-policy').addEventListener('click', () => {
  const blob = new Blob([$('policy-json').value], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'veilpolicy-near-agent.json';
  a.click();
});

// --- TAB 3: ACTION FIREWALL ---
Object.values(BSC_ASSETS).forEach((a) => {
  const opt = document.createElement('option');
  opt.value = a.asset_id;
  opt.textContent = `${a.symbol} — $${a.default_price} (${a.name})`;
  $('fw-origin').appendChild(opt);
});

function runFirewall() {
  let policy;
  try {
    policy = getActivePolicy();
  } catch (err) {
    $('fw-verdict').innerHTML = `<div class="verdict-box deny"><div class="verdict-title">INVALID POLICY JSON</div><div>${esc(err.message)}</div></div>`;
    return;
  }
  const action = $('fw-action').value;
  const confidential = $('fw-confidential').value === 'true';
  const originAsset = $('fw-origin').value;
  let atomic;
  try {
    atomic = toAtomicUnits($('fw-amount').value || '0', 18);
  } catch (err) {
    $('fw-verdict').innerHTML = `<div class="verdict-box deny"><div class="verdict-title">INVALID AMOUNT</div><div>${esc(err.message)}</div></div>`;
    return;
  }

  const req = {
    action,
    confidential,
    origin_asset: originAsset,
    amount_atomic: atomic,
    timestamp: $('fw-ts').value.trim() || '2026-12-28T12:00:00.000Z',
    price_deviation_bps: Number($('fw-dev-bps').value || 0),
    destination:
      action === 'withdraw'
        ? { chain: $('fw-dest-chain').value.trim(), address: $('fw-dest-addr').value.trim(), memo: null }
        : action === 'transfer'
        ? { address: $('fw-dest-addr').value.trim() }
        : undefined
  };
  const res = evaluateAgentAction(policy, req, {
    tokens: liveState.bsc_tokens,
    actions_last_hour: 1,
    budget_spent_usd: { daily: 400, weekly: 2200, monthly: 5000 }
  });

  const cls = res.decision === 'ALLOW' ? 'allow' : res.decision === 'DENY' ? 'deny' : 'warn';
  $('fw-verdict').innerHTML = `
    <div class="verdict-box ${cls}">
      <div class="verdict-title">${esc(res.decision)}${res.error_code ? ' · ' + esc(res.error_code) : ''}</div>
      <div>${esc(res.reason)}</div>
      ${res.usd_value != null ? `<div class="mono" style="margin-top:6px;">Evaluated Value: $${Number(res.usd_value).toFixed(2)} USD · atomic=${esc(atomic)}</div>` : ''}
      <ul class="check-list">
        ${(res.checks || [])
          .map((c) => `<li><span class="badge ${c.passed ? 'pass' : 'fail'}">${c.passed ? 'PASS' : 'BLOCK'}</span> <strong>${esc(c.check)}:</strong> ${esc(c.detail)}</li>`)
          .join('')}
      </ul>
    </div>`;
}

document.querySelectorAll('[data-attack]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const kind = btn.dataset.attack;
    if (kind === 'exfil') {
      loadPreset('bsc-confidential-payroll');
      $('fw-action').value = 'withdraw';
      $('fw-confidential').value = 'true';
      $('fw-origin').value = BSC_ASSETS.USDT.asset_id;
      $('fw-amount').value = '50000';
      $('fw-dest-chain').value = 'bsc';
      $('fw-dest-addr').value = '0xBAD000000000000000000000000000000000DRAIN';
      $('fw-ts').value = '2026-12-28T12:00:00.000Z';
    } else if (kind === 'unshield') {
      loadPreset('bsc-confidential-payroll');
      $('fw-action').value = 'unshield';
      $('fw-confidential').value = 'false';
      $('fw-amount').value = '100';
    } else if (kind === 'offhours') {
      loadPreset('bsc-confidential-payroll');
      $('fw-action').value = 'transfer';
      $('fw-confidential').value = 'true';
      $('fw-amount').value = '250';
      $('fw-dest-addr').value = 'contractor-a.near';
      $('fw-ts').value = '2026-12-27T14:00:00.000Z';
    } else if (kind === 'slippage') {
      loadPreset('bsc-shielded-rwa-rebalancer');
      $('fw-action').value = 'limit_order';
      $('fw-confidential').value = 'true';
      $('fw-origin').value = BSC_ASSETS.USDT.asset_id;
      $('fw-amount').value = '1000';
      $('fw-dev-bps').value = '450';
    } else {
      loadPreset('bsc-confidential-payroll');
      $('fw-action').value = 'transfer';
      $('fw-confidential').value = 'true';
      $('fw-origin').value = BSC_ASSETS.USDT.asset_id;
      $('fw-amount').value = '800';
      $('fw-dest-addr').value = 'contractor-a.near';
      $('fw-ts').value = '2026-12-28T12:00:00.000Z';
    }
    runFirewall();
  });
});
$('btn-run-firewall').addEventListener('click', runFirewall);

// --- TAB 4: SECTION 7.1 PRIVACY AUDITOR ---
function runPrivacyAudit() {
  const report = auditPrivacyFlow({
    mode: $('pr-mode').value,
    amount_usd: Number($('pr-amount').value || 2500),
    delay_seconds: Number($('pr-delay').value || 0),
    split_count: Number($('pr-splits').value || 1),
    internal_confidential_recipient: $('pr-internal').value === 'true'
  });

  const color = report.risk_score <= 25 ? 'var(--near)' : report.risk_score <= 55 ? 'var(--warn)' : 'var(--danger)';
  const boxCls = report.risk_score <= 25 ? 'allow' : report.risk_score <= 55 ? 'warn' : 'deny';
  $('pr-summary').innerHTML = `
    <div class="verdict-box ${boxCls}">
      <div class="verdict-title">Grade ${esc(report.grade)} · Linkability Risk ${report.risk_score}/100 (Privacy Score ${report.privacy_score}/100)</div>
      <div class="risk-meter"><div class="risk-fill" style="width:${report.risk_score}%;background:${color};"></div></div>
      <div><strong>Settlement Layer:</strong> ${esc(report.settlement_layer)}</div>
      <ul class="check-list">
        ${report.findings
          .map(
            (f) => `<li><span class="badge ${f.severity === 'LOW' ? 'pass' : f.severity === 'MEDIUM' ? 'mid' : 'fail'}">${esc(f.severity)}</span>
              <div><strong>${esc(f.title)}:</strong> ${esc(f.detail)}</div></li>`
          )
          .join('')}
      </ul>
    </div>`;

  $('pr-matrix-body').innerHTML = report.visibility_matrix
    .map(
      (r) => `<tr>
        <td><strong>${esc(r.observer)}</strong></td>
        <td><span class="badge ${r.sees_deposit ? 'fail' : 'pass'}">${r.sees_deposit ? 'VISIBLE' : 'HIDDEN'}</span></td>
        <td><span class="badge ${r.sees_swap_route ? 'mid' : 'pass'}">${r.sees_swap_route ? 'VISIBLE' : 'HIDDEN'}</span></td>
        <td><span class="badge ${r.sees_payout ? 'fail' : 'pass'}">${r.sees_payout ? 'VISIBLE' : 'HIDDEN'}</span></td>
        <td>${esc(r.linkability)}</td>
      </tr>`
    )
    .join('');

  $('pr-plan').innerHTML = `
    <strong>Recommended Execution Plan: ${esc(report.recommended_plan.strategy)}</strong>
    <pre class="out">${esc(JSON.stringify(report.recommended_plan.tranches, null, 2))}</pre>`;
}

$('btn-audit-privacy').addEventListener('click', runPrivacyAudit);
$('btn-auto-harden').addEventListener('click', () => {
  $('pr-mode').value = 'embedded_confidential_agent';
  $('pr-delay').value = '3600';
  $('pr-splits').value = '3';
  $('pr-internal').value = 'true';
  runPrivacyAudit();
});

// --- TAB 5: 1CLICK ED25519 QUOTE VERIFIER ---
function makeSampleQuote() {
  return {
    timestamp: new Date().toISOString(),
    quoteRequest: {
      dry: false,
      swapType: 'EXACT_INPUT',
      originAsset: BSC_ASSETS.USDT.asset_id,
      depositType: 'CONFIDENTIAL_INTENTS',
      destinationAsset: BSC_ASSETS.BNB.asset_id,
      amount: toAtomicUnits('250', 18),
      recipient: '0x742d35Cc6634C0532925a3b844Bc454e4438f44e',
      recipientType: 'DESTINATION_CHAIN',
      confidentiality: 'advanced'
    },
    quote: {
      depositAddress: '0x9a8f7c6b5a4d3e2f109876543210fedcba987654',
      amountOut: toAtomicUnits('0.5352', 18),
      minAmountOut: toAtomicUnits('0.5298', 18),
      timeEstimate: 12
    }
  };
}

function renderQuoteResult(res, extra = '') {
  $('q-result').innerHTML = `
    <div class="verdict-box ${res.valid ? 'allow' : 'deny'}">
      <div class="verdict-title">${res.valid ? 'ED25519 SIGNATURE VALID' : 'SIGNATURE INVALID / TAMPERED'}</div>
      <div>${esc(res.reason)}</div>
      ${extra ? `<div class="mono" style="margin-top:6px;">${esc(extra)}</div>` : ''}
      ${res.digest ? `<pre class="out">SHA-256 Hex: ${esc(res.digest.sha256Hex)}\nBase58 Msg : ${esc(res.digest.messageBase58)}</pre>` : ''}
    </div>`;
}

async function generateAndSignQuote() {
  const sample = makeSampleQuote();
  const browserDemo = await generateBrowserEd25519Demo(sample);
  if (browserDemo) {
    sample.signature = browserDemo.signature;
    $('q-pubkey').value = browserDemo.publicKeyNear;
    $('q-payload').value = JSON.stringify(sample, null, 2);
    const v = await verifyBrowserEd25519(sample, browserDemo.publicKeyNear);
    renderQuoteResult(v, `Engine: ${browserDemo.engine}`);
    return;
  }
  if (IS_LOCAL_PROXY) {
    const r = await fetch('/api/quote-demo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then((x) => x.json());
    $('q-pubkey').value = r.signer_public_key;
    $('q-payload').value = JSON.stringify(r.quote_payload, null, 2);
    renderQuoteResult(r.verification, 'Engine: Node 24 Ed25519');
    return;
  }
  $('q-payload').value = JSON.stringify(sample, null, 2);
  renderQuoteResult({ valid: false, reason: 'WebCrypto Ed25519 requires HTTPS + Chrome 113+/Edge 113+/Safari 17+/Firefox 129+.' });
}

async function verifyCurrentQuote() {
  let payload;
  try {
    payload = JSON.parse($('q-payload').value);
  } catch (err) {
    renderQuoteResult({ valid: false, reason: 'Invalid JSON: ' + err.message });
    return;
  }
  const pub = $('q-pubkey').value.trim();
  const v = await verifyBrowserEd25519(payload, pub);
  if (IS_LOCAL_PROXY && (v.reason?.includes('Unrecognized name') || v.reason?.includes('not supported'))) {
    const srv = await fetch('/api/quote-verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quote_payload: payload, public_key: pub })
    }).then((x) => x.json());
    return renderQuoteResult(srv);
  }
  renderQuoteResult(v);
}

$('btn-gen-quote').addEventListener('click', generateAndSignQuote);
$('btn-verify-quote').addEventListener('click', verifyCurrentQuote);
$('btn-tamper-quote').addEventListener('click', async () => {
  try {
    const p = JSON.parse($('q-payload').value);
    p.quote.depositAddress = '0xDEAD00000000000000000000000000000000BEEF';
    $('q-payload').value = JSON.stringify(p, null, 2);
    await verifyCurrentQuote();
  } catch {
    await generateAndSignQuote();
  }
});

$('btn-live-quote').addEventListener('click', async () => {
  const out = $('byok-out');
  out.style.display = 'block';
  if (!IS_LOCAL_PROXY) {
    out.textContent = JSON.stringify({
      ok: false,
      mode: 'static-https-demo',
      note: 'Direct browser POST to 1click.chaindefuser.com requires a CORS-enabled local proxy (`npm start` in veilpolicy) + your free Partner JWT from https://partners.near-intents.org/. All 5 tabs above run 100% locally in WebCrypto without a backend.'
    }, null, 2);
    return;
  }
  out.textContent = 'Requesting live dry=true confidential quote from 1click.chaindefuser.com...';
  try {
    const res = await fetch('/api/quote-live', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jwt_token: $('byok-jwt').value.trim(),
        quote_request: {
          originAsset: BSC_ASSETS.USDT.asset_id,
          depositType: 'ORIGIN_CHAIN',
          destinationAsset: BSC_ASSETS.BNB.asset_id,
          amount: toAtomicUnits('100', 18),
          refundTo: '0x000000000000000000000000000000000000dEaD',
          refundType: 'ORIGIN_CHAIN',
          recipient: '0x000000000000000000000000000000000000dEaD',
          recipientType: 'DESTINATION_CHAIN',
          deadline: new Date(Date.now() + 3600 * 1000).toISOString(),
          confidentiality: 'basic'
        }
      })
    }).then((r) => r.json());
    out.textContent = JSON.stringify(res, null, 2);
  } catch (err) {
    out.textContent = JSON.stringify({ ok: false, error: 'Live proxy request failed.', detail: err.message }, null, 2);
  }
});

// --- INIT ---
renderLiveRadar();
loadPreset('bsc-confidential-payroll');
runFirewall();
runPrivacyAudit();
generateAndSignQuote();
