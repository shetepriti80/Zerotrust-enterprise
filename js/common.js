/* =========================================================
   common.js
   Shared behaviour for every page: mobile navigation toggle
   and the homepage terminal activity feed.
   ========================================================= */

document.addEventListener('DOMContentLoaded', () => {
  initNavToggle();
  initHomeTerminal();
});

/* ---------- Mobile navigation ---------- */
function initNavToggle() {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.main-nav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

/* ---------- Homepage terminal activity feed ---------- */
function initHomeTerminal() {
  const body = document.getElementById('homeTerminalBody');
  if (!body) return;

  const events = [
    { t: '12:41:02', msg: 'Identity verification initiated', cls: '' },
    { t: '12:41:05', msg: 'MFA challenge generated', cls: '' },
    { t: '12:41:07', msg: 'Device posture verified', cls: 'ok' },
    { t: '12:41:09', msg: 'Access policy evaluated', cls: '' },
    { t: '12:41:10', msg: 'Zero Trust decision completed: ACCESS GRANTED', cls: 'ok' },
    { t: '12:41:14', msg: 'Continuous monitoring active', cls: '' },
    { t: '12:41:19', msg: 'Anomalous login attempt flagged', cls: 'warn' },
    { t: '12:41:21', msg: 'Untrusted device blocked at policy engine', cls: 'bad' }
  ];

  body.innerHTML = '';
  let delay = 0;

  events.forEach((ev, idx) => {
    delay += 550;
    setTimeout(() => {
      const line = document.createElement('div');
      line.className = 'terminal-line' + (ev.cls ? ' ' + ev.cls : '');
      line.style.animationDelay = '0s';
      line.innerHTML = `<span class="t">[${ev.t}]</span> ${ev.msg}`;
      body.appendChild(line);
      body.scrollTop = body.scrollHeight;

      if (idx === events.length - 1) {
        const cursorLine = document.createElement('div');
        cursorLine.className = 'terminal-line';
        cursorLine.innerHTML = '<span class="t">root@zerotrust:~$</span><span class="terminal-cursor"></span>';
        body.appendChild(cursorLine);
      }
    }, delay);
  });
}
