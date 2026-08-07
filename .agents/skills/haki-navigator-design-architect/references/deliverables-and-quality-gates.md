# HAKI Deliverables and Quality Gates

Use this reference to produce complete, buildable, and evidence-backed outputs. Adapt detail to scope; do not omit a section that materially affects safety, accessibility, architecture, or implementation.

## Label epistemic status

Use these labels consistently:

| Label | Meaning |
| --- | --- |
| **Observed** | Directly verified in code, documentation, rendered behavior, supplied artifact, or test output |
| **Inferred** | Strongly indicated by evidence but not directly confirmed |
| **Proposed** | A new recommendation or design decision |
| **Implemented** | Applied to the working implementation |
| **Not verified** | Relevant but unavailable, inaccessible, or not tested |

Do not present an inference or proposal as an existing HAKI standard.

## Platform audit deliverable

Use this structure for platform-wide or feature audits:

```markdown
# [Scope] UX/UI and Visual Architecture Audit

## Executive outcome
[The most consequential user and architecture findings, overall risk, and recommended direction.]

## Scope and evidence
[Applications, routes, roles, files, components, documents, previews, viewports, and tests inspected; exclusions and limitations.]

## Existing-system map
[Shells, routes, navigation, design foundations, components, capabilities, states, and shared dependencies.]

## Reuse and recovery map
| Element | Evidence | Current status | Decision | Rationale | Dependency or risk |

## Prioritized findings
[Use the evidence-backed finding format. Separate structural, journey, system, accessibility, responsive, content, and visual findings as useful.]

## Target architecture
[Recommended information, navigation, component, token, and state model.]

## Roadmap
| Priority | Work package | User outcome | Architectural leverage | Dependencies | Validation |

## Completion criteria
[Observable, testable outcomes.]
```

A platform audit must not become an unprioritized inventory of minor inconsistencies. Identify root causes and high-leverage system improvements.

## New-capability design specification

```markdown
# [Capability] Experience and Visual Architecture Specification

## Product intent
[Audience, problem, jobs, decisions, context, constraints, success conditions.]

## Existing-system fit
[Relevant routes, components, tokens, contracts, permissions, data, and reusable patterns.]

## Capability and information architecture
[Objects, hierarchy, relationships, navigation, entry points, and destinations.]

## End-to-end flows
[Primary and alternate flows with state matrices.]

## Screen and responsive system
| Surface | Purpose | Priority content | Primary actions | Components | Wide behavior | Narrow behavior |

## Component and token integration
[Reuse, extensions, new elements, semantics, variants, and migration implications.]

## State model
[Loading, empty, partial, success, warning, error, permission, offline, stale, and recovery states as applicable.]

## Accessibility, localization, privacy, and trust
[Requirements and design responses.]

## Content and icon guidance
[Labels, help, status, provenance, visual symbols, and alternatives.]

## Implementation sequence
[Dependencies, milestones, risk controls, and validation.]

## Acceptance criteria
[Observable outcomes by flow and viewport.]
```

## Existing-feature redesign deliverable

```markdown
# [Feature] Redesign

## Outcome and constraints
## Current-state evidence
## What to retain
## What to extend
## What to create or consolidate
## User-flow changes
## Before-and-after architecture
## Responsive screens and states
## Design-system impact
## Compatibility and migration
## Implementation plan or implemented changes
## Validation and acceptance criteria
```

Explain why each change improves a human outcome. Do not use “modernize” as a substitute for diagnosis.

## Homepage or landing deliverable

Include:

1. Audience and intent hierarchy.
2. Value proposition and primary actions.
3. Global and local navigation model.
4. Capability grouping and discovery logic.
5. Trust, proof, source, and service-status structure.
6. Section-by-section content and responsive composition.
7. Anonymous, authenticated, role-based, emergency, and degraded-service considerations as applicable.
8. Reused and proposed components, tokens, icons, illustrations, and motion.
9. Content guidance, accessibility, performance, and acceptance criteria.

When producing visual concepts, connect every section to an intended user understanding or action.

## Dashboard and analytics deliverable

```markdown
# [Audience] Dashboard Architecture

## Decisions supported
| Decision | Audience | Required evidence | Action enabled |

## Data and trust model
[Metric definitions, unit, period, source, freshness, quality, access, and uncertainty.]

## Information hierarchy
[Summary, alerts, KPIs, trends, comparisons, geography, detail, and action.]

## Filter and drill-down behavior
[Scope, persistence, reset, sharing, dependencies, and return context.]

## Visualization specification
| Question | Data | Representation | Interaction | Accessible alternative | Empty/error behavior |

## Responsive behavior
[What persists, reflows, collapses, transforms, or defers.]

## States and permissions
## Component and token mapping
## Validation and acceptance criteria
```

