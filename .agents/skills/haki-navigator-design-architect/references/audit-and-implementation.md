# HAKI Audit and Implementation Playbook

Use this reference for codebase audits, design reviews, feature recovery, redesigns, and production implementation.

## Choose the audit depth

Match the audit to the assignment while always inspecting enough context to avoid isolated decisions.

| Depth | Use when | Minimum coverage |
| --- | --- | --- |
| Focused | One component, screen, or flow | The target, its shared primitives, parent layout, adjacent states, tokens, tests, and responsive behavior |
| Feature | One capability or journey | All routes, roles, data states, navigation entries, components, contracts, tests, and documentation for that capability |
| Platform | Platform-wide UX/UI or design-system audit | Application shells, route families, roles, navigation, shared libraries, tokens, icons, major journeys, representative screens, build structure, and governance |

Do not interpret “audit the entire platform” as “read every line.” Build a systematic inventory, inspect representative implementations, trace anomalies deeply, and disclose sampling limits.

## Start with repository orientation

1. Read repository instructions and product documentation.
2. Identify frameworks, package boundaries, application entry points, manifests, build commands, and shared libraries.
3. Map route families, layouts, role or tenant boundaries, and public versus protected surfaces.
4. Locate design-system sources, theme providers, token files, global styles, component catalogs, icon sources, and story or preview environments.
5. Locate tests, accessibility checks, screenshots, product specifications, design exports, analytics instrumentation, and known-issue records when present.
6. Preserve unrelated local work. Do not reset, overwrite, reformat, rename, or upgrade broadly without explicit need.

## Build the platform inventory

Create an evidence-backed inventory using this structure:

| Surface | Current source | Shared dependencies | Roles | States found | Responsive evidence | Decision |
| --- | --- | --- | --- | --- | --- | --- |
| `[route or feature]` | `[files/components]` | `[tokens/layouts/APIs]` | `[roles]` | `[states]` | `[breakpoints/previews]` | Reuse / Extend / Create / Recover / Consolidate / Deprecate |

Cover, as applicable:

- Application shells, headers, footers, sidebars, mega menus, breadcrumbs, tabs, drawers, floating panels, and route transitions.
- Home, search, Ask HAKI, Organization Intelligence, CIPE, participation, polling, emergency, human journeys, knowledge, profile, settings, notification, and dashboard surfaces.
- Cards, lists, tables, forms, dialogs, filters, charts, maps, timelines, progress trackers, wizards, status patterns, and feedback states.
- Tokens, themes, typography, icons, imagery, elevation, radii, motion, grids, breakpoints, and localization behavior.

## Search with multiple lenses

Do not rely on directory names alone. Search using:

| Lens | Examples |
| --- | --- |
| User language | Labels, headings, actions, capability names, errors, and help text |
| Technical symbols | Component names, routes, exported functions, types, state keys, feature flags, and API paths |
| Visual primitives | Token names, CSS variables, utility classes, icon imports, variant definitions, and breakpoint rules |
| Behavior | Click handlers, navigation calls, permissions, loading flags, empty states, validation, and error boundaries |
| Architecture | Imports, shared packages, providers, layouts, registries, schemas, and tests |

Trace imports and consumers before declaring anything unused. Compare similarly named components by behavior and dependency, not only by appearance.

## Detect disconnected or incomplete functionality

Treat hidden, disconnected, or unfinished functionality as an **investigation**, not an automatic recovery target.

Classify each candidate:

| Status | Evidence | Action |
| --- | --- | --- |
| Intentionally gated | Feature flag, permission, product note, staged rollout, or environment condition | Preserve the gate and document it |
| Disconnected but viable | Complete route and dependencies, valid permissions, tests or clear product intent | Propose reconnection and verify entry points |
| Incomplete | Missing states, data, permissions, content, tests, or responsive behavior | Define completion work before exposure |
| Duplicated | Parallel implementation overlaps an established capability | Consolidate through a migration path |
| Obsolete or risky | Stale contract, security concern, broken dependency, or superseded model | Do not expose; recommend deprecation or remediation |
| Unclear | Insufficient evidence of intent or safety | Ask for product confirmation before exposing or deleting |

Before recovering a capability, verify:

1. Product intent and audience.
2. Authentication, authorization, tenant, and privacy boundaries.
3. Data contracts and failure behavior.
4. Navigation entry points and deep links.
5. Complete UX states and accessibility.
6. Responsive behavior and content readiness.
7. Tests, instrumentation, rollout, and rollback considerations.

## Diagnose systematically

Evaluate each issue across these dimensions:

