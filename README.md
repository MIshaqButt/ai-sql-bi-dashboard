# AI SQL BI Dashboard (`v1.0.0`)

[![CI](https://github.com/MIshaqButt/ai-sql-bi-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/MIshaqButt/ai-sql-bi-dashboard/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-cyan.svg)](LICENSE)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-38BDF8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

An open-source **Natural-Language SQL & BI Dashboard** built with **Next.js 15, React 19, TypeScript & Tailwind CSS v4**. Upload any CSV (or explore the pre-loaded SaaS & Mobile App Telemetry dataset), ask questions in plain English, inspect the auto-generated **SQL preview**, explore **interactive charts & KPIs**, and export results to CSV — with **zero API keys required**.

---

## Architecture

```mermaid
flowchart LR
    CSV["Uploaded CSV<br/>(or Sample Dataset)"] --> Parser["CSV Parser +<br/>Type Inference"]
    Prompt["Plain-English Question"] --> Engine["NL-to-SQL & Aggregation Engine<br/>(SUM / AVG / COUNT / GROUP BY / LIMIT)"]
    Parser --> Engine
    Engine --> UI["Interactive Bar Chart +<br/>SQL Preview + KPIs + CSV Export"]
```

---

## 3-Command Quick Start

```bash
git clone https://github.com/MIshaqButt/ai-sql-bi-dashboard.git
cd ai-sql-bi-dashboard
npm install && npm run dev
```

Open **http://localhost:3000** to start querying immediately.

---

## Verification & Tests

```bash
npm run typecheck
npm test
npm run build
```

---

## Author

Built by **Muhammad Ishaq Butt** — Senior Mobile & Full-Stack Engineer (Flutter · Next.js · NestJS · Python · AI).

- Portfolio: https://mishaqbutt-portfolio.vercel.app
- GitHub: https://github.com/MIshaqButt
- LinkedIn: https://www.linkedin.com/in/mishaqbutt/
- Medium: https://medium.com/@ishaq.info1