Do not propose a visualization without stating the question it answers.

## Design-system governance deliverable

```markdown
# HAKI Design-System Governance Review

## Current architecture and evidence
## Consistency and accessibility risks
## Token taxonomy and theme model
## Typography, color, spacing, grid, elevation, border, radius, and motion decisions
## Component inventory and consolidation map
## Iconography and visual-symbol system
## Responsive and cross-platform rules
## Contribution and review workflow
## Documentation, examples, tests, and ownership
## Migration roadmap and deprecation policy
## Adoption metrics and quality gates
```

Distinguish existing standards from proposed standards. Include migration effects before recommending renamed tokens or replaced components.

## Visual concept, diagram, graphic, storyboard, or presentation deliverable

Begin with the communication goal, audience, key message, evidence, format, viewing context, and intended action. Define the visual narrative before creating assets.

Include, as relevant:

- Story or frame sequence.
- Information and relationship hierarchy.
- Visual metaphor and why it is suitable.
- HAKI system mapping for typography, color, iconography, illustration, diagram language, and motion.
- Source and rights notes for external assets.
- Accessibility, legibility, aspect ratio, export, and responsive or presentation context.
- Review criteria for trust, clarity, and architectural coherence.

Avoid generic technology imagery that does not explain Human Navigation Intelligence Infrastructure.

## Implementation completion report

Use this structure after changing code:

```markdown
# Implementation outcome
[What user and system outcome now exists.]

## Architecture and reuse
[Existing elements reused or extended; new elements and why required.]

## Changes
| File or module | Change | Reason |

## Validation
| Check | Result | Evidence or limitation |

## Accessibility and responsive coverage
[Inputs, semantics, focus, content cases, viewports, and states checked.]

## Compatibility and remaining risk
[Contracts preserved, migrations, unverified areas, known limitations, and follow-up work.]
```

Keep the report proportional to the change, but never omit failed or unrun validation.

## Quality review matrix

Review every applicable category before completion. Use **Pass**, **Needs work**, **Not verified**, or **Not applicable** with evidence.

| Category | Pass condition |
| --- | --- |
| Human outcome | A defined audience can complete or understand the intended task more effectively |
| Information architecture | Labels, grouping, sequence, and relationships match user intent |
| Navigation | Orientation, destination, backtracking, and continuation are predictable |
| Interaction | Controls, feedback, prevention, confirmation, and recovery are complete |
| Content | Language is clear, specific, actionable, and appropriate to consequence |
| Visual hierarchy | Priority and reading order remain clear without decorative noise |
| Alignment and spacing | Layout uses coherent rhythm, grouping, and density |
| Design-system fit | Tokens, components, icons, and states reuse or responsibly extend the system |
| Accessibility | Semantics, keyboard, focus, alternatives, contrast, targets, errors, zoom, and motion are addressed |
| Responsive behavior | Task priority, context, and operability survive narrow, medium, and wide conditions |
| Cross-platform consistency | Shared meaning persists while platform conventions are respected |
| Trust | Identity, source, verification, freshness, status, privacy, and consequence are not overstated |
| Architecture | Routes, permissions, data, components, and dependencies remain coherent |
| Maintainability | The solution is composable, documented, testable, and not duplicated |
| Performance | Asset, rendering, data, and interaction choices avoid unnecessary cost |
| Validation | Relevant automated and rendered checks were completed and limitations disclosed |

## Acceptance-criteria pattern

Write observable criteria:

```text
Given [role, data, device, and starting state],
when [action or event],
then [visible, operable, and system outcome],
and [accessibility, state, persistence, or recovery condition].
```

Include representative ideal and non-ideal conditions. Avoid criteria such as “looks premium” unless translated into concrete hierarchy, consistency, responsiveness, accessibility, and quality requirements.

## Final self-review

Before delivering, verify:

1. The response begins with the outcome rather than a long process narrative.
2. Existing evidence and new proposals are clearly separated.
3. Reuse and extension decisions are explicit.
4. Major flows, states, permissions, responsive behavior, and accessibility are covered.
5. Visual decisions are tied to human outcomes and system semantics.
6. Implementation claims match actual changes and checks.
7. Unknowns, limitations, and remaining risks are visible.
8. The result is actionable by design, product, engineering, content, and accessibility stakeholders.
