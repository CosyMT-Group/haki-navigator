# Volume II, Phase 6: Community Pulse — Gap Analysis

## 1. DB Schema Status
- **Consultations Table:** Exists in `schema.ts` (lines 947-973).
- **Consultation Questions Table:** Exists (lines 993-1002).
- **Participation Responses Table:** Exists (lines 1004-1013).
- **Response Answers Table:** Exists (lines 1015-1021).
- **Response Receipts Table:** Exists (lines 1023-1028).
- **Moderation Reports Table:** Exists (lines 1030-1040).
- **Aggregate Publications Table:** Exists (lines 1042-1050).
- **Audit Events Table:** Exists (lines 975-982).
- **Gap:** The tables use `text` instead of `ENUM` for some fields (mode, status, questionType, reportType). While functional, this deviates from the instruction's strict `ENUM` requirement. However, `pgEnum` is already being used elsewhere in the project.

## 2. tRPC Router Status
- **participationRouter:** Exists in `server/routers/participation.ts` and is registered in `server/routers.ts`.
- **Gap:** The router implementation needs to be verified against the specific procedures required in Phase 6.

## 3. UI/UX Status
- **PulseCard Component:** MISSING.
- **PulseInbox Page:** MISSING.
- **PulseDetail Page:** MISSING.
- **PulseResults Page:** MISSING.
- **AdminPulse Management:** MISSING (partially covered by participation router).

## 4. Integration Status
- **App.tsx Routes:** MISSING.
- **Home.tsx Integration:** MISSING.

## 5. Summary of Work for Phase 6
1.  Verify/Refine `participationRouter` procedures.
2.  Create `PulseCard.tsx` component.
3.  Create `PulseInbox.tsx` page.
4.  Create `PulseDetail.tsx` page.
5.  Create `PulseResults.tsx` page.
6.  Register routes in `App.tsx`.
7.  Add Community Pulse section to `Home.tsx`.
8.  Seed example pulse data.
9.  Run `pnpm check` and commit.
