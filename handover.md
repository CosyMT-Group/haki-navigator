# Haki Navigator: Developer Handover Document

Welcome to Haki Navigator. You are inheriting a **Universal Civic Operating System**, not a standard web application. 

This document explains the architecture you are taking over, the rules you must follow, and how to operate the platform.

---

## 1. The Core Philosophy: "Zero Hardcoding"

Haki Navigator is a pure rendering engine. **There is no business logic in the React code.** 
There are no `if (user.age > 18)` statements. There are no hardcoded arrays of categories. 

Everything—from the navigation menu to the eligibility rules for a passport—is driven by data stored in the database. 

---

## 2. The Five Pillars of the Architecture

The platform is built on five foundational engines. You must understand them before writing any code.

### Pillar 1: The Canonical Knowledge Model (CKM)
The CKM is the master database of civic reality. It defines 42 entity types (Organisations, Workflows, Laws, Locations, Contacts, etc.). 
- **Code Location**: `shared/ckm.ts`, `server/routers/ckm.ts`
- **Rule**: If you need to display information to a citizen, it must come from the CKM.

### Pillar 2: Universal Decision & Rules Engine (UDRE)
The UDRE handles all business logic, eligibility checks, fee calculations, and journey branching. It evaluates condition trees against citizen profiles and triggers deterministic actions.
- **Code Location**: `shared/udre.ts`, `server/routers/udre.ts`
- **Rule**: Never write `if/else` logic for civic rules in React. Write a UDRE rule in the Admin Dashboard instead.

### Pillar 3: Knowledge Governance
Every piece of knowledge in the CKM must pass through a strict governance lifecycle (Draft → In Review → Verified → Published) before citizens can see it. It tracks sources, evidence, and quality scores.
- **Code Location**: `shared/governance.ts`, `server/routers/governance.ts`

### Pillar 4: Operational Intelligence (OPS)
The OPS engine collects real-time signals (e.g., "The queue at Huduma Centre is 3 hours long") and aggregates them into privacy-safe insights without altering the official CKM data.
- **Code Location**: `shared/ops.ts`, `server/routers/ops.ts`

### Pillar 5: Platform Control Plane (PCP)
The PCP manages feature flags, remote configuration, A/B experiments, operational announcements, and kill switches.
- **Code Location**: `shared/pcp.ts`, `server/routers/pcp.ts`

---

## 3. The Implementation Constitution

You are legally bound by the **Implementation Constitution** (`references/IMPLEMENTATION-CONSTITUTION.md`). 

The architecture is **FROZEN**. You may not introduce new database tables, new tRPC routers, or new architectural layers without a formal architecture review.

All your future work will fall into one of four categories:
1. **Knowledge Population**: Writing seed scripts or using the Admin UI to add data.
2. **Feature Implementation**: Building new UI that consumes the existing APIs.
3. **UX Refinement**: Improving CSS, accessibility, or interaction design.
4. **Production Hardening**: CI/CD, logging, monitoring, and security.

---

## 4. How to Run the Platform

### Tech Stack
- **Frontend**: React, TailwindCSS, Vite, Lucide Icons
- **Backend**: Node.js, tRPC, Drizzle ORM
- **Database**: MySQL / TiDB

### Commands
```bash
# Install dependencies
npm install

# Push the database schema (Run this first!)
npm run db:push

# Seed the database (Taxonomy first, then CKM)
node scripts/seed-taxonomy.mjs
node scripts/seed-ckm-kenya.mjs
node scripts/seed-phase27-identity.mjs

# Start the development server
npm run dev
```

---

## 5. The Admin Dashboards

You have access to five powerful admin dashboards at `/admin/*`:
1. `/admin/ckm` — Populate and manage the knowledge graph.
2. `/admin/udre` — Build and simulate decision rules.
3. `/admin/governance` — Manage the editorial workflow and verify data.
4. `/admin/ops` — Monitor real-time civic intelligence.
5. `/admin/pcp` — Toggle feature flags and broadcast announcements.

---

## 6. Your First Task

Your first task is **Knowledge Population**. The architecture is perfect, but the database needs more data.
Look at `scripts/seed-phase27-identity.mjs` to see how the Identity domain was seeded. Replicate that pattern for Health, Business, or Transport.

Good luck. You are building the future of civic technology.
