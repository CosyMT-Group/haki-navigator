# Route Resolution and Navigation Remediation Plan

**Plan status:** Read-only route-resolution plan; no implementation is approved by this document.  
**Scope:** Resolve the intended canonical destinations for `/workspace`, `/news`, `/saved`, `/dashboard`, `/ask-haki`, and identify the separate `/pulse/create` recovery item.  
**Preservation statement:** No route, component, database row, schema, migration, seed, RLS policy, secret, runtime setting, deployment setting, or civic-poll artifact changed during this work. The civic-poll package remains unapproved.

## Route-resolution decision

The requested direction is to remove ambiguous and dead-end navigation by assigning one canonical responsibility to each target. Existing pages are not automatically interchangeable: the current personal-workspace page is a privacy/data-rights contract rather than a user’s operational home; the business dashboard is for claimed-business operators; and the contextual Ask HAKI panels are not a universal conversation route. The plan therefore defines canonical destinations but preserves the need for a small, separately approved composition/route implementation where no suitable user-facing surface exists.

| Requested route | Proposed canonical destination | Decision rationale | Current behavior | Implementation status |
|---|---|---|---|---|
| `/workspace` | **Canonical authenticated workspace/home surface** at `/workspace`. Its initial composition should reuse existing authenticated journey/profile shortcuts rather than repurpose the privacy contract page. | `/personal-workspace` documents privacy/data categories, while `/my-journeys` is a functional journey surface but not a complete personal home. The product needs one clear user workspace. | Unregistered; BusinessProfile menu reaches `NotFound`. | **Planning only.** New route composition and access gate require separate approval. |
| `/dashboard` | **Redirect to `/workspace`**. | The user selected one canonical workspace/home and explicitly rejected two competing dashboards. Role-specific dashboards remain separate. | Unregistered generic route; conflicting role-specific dashboard routes already exist. | **Planning only.** Add one redirect after workspace route is approved. |
| `/news` | **Canonical public news/feed index** at `/news`, powered initially by the existing verified notice feed surface. | `NoticeInbox` is the existing public institutional update feed. The label “News & Insights” must not imply an invented editorial product. | Unregistered; BusinessProfile sidebar reaches `NotFound`. | **Planning only.** Reuse or adapt NoticeInbox after copy/IA confirmation. |
| `/saved` | **Saved Searches surface** at `/saved`, explicitly local-device-only in its initial release. | Current `UserPlatformContext` has saved/history helpers but no page or durable record contract. A clear local-only surface prevents false persistence claims. | Unregistered; BusinessProfile sidebar reaches `NotFound`; global Saved Searches control is inert. | **Planning only.** A small route/page can be implemented without schema changes after separate approval. |
| `/ask-haki` | **Canonical Haki assistant/conversation surface** at `/ask-haki`. | Existing AIChatBox is reusable UI, while BusinessProfile and CIPE assistants are contextual in-page experiences. Neither can be silently substituted for a general route. | Unregistered; sidebar reaches `NotFound`. | **Planning only.** Requires verification of the generic assistant procedure and safe public/authenticated context model before implementation. |
| `/pulse/create` | **Separate route-recovery item; no canonical destination selected yet.** | `participation.createPulse` creates a protected draft, but its full create/edit/open workflow and authorization semantics must be confirmed before a public CTA is wired. | Unregistered and captured as a likely slug by `/pulse/:slug`; both Pulse CTAs dead-end. | **Explicitly deferred.** Do not implement within the main navigation package until its workflow is approved. |

## Current candidates, entry points, and access requirements

