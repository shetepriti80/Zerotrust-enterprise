/* =========================================================
   threats.js
   Threat catalog and interactive attack simulation for
   threats.html.
   ========================================================= */

const ZT_THREATS = [
  {
    id: 'external-attacker',
    name: 'External Attacker',
    risk: 'high',
    description: 'An outside actor attempts to breach the perimeter using stolen or brute-forced credentials.',
    vector: 'Credential stuffing / brute force from an untrusted external IP.',
    response: 'Identity and MFA checks stop the request even when a correct-looking password is used.',
    log: [
      { msg: 'Inbound login attempt from unrecognized IP range', cls: '' },
      { msg: 'Credential set matched — proceeding to MFA challenge', cls: 'warn' },
      { msg: 'MFA challenge issued to registered device', cls: '' },
      { msg: 'MFA response not received from attacker session', cls: 'bad' },
      { msg: 'Access request blocked by identity layer', cls: 'bad' }
    ],
    outcome: 'Brute-force pattern halted at the MFA challenge — no valid session was ever issued.'
  },
  {
    id: 'compromised-account',
    name: 'Compromised Account',
    risk: 'high',
    description: 'A legitimate account has been taken over, typically through phishing, and is used from an unfamiliar device.',
    vector: 'Phished credentials replayed from a new, unmanaged endpoint.',
    response: 'Device posture verification fails for the unrecognized endpoint, so the session is denied.',
    log: [
      { msg: 'Valid credentials submitted from new device fingerprint', cls: '' },
      { msg: 'Device posture check initiated', cls: '' },
      { msg: 'Device not enrolled in managed device inventory', cls: 'warn' },
      { msg: 'Device verification: FAILED', cls: 'bad' },
      { msg: 'Session denied — device does not meet trust baseline', cls: 'bad' }
    ],
    outcome: 'Stolen credentials were rejected at device verification before any resource was reached.'
  },
  {
    id: 'insider-threat',
    name: 'Insider Threat',
    risk: 'medium',
    description: 'A legitimate, authenticated employee attempts to access data outside the scope of their role.',
    vector: 'Authorized identity requesting an out-of-scope, sensitive resource.',
    response: 'Role-based access control and least privilege deny any request outside the assigned scope.',
    log: [
      { msg: 'Authenticated session detected — identity and MFA already verified', cls: '' },
      { msg: 'Request received for resource outside assigned role scope', cls: 'warn' },
      { msg: 'Policy engine evaluating role permissions', cls: '' },
      { msg: 'RBAC check: FAILED — role not authorized for resource', cls: 'bad' },
      { msg: 'Request denied and logged for review', cls: 'bad' }
    ],
    outcome: 'The out-of-scope request was denied by RBAC policy despite a valid, authenticated session.'
  },
  {
    id: 'untrusted-device',
    name: 'Untrusted Device',
    risk: 'high',
    description: 'A request originates from an unmanaged, jailbroken, or otherwise non-compliant device.',
    vector: 'Personal or unmanaged endpoint lacking required security controls.',
    response: 'The device posture check blocks the session before any policy or resource evaluation occurs.',
    log: [
      { msg: 'Connection request received', cls: '' },
      { msg: 'Device posture scan initiated', cls: '' },
      { msg: 'Missing endpoint protection signature detected', cls: 'warn' },
      { msg: 'Device verification: FAILED', cls: 'bad' },
      { msg: 'Access request blocked at device layer', cls: 'bad' }
    ],
    outcome: 'Session terminated — the device failed posture verification before reaching any resource.'
  },
  {
    id: 'suspicious-network',
    name: 'Suspicious Network',
    risk: 'medium',
    description: 'A request arrives through a flagged network, such as an anonymizing proxy or a known-bad IP range.',
    vector: 'VPN/proxy exit node or IP range flagged by threat intelligence.',
    response: 'Reduced network trust restricts the session to low-sensitivity resources, or blocks it outright.',
    log: [
      { msg: 'Session request received from flagged network range', cls: '' },
      { msg: 'Network trust score calculated', cls: '' },
      { msg: 'Network trust score below sensitive-resource threshold', cls: 'warn' },
      { msg: 'Policy engine restricting session scope', cls: 'bad' },
      { msg: 'Access to sensitive resources blocked', cls: 'bad' }
    ],
    outcome: 'Access was restricted — network trust could not be established for sensitive resources.'
  },
  {
    id: 'privilege-escalation',
    name: 'Privilege Escalation',
    risk: 'high',
    description: 'An authenticated user attempts to gain a higher level of access than their assigned role permits.',
    vector: 'Exploiting a misconfigured role, or directly requesting elevated permissions.',
    response: 'Every request re-validates the role against policy, so escalation attempts are caught immediately.',
    log: [
      { msg: 'Authenticated session requests elevated administrative scope', cls: '' },
      { msg: 'Policy engine re-evaluating identity and role for this request', cls: '' },
      { msg: 'Assigned role does not include requested privilege level', cls: 'warn' },
      { msg: 'Escalation check: FAILED', cls: 'bad' },
      { msg: 'Elevated access request blocked and flagged', cls: 'bad' }
    ],
    outcome: 'The escalation attempt was blocked the moment the policy engine re-checked the assigned role.'
  }
];

