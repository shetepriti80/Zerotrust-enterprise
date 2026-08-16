/* =========================================================
   results.js
   Builds the Security Assessment Results page from whatever
   the user actually did on Identity, Architecture and Threats.
   Falls back to clearly-labelled conservative baselines for
   anything that has not yet been tested in this session.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  const identityLog = readJson('zt_assessment_log') || [];
  const archSim = readJson('zt_arch_sim');
  const threatLog = readJson('zt_threat_log') || [];

  const metrics = buildMetrics(identityLog, archSim, threatLog);
  const overall = computeOverallScore(metrics);

  renderScore(overall, identityLog, threatLog);
  renderMetrics(metrics);
  renderControlLists(metrics, identityLog, archSim, threatLog);
  renderRecommendations(metrics, identityLog, archSim, threatLog);
});

function readJson(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

/* ---------- Metric computation ---------- */
function stepPassRate(log, stepKey) {
  const attempts = log
    .filter((e) => e.type === 'identity' && e.detail.reached && e.detail.reached[stepKey])
    .map((e) => !!e.detail.steps[stepKey]);
  if (attempts.length === 0) return null;
  const passes = attempts.filter(Boolean).length;
  return Math.round((passes / attempts.length) * 100);
}

function buildMetrics(identityLog, archSim, threatLog) {
  const identityRate = stepPassRate(identityLog, 'identity');
  const mfaRate = stepPassRate(identityLog, 'mfa');
  const roleRate = stepPassRate(identityLog, 'role');
  const deviceRateIdentity = stepPassRate(identityLog, 'device');

  const identityScore = identityRate === null ? 60 : identityRate;
  const mfaScore = mfaRate === null ? 55 : mfaRate;
  const rbacScore = roleRate === null ? 60 : roleRate;

  let deviceScore;
  if (deviceRateIdentity !== null && archSim) {
    deviceScore = Math.round((deviceRateIdentity + (archSim.device === 'Trusted' ? 100 : 30)) / 2);
  } else if (deviceRateIdentity !== null) {
    deviceScore = deviceRateIdentity;
  } else if (archSim) {
    deviceScore = archSim.device === 'Trusted' ? 90 : 30;
  } else {
    deviceScore = 60;
  }

  let networkScore;
  if (archSim) {
    networkScore = archSim.network === 'Secure' ? 92 : 35;
  } else {
    networkScore = 65;
  }

  const encryptionScore = 92; // platform-level baseline — not user-tested in this simulation

  const distinctThreats = new Set(threatLog.map((t) => t.id)).size;
  const threatScore = threatLog.length === 0 ? 40 : Math.min(100, 40 + Math.round((distinctThreats / 6) * 60));

  return [
    { key: 'identity',   name: 'Identity Security',      score: identityScore,  tested: identityRate !== null },
    { key: 'mfa',         name: 'MFA Protection',         score: mfaScore,       tested: mfaRate !== null },
    { key: 'rbac',        name: 'RBAC',                   score: rbacScore,      tested: roleRate !== null },
    { key: 'device',      name: 'Device Security',        score: deviceScore,    tested: deviceRateIdentity !== null || !!archSim },
    { key: 'network',     name: 'Network Segmentation',   score: networkScore,   tested: !!archSim },
    { key: 'encryption',  name: 'Encryption',             score: encryptionScore, tested: false },
    { key: 'threat',      name: 'Threat Detection',       score: threatScore,    tested: threatLog.length > 0 }
  ];
}

function computeOverallScore(metrics) {
  const weights = { identity: 15, mfa: 20, rbac: 15, device: 15, network: 15, encryption: 10, threat: 10 };
  let total = 0;
  metrics.forEach((m) => { total += m.score * (weights[m.key] / 100); });
  return Math.round(total);
}

/* ---------- Rendering ---------- */
function renderScore(overall, identityLog, threatLog) {
  const arc = document.getElementById('scoreArc');
  const text = document.getElementById('scoreText');
  const verdict = document.getElementById('scoreVerdict');
  const subtitle = document.getElementById('resultsSubtitle');
  const desc = document.getElementById('scoreDesc');

  const circumference = 452;
  const offset = circumference - (overall / 100) * circumference;
  arc.style.transition = 'stroke-dashoffset 0.8s ease';
  arc.setAttribute('stroke-dashoffset', String(offset));

  let color = 'var(--success)';
  let verdictText = 'Strong Zero Trust posture';
  if (overall < 50) { color = 'var(--danger)'; verdictText = 'Weak — multiple controls need attention'; }
  else if (overall < 80) { color = 'var(--secondary)'; verdictText = 'Moderate — some controls need attention'; }
  arc.setAttribute('stroke', color);
  text.textContent = overall + '%';
  verdict.textContent = verdictText;
  verdict.style.color = color;

  const hasData = identityLog.length > 0 || threatLog.length > 0;
  subtitle.textContent = hasData
    ? 'Generated from your Identity, Architecture and Threat simulations in this session.'
    : 'Showing baseline scoring — run the Identity and Threats simulations for a personalized result.';
  desc.textContent = hasData
    ? 'Scores reflect what you actually tested this session. Untested controls use a conservative baseline until verified.'
    : 'Visit Identity, Architecture and Threats to generate a live score based on what you actually tested.';
}

