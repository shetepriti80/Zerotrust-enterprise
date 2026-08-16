/* =========================================================
   identity.js
   Identity verification, MFA, RBAC and device posture
   simulation for the ZeroTrust Enterprise Security Platform.

   SECURITY RULE (enforced throughout):
   Access is only ever marked GRANTED if every required check
   passes, in order. A failed MFA check can never be followed
   by a granted access decision.
   ========================================================= */

const ZT_USERS = {
  admin:    { password: 'ZeroTrust@123', role: 'Administrator',   mfa: '246810' },
  analyst:  { password: 'Analyst@123',   role: 'Security Analyst', mfa: '135790' },
  employee: { password: 'Employee@123',  role: 'Employee',         mfa: '111222' },
  guest:    { password: 'Guest@123',     role: 'Guest',            mfa: '000000' }
};

document.addEventListener('DOMContentLoaded', () => {
  renderSessionBanner();

  const form = document.getElementById('verifyForm');
  const resetBtn = document.getElementById('resetBtn');

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      runVerification();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      form.reset();
      resetSteps();
      hideBanner();
    });
  }
});

function renderSessionBanner() {
  const banner = document.getElementById('sessionBanner');
  if (!banner) return;
  const session = getSession();
  if (session && session.authenticated) {
    banner.style.display = 'block';
    banner.innerHTML = `
      <strong style="color:var(--success);">ACTIVE SESSION</strong>
      <p style="margin:8px 0 0; color:var(--muted); font-size:13.5px;">
        Authenticated as <strong style="color:var(--text);">${escapeHtml(session.username)}</strong>
        (${escapeHtml(session.role)}) &middot; MFA verified &middot; Device ${session.deviceTrusted ? 'trusted' : 'untrusted'}.
      </p>
      <button class="btn btn-danger" id="clearSessionBtn" style="margin-top:12px;">CLEAR SESSION</button>
    `;
    document.getElementById('clearSessionBtn').addEventListener('click', () => {
      sessionStorage.removeItem('zt_identity_session');
      banner.style.display = 'none';
    });
  } else {
    banner.style.display = 'none';
  }
}

function getSession() {
  try {
    const raw = sessionStorage.getItem('zt_identity_session');
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function resetSteps() {
  ['identity', 'password', 'mfa', 'role', 'device', 'access'].forEach((id) => {
    const el = document.getElementById('step-' + id);
    el.className = 'step-status pending';
    el.textContent = 'PENDING';
  });
}

function setStep(id, state, label) {
  const el = document.getElementById('step-' + id);
  el.className = 'step-status ' + state;
  el.textContent = label;
}

function hideBanner() {
  const banner = document.getElementById('decisionBanner');
  banner.className = 'decision-banner';
  banner.textContent = '';
}

function runVerification() {
  resetSteps();
  hideBanner();

  const username = document.getElementById('username').value.trim().toLowerCase();
  const password = document.getElementById('password').value;
  const role = document.getElementById('role').value;
  const mfa = document.getElementById('mfa').value.trim();
  const device = document.getElementById('device').value;

  const account = ZT_USERS[username];
  const failure = { step: null, reason: '' };
  const reached = { identity: false, password: false, mfa: false, role: false, device: false };

  // STEP 1 — Identity (does the username exist)
  reached.identity = true;
  const identityOk = !!account;
  setStep('identity', identityOk ? 'pass' : 'fail', identityOk ? '\u2713 VERIFIED' : '\u2715 FAILED');
  if (!identityOk) failure.step = failure.step || 'identity';

  // STEP 2 — Password
  let passwordOk = false;
  if (identityOk) {
    reached.password = true;
    passwordOk = account.password === password;
    setStep('password', passwordOk ? 'pass' : 'fail', passwordOk ? '\u2713 VERIFIED' : '\u2715 FAILED');
    if (!passwordOk) failure.step = failure.step || 'password';
  } else {
    setStep('password', 'fail', 'SKIPPED');
  }

  // STEP 3 — MFA (never allow a failed MFA check to grant access)
  let mfaOk = false;
  if (identityOk && passwordOk) {
    reached.mfa = true;
    mfaOk = account.mfa === mfa && mfa.length > 0;
    setStep('mfa', mfaOk ? 'pass' : 'fail', mfaOk ? '\u2713 VERIFIED' : '\u2715 FAILED');
    if (!mfaOk) failure.step = failure.step || 'mfa';
  } else {
    setStep('mfa', 'fail', 'SKIPPED');
  }

  // STEP 4 — Role match
  let roleOk = false;
  if (identityOk && passwordOk && mfaOk) {
    reached.role = true;
    roleOk = account.role === role;
    setStep('role', roleOk ? 'pass' : 'fail', roleOk ? '\u2713 VERIFIED' : '\u2715 FAILED');
    if (!roleOk) failure.step = failure.step || 'role';
  } else {
    setStep('role', 'fail', 'SKIPPED');
  }

  // STEP 5 — Device posture
  let deviceOk = false;
  if (identityOk && passwordOk && mfaOk && roleOk) {
    reached.device = true;
    deviceOk = device === 'trusted';
    setStep('device', deviceOk ? 'pass' : 'fail', deviceOk ? '\u2713 VERIFIED' : '\u2715 FAILED');
    if (!deviceOk) failure.step = failure.step || 'device';
  } else {
    setStep('device', 'fail', 'SKIPPED');
  }

  // STEP 6 — Final access decision
  const granted = identityOk && passwordOk && mfaOk && roleOk && deviceOk;
  setStep('access', granted ? 'pass' : 'fail', granted ? '\u2713 GRANTED' : '\u2715 DENIED');

  const banner = document.getElementById('decisionBanner');
  banner.classList.add('show');

  if (granted) {
    banner.classList.add('grant');
    banner.textContent = 'ACCESS GRANTED — CONTINUOUS VERIFICATION ACTIVE';

    const session = {
      authenticated: true,
      username: username,
      role: account.role,
      mfaVerified: true,
      deviceTrusted: true,
      timestamp: new Date().toISOString()
    };
    sessionStorage.setItem('zt_identity_session', JSON.stringify(session));
    logAssessmentEvent('identity', {
      passed: true,
      failedStep: null,
      steps: { identity: identityOk, password: passwordOk, mfa: mfaOk, role: roleOk, device: deviceOk },
      reached
    });
  } else {
    banner.classList.add('deny');
    const stepLabel = {
      identity: 'IDENTITY',
      password: 'PASSWORD',
      mfa: 'MFA',
      role: 'ROLE',
      device: 'DEVICE'
    }[failure.step] || 'UNKNOWN';
    banner.textContent = `ACCESS DENIED — FAILED AT ${stepLabel} VERIFICATION`;

    // A failed run never leaves a stale "authenticated" session behind.
    sessionStorage.removeItem('zt_identity_session');
    logAssessmentEvent('identity', {
      passed: false,
      failedStep: failure.step,
      steps: { identity: identityOk, password: passwordOk, mfa: mfaOk, role: roleOk, device: deviceOk },
      reached
    });
  }

  renderSessionBanner();
}

/* Record a lightweight, non-sensitive assessment event that results.html
   reads to build the dynamic security score. No credentials are stored. */
function logAssessmentEvent(type, detail) {
  try {
    const raw = sessionStorage.getItem('zt_assessment_log');
    const log = raw ? JSON.parse(raw) : [];
    log.push({ type, detail, timestamp: new Date().toISOString() });
    sessionStorage.setItem('zt_assessment_log', JSON.stringify(log.slice(-30)));
  } catch (err) {
    /* sessionStorage unavailable — assessment log is best-effort only */
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