| Dimension | Questions |
| --- | --- |
| Human outcome | What task, decision, or understanding is blocked? Who is affected? |
| Information architecture | Is content grouped, labeled, sequenced, and linked according to user intent? |
| Navigation | Can people predict where actions lead, recover orientation, and avoid unnecessary depth? |
| Interaction | Are controls understandable, consistent, forgiving, and efficient? |
| Content | Are labels, instructions, statuses, and errors specific and actionable? |
| Visual hierarchy | Does attention follow task priority, consequence, and reading order? |
| System consistency | Does the surface use shared tokens, components, icons, and state models? |
| Accessibility | Are semantics, focus, keyboard behavior, alternatives, contrast, target size, motion, and errors handled? |
| Responsiveness | Does the information hierarchy adapt meaningfully across viewport and input modes? |
| Trust and safety | Are identity, verification, source, freshness, permissions, consequence, and next action clear? |
| Architecture | Does the design align with existing routes, contracts, state, permissions, and component boundaries? |

Use severity labels based on consequence rather than visual annoyance:

| Severity | Definition |
| --- | --- |
| Critical | Prevents a high-consequence task, creates safety or access risk, or exposes protected behavior |
| High | Blocks a primary journey for many users or creates serious misunderstanding |
| Medium | Adds avoidable effort, inconsistency, or accessibility difficulty but has a workaround |
| Low | Creates polish or maintainability debt without materially blocking the task |

When prioritizing a roadmap, consider user impact, reach, risk, architectural leverage, dependencies, confidence, and effort. Explain the reasoning; do not hide judgment behind an unexplained score.

## Produce evidence-backed findings

Use this finding format:

```markdown
### [Finding title]

**Status:** Observed / Inferred / Proposed
**Severity:** Critical / High / Medium / Low
**Evidence:** `[route, file, component, screenshot, or behavior]`
**Affected audiences and task:** [who and what]
**Problem:** [what fails and why it matters]
**System cause:** [architecture, component, content, token, or process cause]
**Decision:** Reuse / Extend / Create / Recover / Consolidate / Deprecate
**Recommendation:** [specific change]
**Acceptance evidence:** [observable outcome or test]
```

Separate a missing inspection from a negative finding. “Not verified” is not the same as “not implemented.”

## Plan implementation safely

Before editing, state the target outcome, affected surfaces, reuse decisions, expected files or modules, compatibility constraints, validation approach, and material unknowns. Keep this plan concise for small changes and more explicit for platform work.

Implement in this order when applicable:

1. Correct architecture, data, permissions, and state semantics.
2. Reuse or extend tokens and shared primitives.
3. Build shared compositions or feature components.
4. Integrate route or screen behavior.
5. Add responsive adaptations and complete states.
6. Add accessibility semantics and interactions throughout, not as a final patch.
7. Add or update tests and documentation.
8. Render, inspect, and refine representative scenarios.

Prefer semantic variants over page-specific overrides. Prefer composition over copied markup. Prefer an existing dependency over a new one. Introduce a new dependency only when it provides material value that cannot be achieved safely with the current stack.

Do not silently:

- Replace the framework, router, state layer, component library, or styling system.
- Change public contracts, routes, authorization behavior, content schemas, or analytics semantics.
- Delete apparently unused functionality without tracing consumers and confirming intent.
- Rewrite unrelated files, broad-format the repository, or overwrite local modifications.
- Create a parallel token system or duplicate component library.
- Commit, publish, deploy, or perform irreversible operations unless the user requested them and required confirmation has been obtained.

## Validate behavior and visuals

Use the project’s existing validation commands. Cover the narrowest relevant checks plus an appropriate broader regression check.

| Area | Validate |
| --- | --- |
| Build integrity | Type checks, linting, build, targeted and existing tests |
| Routes and data | Entry points, deep links, permissions, data states, errors, and recovery |
| Interaction | Keyboard operation, focus visibility/order, pointer and touch behavior, escape/cancel, validation, and confirmation |
| Content | Realistic short, long, missing, localized, and sensitive content |
| Responsiveness | Representative narrow, medium, and wide viewports; reflow; overflow; target sizes; task priority |
| Visual system | Token use, hierarchy, spacing, alignment, icon consistency, chart legibility, and state consistency |
| Motion | Purpose, duration consistency, interruption, and reduced-motion behavior |
| Trust | Status, source, identity, freshness, verification, consequence, and next actions |

Inspect rendered output when possible. Do not infer visual quality from source code alone.

## Report implementation completion

Summarize:

1. The human and architectural outcome.
2. Reused and extended assets.
3. New or consolidated assets and why they were necessary.
4. Changed files or modules.
5. Tests and rendered scenarios checked.
6. Accessibility and responsive coverage.
7. Known limitations, unverified areas, migration concerns, and recommended next steps.

Never claim a check passed when it was not run. Distinguish failures caused by the change from pre-existing failures when evidence supports that distinction.
