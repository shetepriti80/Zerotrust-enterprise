# ZeroTrust Enterprise Security Platform

A frontend-only, browser-based simulation of **Zero Trust Architecture for Enterprise Security**, built as an academic minor project. It demonstrates identity verification, multi-factor authentication, role-based access control, device and network trust evaluation, threat simulation, and dynamic security scoring — all with no backend, no database, and no API key.

> **"Never Trust. Always Verify."**

---

## 🚀 Live Demo

🌐 **[Visit ZeroTrust Enterprise Security](https://shetepriti80.github.io/Zerotrust-enterprise/)**

---

## Project Overview

Traditional perimeter-based security trusts anything already inside the network. Zero Trust removes that assumption: every user, device and request is verified continuously, no matter where it comes from. This platform simulates that model end-to-end in the browser so the underlying concepts can be explored and tested interactively.

## Objectives

- Explain and demonstrate "Never Trust, Always Verify".
- Demonstrate identity verification and multi-factor authentication (MFA).
- Demonstrate role-based access control (RBAC) and least privilege.
- Demonstrate device and network/security verification.
- Demonstrate micro-segmentation and encryption concepts.
- Simulate insider and external threats.
- Test access-control policies interactively.
- Display security results and recommendations.

## Features

| Page | What it does |
|---|---|
| **Home** | Landing dashboard with live security status cards and a simulated activity feed. |
| **Identity** | Interactive login simulation: identity → password → MFA → role → device → access decision, with a step-by-step verification panel. |
| **Architecture** | A visual Zero Trust request-flow diagram, eight core control cards, and an interactive "Simulate Access Request" policy engine. |
| **Threats** | Six selectable attack scenarios (external attacker, compromised account, insider threat, untrusted device, suspicious network, privilege escalation), each with a terminal-style simulated response. |
| **Results** | A dynamic Zero Trust score and control breakdown, generated from what you actually tested on Identity, Architecture and Threats in the current session. |
| **About** | Project objectives, tech stack, principles, workflow, limitations and future scope. |

## Zero Trust Principles Demonstrated

- **Never trust, always verify** — every access request is evaluated, every time.
- **Assume breach** — controls are designed as if an attacker may already be inside.
- **Verify explicitly** — identity, credentials, MFA, role, device and network are all checked.
- **Least privilege** — each role (Administrator, Security Analyst, Employee, Guest) only reaches the resources it needs.
- **Micro-segmentation** — resources are isolated so a single compromised zone can't spread.

## Technology Stack

- HTML5
- CSS3 (Grid, Flexbox, custom properties, media queries — no framework)
- Vanilla JavaScript (no build step, no dependencies)
- GitHub Pages for static hosting

No PHP, no SQL/NoSQL database, no Node/Express backend, and no API keys are required. Session state (the current login, the last policy simulation, and threat-simulation history) is kept in the browser's `sessionStorage` only, and is never transmitted anywhere.

## Project Structure

```
ZeroTrust-Enterprise/
│
├── index.html
├── identity.html
├── architecture.html
├── threats.html
├── results.html
├── about.html
│
├── css/
│   └── style.css
│
├── js/
│   ├── common.js
│   ├── identity.js
│   ├── architecture.js
│   ├── threats.js
│   └── results.js
│
├── assets/
│   ├── logo.svg
│   └── README.md
│
└── README.md
```

## How to Run Locally

No build tools or servers are required.

1. Download or clone this folder.
2. Open `index.html` directly in a browser, **or** serve it locally for the most reliable experience:
   ```bash
   cd ZeroTrust-Enterprise
   python3 -m http.server 8000
   ```
3. Visit `http://localhost:8000` in your browser.

## How to Deploy to GitHub Pages

1. Create a new GitHub repository named `ZeroTrust-Enterprise` (or any name you prefer).
2. Push the contents of this folder to the repository's `main` branch.
3. In the repository, go to **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to `Deploy from a branch`, branch `main`, folder `/ (root)`.
5. Save. Your site will be published at:
   ```
   https://USERNAME.github.io/ZeroTrust-Enterprise/
   ```

All internal links use relative paths (`css/style.css`, `js/identity.js`, `assets/logo.svg`), so the project works whether it's opened locally or hosted from a subpath on GitHub Pages.

## Demo Credentials

Used on the **Identity** page to test the verification flow:

| Username | Password | Role | MFA Code |
|---|---|---|---|
| `admin` | `ZeroTrust@123` | Administrator | `246810` |
| `analyst` | `Analyst@123` | Security Analyst | `135790` |
| `employee` | `Employee@123` | Employee | `111222` |
| `guest` | `Guest@123` | Guest | `000000` |

Enter an incorrect MFA code, or select a role that doesn't match the account, to see Zero Trust correctly deny access at that exact step.

## Important Note

This is an **educational simulation** built for an academic minor project. It is designed to illustrate Zero Trust concepts clearly, not to serve as a production identity, authentication, or security system. Do not reuse the demo credentials or client-side logic as an actual authentication mechanism.

## Future Improvements

- Integrate a real identity provider (OAuth2 / OpenID Connect).
- Connect a real policy engine (e.g. Open Policy Agent) for attribute-based access control.
- Add real device attestation and endpoint telemetry.
- Add persistent, server-side audit logging for compliance reporting.

---

**Developer:** Priti Shete