| Target | Existing candidate surfaces | Navigation entry points | Current / proposed access requirement | Dead-end or overlap risk |
|---|---|---|---|---|
| Workspace | `/my-journeys` (authenticated user work), `/profile`, `/household`, `/personal-workspace` (privacy contract). | BusinessProfile user menu currently uses `/workspace`. | **Authenticated**. Unauthenticated visitors should see the existing sign-in path rather than a blank workspace. | No registered `/workspace`; treating the privacy contract as the home would misrepresent its purpose. |
| News | `/notices` → `NoticeInbox`. | BusinessProfile sidebar “News & Insights.” | **Public read**. | `/news` absent; changing `/notices` without alias/redirect would break established notice links. |
| Saved | Client-local `UserPlatformContext` saved items/search history. | BusinessProfile sidebar “Saved”; AppLayout heart labelled Saved Searches. | **No server access in initial local-only release.** Auth can enhance context but must not be implied as persistence. | `/saved` absent and header button inert. |
| Dashboard | `/business/dashboard`, `/institution/dashboard`, `/trust/organisations/:slug/dashboard`; planned `/workspace`. | BusinessProfile sidebar “Dashboard.” | `/dashboard` inherits **authenticated workspace** access only. Role-specific dashboards keep their own requirements. | A generic dashboard must not capture business/institution/trust dashboard paths or imply business management for ordinary users. |
| Ask HAKI | Contextual BusinessProfile and CIPE assistants; reusable `AIChatBox` component; existing Home/Navigate situation-guidance entry points. | BusinessProfile sidebar; contextual buttons remain in their pages. | **Public safe guidance** may be allowed; authenticated context/memory must be separately specified. | No generic route; redirecting to a business- or consultation-specific assistant loses context and surprises users. |
| Pulse create | `participation.createPulse` protected mutation creates a draft consultation; update/open procedures exist. | PulseInbox primary CTA and empty-state CTA. | **Authenticated**. | `/pulse/:slug` can consume the literal `create` unless a static `/pulse/create` route is registered ahead of it. The post-create/edit/publish path remains incomplete. |

## Route ordering and overlap safeguards

The application uses an ordered route switch. The following ordering rules should be tested during any future implementation.

| Rule | Required outcome |
|---|---|
| Register `/pulse/create` before `/pulse/:slug` if and only if Pulse creation is separately approved. | The static create path must not render `PulseDetail` for slug `create`. |
| Register `/workspace`, `/news`, `/saved`, `/dashboard`, and `/ask-haki` as exact static routes. | Each target is deterministic and does not depend on generic `:slug` matching. |
| Keep `/business/dashboard`, `/institution/dashboard`, and `/trust/organisations/:slug/dashboard` explicit. | `/dashboard` redirects only to `/workspace`; it must never replace an operator-specific dashboard. |
| Retain `/notices` while establishing `/news`. | Existing notice links remain valid; either alias one surface or use a backwards-compatible redirect after user acceptance testing. |
| Retain contextual Ask HAKI interactions. | A global `/ask-haki` route must complement—not remove or misroute—organization and consultation questions. |

## Proposed implementation packages — separate approval required

### Package NAV-A: Canonical workspace, dashboard, and news aliases

This package would introduce the canonical authenticated workspace/home surface, redirect `/dashboard` to it, and establish `/news` as a public feed backed by the existing notice surface. It would not introduce a business dashboard, a new editorial news system, data persistence, or database changes.

| File / surface | Proposed future change | Tests / acceptance criteria |
|---|---|---|
| `client/src/App.tsx` | Register `/workspace`, `/dashboard` redirect, and `/news` after their canonical components/aliases are selected. | A route matrix confirms each path renders/redirects correctly and role-specific dashboards remain distinct. |
| New or existing workspace page | Compose the authenticated workspace from existing personal journey/profile shortcuts, with sign-in state. | Unauthenticated visitors receive the existing sign-in experience; authenticated users see a usable workspace rather than a privacy specification. |
| `NoticeInbox` or route adapter | Establish `/news` as the canonical feed while retaining `/notices` compatibility. | Both paths reach the intended feed; existing notice detail links remain unaffected. |
| `BusinessProfile.tsx` | Point Workspace, News, and Dashboard controls to the approved canonical destinations. | No modified link reaches `NotFound`; labels match actual behavior. |

### Package NAV-B: Saved Searches and global Ask HAKI surfaces

