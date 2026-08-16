/* =========================================================
   architecture.js
   Policy engine simulation for the "Simulate Access Request"
   section of architecture.html. Applies role-based least
   privilege, device posture and network trust rules.
   ========================================================= */

const ZT_PERMISSIONS = {
  'Administrator':    ['Admin Console', 'Security Dashboard', 'Internal File Share', 'Public Knowledge Base'],
  'Security Analyst': ['Security Dashboard', 'Internal File Share', 'Public Knowledge Base'],
  'Employee':         ['Internal File Share', 'Public Knowledge Base'],
  'Guest':            ['Public Knowledge Base']
};

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('simForm');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    evaluateAccessRequest();
  });
});

function evaluateAccessRequest() {
  const role = document.getElementById('simRole').value;
  const resource = document.getElementById('simResource').value;
  const device = document.getElementById('simDevice').value;
  const network = document.getElementById('simNetwork').value;

  const decision = runPolicyEngine(role, resource, device, network);
  renderSimResult(decision);
  saveArchSim({ role, resource, device, network, decision: decision.verdict });
}

function runPolicyEngine(role, resource, device, network) {
  if (role === 'Unknown') {
    return {
      verdict: 'DENY',
      cls: 'deny',
      reason: 'Unrecognized identity — Zero Trust grants no implicit trust to an unverified user.'
    };
  }

  const allowedResources = ZT_PERMISSIONS[role] || [];
  if (!allowedResources.includes(resource)) {
    return {
      verdict: 'DENY',
      cls: 'deny',
      reason: `${role} is not authorized for "${resource}" under the least-privilege policy.`
    };
  }

  if (device === 'Untrusted') {
    return {
      verdict: 'DENY',
      cls: 'deny',
      reason: 'Device failed posture verification — untrusted devices are blocked regardless of identity.'
    };
  }

  if (network === 'Suspicious' && resource !== 'Public Knowledge Base') {
    return {
      verdict: 'DENY',
      cls: 'deny',
      reason: 'Network could not be verified as secure, so access to this sensitive resource is blocked.'
    };
  }

  if (role === 'Administrator' && network === 'Secure') {
    return {
      verdict: 'ALLOW',
      cls: 'allow',
      reason: 'Full access granted — identity, role, device and network all satisfy policy.'
    };
  }

  return {
    verdict: 'ALLOW LIMITED',
    cls: 'limited',
    reason: 'Access granted with reduced privileges and increased session monitoring, based on role scope or network risk.'
  };
}

function renderSimResult(decision) {
  const box = document.getElementById('simResult');
  const verdict = document.getElementById('simVerdict');
  const reason = document.getElementById('simReason');

  box.className = 'sim-result show ' + decision.cls;
  verdict.textContent = decision.verdict;
  reason.textContent = decision.reason;
}

function saveArchSim(data) {
  try {
    sessionStorage.setItem('zt_arch_sim', JSON.stringify({ ...data, timestamp: new Date().toISOString() }));
  } catch (err) {
    /* best-effort only */
  }
}