let ztSelectedThreat = null;

document.addEventListener('DOMContentLoaded', () => {
  renderThreatCards();

  const simulateBtn = document.getElementById('simulateBtn');
  if (simulateBtn) {
    simulateBtn.addEventListener('click', runAttackSimulation);
  }
});

function renderThreatCards() {
  const grid = document.getElementById('threatGrid');
  if (!grid) return;

  grid.innerHTML = ZT_THREATS.map((t) => `
    <div class="threat-card" data-id="${t.id}" tabindex="0" role="button" aria-pressed="false">
      <span class="risk ${t.risk}">${t.risk.toUpperCase()} RISK</span>
      <h3>${t.name}</h3>
      <p>${t.description}</p>
      <div class="threat-meta"><b>Vector:</b> ${t.vector}</div>
      <div class="threat-meta"><b>ZT Response:</b> ${t.response}</div>
    </div>
  `).join('');

  grid.querySelectorAll('.threat-card').forEach((card) => {
    card.addEventListener('click', () => selectThreat(card.dataset.id));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectThreat(card.dataset.id);
      }
    });
  });
}

function selectThreat(id) {
  ztSelectedThreat = ZT_THREATS.find((t) => t.id === id) || null;

  document.querySelectorAll('.threat-card').forEach((card) => {
    const isSelected = card.dataset.id === id;
    card.classList.toggle('selected', isSelected);
    card.setAttribute('aria-pressed', String(isSelected));
  });

  const info = document.getElementById('selectedThreatInfo');
  const simulateBtn = document.getElementById('simulateBtn');
  const outcome = document.getElementById('attackOutcome');
  outcome.classList.remove('show');

  if (ztSelectedThreat) {
    info.innerHTML = `<span style="color:var(--primary);">SELECTED:</span> ${ztSelectedThreat.name} &mdash; ${ztSelectedThreat.response}`;
    simulateBtn.disabled = false;
  }

  const body = document.getElementById('threatTerminalBody');
  body.innerHTML = '<div class="terminal-line">Ready to simulate &mdash; press SIMULATE ATTACK.</div>';
}

function runAttackSimulation() {
  if (!ztSelectedThreat) return;

  const body = document.getElementById('threatTerminalBody');
  const outcome = document.getElementById('attackOutcome');
  const headline = document.getElementById('outcomeHeadline');
  const sub = document.getElementById('outcomeSub');
  const simulateBtn = document.getElementById('simulateBtn');

  body.innerHTML = '';
  outcome.classList.remove('show');
  simulateBtn.disabled = true;

  let delay = 0;
  ztSelectedThreat.log.forEach((entry) => {
    delay += 550;
    setTimeout(() => {
      const line = document.createElement('div');
      line.className = 'terminal-line' + (entry.cls ? ' ' + entry.cls : '');
      const tag = tagForClass(entry.cls);
      line.innerHTML = `<span class="t">[${tag}]</span> ${entry.msg}`;
      body.appendChild(line);
      body.scrollTop = body.scrollHeight;
    }, delay);
  });

  setTimeout(() => {
    headline.textContent = 'THREAT DETECTED — ACCESS BLOCKED';
    sub.textContent = ztSelectedThreat.outcome;
    outcome.classList.add('show');
    simulateBtn.disabled = false;
    logThreatSimulation(ztSelectedThreat);
  }, delay + 400);
}

function tagForClass(cls) {
  if (cls === 'bad') return 'BLOCKED';
  if (cls === 'warn') return 'ALERT';
  return 'SCAN';
}

function logThreatSimulation(threat) {
  try {
    const raw = sessionStorage.getItem('zt_threat_log');
    const log = raw ? JSON.parse(raw) : [];
    log.push({ id: threat.id, name: threat.name, risk: threat.risk, blocked: true, timestamp: new Date().toISOString() });
    sessionStorage.setItem('zt_threat_log', JSON.stringify(log.slice(-20)));
  } catch (err) {
    /* best-effort only */
  }
}