This package would create two honest, user-oriented static routes. Saved Searches would initially show local-device state only. Ask HAKI would be a generic conversation page only after its procedure/context contract is verified.

| File / surface | Proposed future change | Tests / acceptance criteria |
|---|---|---|
| New `SavedSearches` page plus `/saved` route | Read existing local saved/search-history state; clearly state “saved on this device” until a durable contract exists. | Header and sidebar actions both produce a visible saved-search surface; reload behavior matches localStorage; no server write occurs. |
| New `AskHaki` page plus `/ask-haki` route | Reuse `AIChatBox` only with an existing, verified generic server procedure and a defined public/authenticated context policy. | Direct route works; contextual assistants continue working; no business/consultation context leaks into generic sessions. |
| `AppLayout.tsx` and `BusinessProfile.tsx` | Wire current Saved Searches / Ask HAKI entry points after routes exist. | Accessible labels, keyboard activation, and no `NotFound` navigation. |

### Package NAV-C: Pulse creation workflow recovery — intentionally separate

The plan identifies `/pulse/create` but does not include it in NAV-A or NAV-B implementation. Its existing protected mutation requires `title`, `slug`, optional description/window, anonymous-response setting, and privacy notice; it creates a draft. Before a creation page can be approved, product owners must confirm who may create pulses, how slugs are validated, what the draft-to-open path is, whether `openPulse` is ownership constrained, and where users land after creation. [1]

## Validation, deployment, monitoring, and rollback

Future implementation must add a table-driven route test covering every static route, redirect, and affected pre-existing route family. Browser verification must exercise the BusinessProfile menu/sidebar, AppLayout Saved Searches trigger, direct deep links, browser Back navigation, and mobile navigation. `pnpm check` must not add errors beyond the separately documented civic-poll baseline until that unapproved package is selected.

Each package is code-only unless a later explicit request establishes persistence. Deploy only after a checkpoint and a route-matrix pass. Monitor existing browser-console and server logs for `NotFound` hits on the affected paths, redirect loops, unauthorized workspace requests, assistant mutation failures, and any unexpected route shadowing. Rollback is code-only: restore the checkpoint immediately preceding the route package. Do not delete a route, schema, migration, data record, or configuration as a rollback shortcut.

## Explicit non-actions

This plan does not implement any navigation route, redirect, assistant page, saved-search page, or Pulse creation form. It does not alter the civic-poll package, database state, schemas, migrations, seeds, RLS, runtime configuration, secrets, or deployment configuration. The civic-poll durable package remains unapproved.

## Final approval choices

| Choice | Suggested approval boundary |
|---|---|
| NAV-A | “Approve canonical `/workspace`, `/dashboard` redirect, and `/news` route resolution using existing surfaces only; no schema, database, persistence, assistant, or Pulse workflow change.” |
| NAV-B Saved | “Approve a local-device-only `/saved` Saved Searches surface and its existing entry points; no database persistence or schema change.” |
| NAV-B Ask HAKI | “Approve a generic `/ask-haki` route only after confirming the existing generic assistant procedure and public/authenticated context model; no data retention or schema change.” |
| NAV-C Pulse | “Approve a separate discovery plan for the protected draft-to-open Pulse creation workflow before any `/pulse/create` route is added.” |

## Evidence references

[1]: `client/src/App.tsx:78-175`, `client/src/pages/BusinessProfile.tsx:346-354, 387-408`, `client/src/pages/PulseInbox.tsx:33-87`, and `server/routers/participation.ts:163-212` — route registry, current dead-end entry points, and Pulse creation contract.

[2]: `client/src/pages/PersonalWorkspaceContract.tsx:44-180`, `client/src/pages/BusinessDashboard.tsx:18-90`, and `client/src/components/AIChatBox.tsx:17-120` — existing candidate surfaces and their distinct responsibilities.

[3]: `audit/CIVIC_POLL_AND_NAVIGATION_IMPLEMENTATION_READINESS_2026-08-13.md` — civic-poll package remains a separate approval-gated integration.