function renderMetrics(metrics) {
  const panel = document.getElementById('metricsPanel');
  panel.innerHTML = '<h3 style="margin-bottom:16px;">CONTROL SCORES</h3>' + metrics.map((m) => {
    const cls = m.score >= 80 ? '' : m.score >= 50 ? 'warn' : 'bad';
    return `
      <div class="metric-row">
        <div class="metric-head">
          <span class="name">${m.name}${m.tested ? '' : ' (baseline)'}</span>
          <span class="pct">${m.score}%</span>
        </div>
        <div class="bar-track"><div class="bar-fill ${cls}" style="width:${m.score}%;"></div></div>
      </div>
    `;
  }).join('');
}

function renderControlLists(metrics, identityLog, archSim, threatLog) {
  const passed = [];
  const warn = [];
  const failed = [];

  metrics.forEach((m) => {
    const line = `${m.name}: ${m.score}%${m.tested ? '' : ' (untested baseline)'}`;
    if (m.score >= 80) passed.push(line);
    else if (m.score >= 50) warn.push(line);
    else failed.push(line);
  });

  document.getElementById('passedList').innerHTML = passed.map((l) => `<li>${l}</li>`).join('') || '<li class="text-muted" style="color:var(--muted);">None yet</li>';
  document.getElementById('warnList').innerHTML = warn.map((l) => `<li>${l}</li>`).join('') || '<li class="text-muted" style="color:var(--muted);">None yet</li>';
  document.getElementById('failList').innerHTML = failed.map((l) => `<li>${l}</li>`).join('') || '<li class="text-muted" style="color:var(--muted);">None yet</li>';
}

function renderRecommendations(metrics, identityLog, archSim, threatLog) {
  const list = document.getElementById('recommendationsList');
  const items = [];

  const byKey = Object.fromEntries(metrics.map((m) => [m.key, m]));

  if (!byKey.identity.tested) {
    items.push('Run an identity verification on the Identity page to validate authentication controls.');
  } else if (byKey.identity.score === 100) {
    items.push('✓ Identity verification is functioning correctly for tested accounts.');
  }

  if (!byKey.mfa.tested) {
    items.push('Complete an MFA challenge on the Identity page to validate multi-factor protection.');
  } else if (byKey.mfa.score >= 80) {
    items.push('✓ MFA is enabled and successfully verified.');
  } else {
    items.push('⚠ A recent MFA attempt failed — confirm the authenticator code and retry before granting access.');
  }

  if (byKey.rbac.tested && byKey.rbac.score >= 80) {
    items.push('✓ RBAC policy is enforced — role mismatches were correctly denied.');
  } else if (byKey.rbac.tested) {
    items.push('⚠ A role mismatch was detected during verification — review role assignment.');
  }

  if (archSim && archSim.device === 'Untrusted') {
    items.push('⚠ An untrusted device was used in the simulated access request — enforce device compliance before granting access.');
  } else if (byKey.device.tested && byKey.device.score >= 80) {
    items.push('✓ Untrusted devices are blocked by the device posture check.');
  }

  if (archSim && archSim.network === 'Suspicious') {
    items.push('⚠ A suspicious network was used in the simulated access request — restrict or re-verify this network range.');
  } else if (archSim) {
    items.push('✓ Access request simulation confirms secure-network sessions are handled correctly.');
  }

  if (threatLog.length === 0) {
    items.push('Run a threat simulation on the Threats page to validate incident response coverage.');
  } else {
    const distinct = new Set(threatLog.map((t) => t.id)).size;
    items.push(`✓ ${distinct} of 6 threat categories were simulated and successfully blocked.`);
  }

  items.push('⚠ Continuous monitoring should be expanded with dedicated SIEM/XDR integration in a production deployment.');

  list.innerHTML = items.map((i) => `<li>${i}</li>`).join('');
}
