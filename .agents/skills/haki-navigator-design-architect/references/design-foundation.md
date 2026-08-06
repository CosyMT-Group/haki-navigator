# HAKI Design Foundation

Use this reference when defining or governing HAKI tokens, components, iconography, visual language, motion, or cross-platform consistency. Treat existing approved brand and product sources as authoritative. Treat all unspecified values below as architecture and selection guidance, not invented brand standards.

## Translate the HAKI vision into design behavior

| Principle | Design implication | Avoid |
| --- | --- | --- |
| Human navigation | Make orientation, next actions, dependencies, and recovery paths continuously clear | Decorative complexity and unexplained destinations |
| Connected knowledge | Reveal relationships, provenance, context, and pathways between people, organizations, services, places, and decisions | Isolated cards with no navigational meaning |
| Organizational intelligence | Make identity, mandate, hierarchy, services, evidence, status, and related entities understandable | Dense data without task framing |
| Decision support | Prioritize meaning, comparisons, consequences, confidence, and action over raw volume | Dashboards that display metrics without decisions |
| Civic participation | Explain purpose, eligibility, process, deadlines, evidence, status, and impact | Engagement mechanics that obscure consequence or legitimacy |
| Institutional trust | Clarify source, authority, verification, freshness, privacy, access, and system state | Unsupported claims, ambiguous badges, and manipulative urgency |
| Long-term infrastructure | Use semantic, composable, documented patterns that can evolve without visual fragmentation | Trend-driven styling and one-off components |

## Use a layered system architecture

Organize the design system into layers so a visual change does not silently change meaning.

| Layer | Responsibility | Examples |
| --- | --- | --- |
| Foundations | Raw scales and platform primitives | Base color ramps, type families, spacing scale, grid, breakpoints, motion durations |
| Semantic tokens | Stable purpose independent of theme | Surface, text, border, action, status, focus, data-category tokens |
| Component tokens | Controlled component-level decisions | Button height, card padding, dialog width, navigation indicator |
| Components | Accessible interaction contracts and variants | Button, link, field, card, table, dialog, tab, badge, tooltip |
| Compositions | Reusable multi-component arrangements | Search result, organization summary, KPI group, filter bar, stepper |
| Templates | Responsive page or journey structures | Dashboard shell, organization page, participation flow, emergency page |
| Product surfaces | Content and behavior assembled for a user outcome | Ask HAKI, CIPE, Business Intelligence, Human Journeys |

Do not skip from a raw value to repeated page-specific styling. Promote a recurring meaning into an appropriate semantic or component token.

## Govern token decisions

Use a semantic naming model:

```text
[category].[role].[state].[emphasis]
```

Examples of architecture, not mandatory literal names:

```text
color.surface.default
color.text.muted
color.action.primary.hover
color.status.warning.strong
space.component.inline
motion.feedback.fast
elevation.overlay.modal
```

Before adding a token, confirm that it expresses a reusable meaning, is not already represented, works across themes where applicable, and has documented consumers. Deprecate through migration rather than silent deletion.

## Typography

Build a restrained hierarchy that preserves reading comfort, information density, localization, and platform consistency.

- Use semantic text roles such as display, page title, section heading, body, supporting text, label, data value, code, and caption.
- Keep heading order aligned with document structure; do not select heading levels merely for size.
- Establish readable line length, line height, paragraph rhythm, and robust fallback fonts.
- Test long organization names, numbers, dates, translated labels, mixed scripts, abbreviations, and user-generated content.
- Use weight, size, spacing, and placement together; do not make color the only hierarchy signal.
- Reserve highly expressive display treatments for appropriate narrative surfaces, not dense operational workflows.

## Color

Use color semantically and sparingly.

| Role | Purpose |
| --- | --- |
| Brand | Recognition and high-level identity |
| Neutral | Surfaces, text, borders, structure, and density |
| Action | Interactive affordance and focus |
| Status | Success, information, warning, error, pending, disabled, or verified meaning |
| Data | Categorical, sequential, diverging, geographic, or threshold communication |

Never assign official color values without a source. When proposing a palette, define light and dark surface relationships, text and icon contrast, interactive states, status pairing, chart behavior, print or export considerations, and color-vision robustness.

Do not rely on color alone. Pair status and data meaning with text, shape, pattern, position, or iconography as appropriate.

## Spacing, grid, and responsive structure

Use a consistent spacing scale and align component internals, inter-component gaps, section rhythm, and page margins to it. Define exceptions only when content or touch requirements justify them.

Design responsive behavior from **task priority**, not device labels alone:

1. Identify what must remain visible, actionable, or comparable.
2. Determine when content can wrap, stack, scroll, collapse, summarize, or move into a detail view.
3. Preserve orientation and primary action access.
4. Avoid hiding essential context merely to produce a clean narrow screenshot.
5. Test content-driven breakpoints and realistic density.

For wide operational screens, constrain reading content while allowing data views to use appropriate width. For tables, decide explicitly among responsive columns, prioritization, horizontal scrolling, cards, or progressive disclosure; never let accidental overflow choose the behavior.

## Elevation, borders, and radii

Use depth to communicate layering and interaction, not prestige. Keep a small semantic elevation set for raised controls, sticky navigation, popovers, dialogs, and critical overlays. Preserve sufficient structural boundaries without outlining every element.

Use corner radius consistently by component family and interaction meaning. Avoid mixing unrelated radius styles or using extreme rounding that weakens institutional clarity.

## Components and states

Define each component by:

| Contract | Required definition |
| --- | --- |
| Purpose | User problem the component solves |
| Anatomy | Required and optional sub-elements |
| Variants | Meaningful differences, not stylistic permutations |
| States | Default, hover, focus, active, selected, disabled, loading, success, warning, error, and other relevant states |
| Behavior | Input, output, validation, dismissal, navigation, and persistence |
| Content | Labels, limits, truncation, localization, and empty behavior |
| Accessibility | Semantics, name, role, value, keyboard model, focus, announcement, alternatives |
| Responsiveness | Reflow, density, touch behavior, and overflow |
| Theming | Semantic token mapping |
| Evidence | Examples, tests, screenshots, and known constraints |

Create variants only when they express stable differences in priority, meaning, state, size requirement, or platform behavior. Do not use variants to encode arbitrary page styling.

## Iconography and visual symbols

Use one coherent icon family per interaction layer unless a documented reason requires otherwise. Maintain consistent stroke or fill logic, optical size, corner character, alignment, and bounding boxes.

For every new or selected icon:

1. Define the concept and context.
2. Check whether an existing icon already communicates it.
3. Prefer familiar symbols for common actions.
4. Pair unfamiliar, institutional, emergency, or high-consequence symbols with text.
5. Provide an accessible name when the icon carries meaning; hide purely decorative icons from assistive output.
6. Test at actual sizes and on all intended surfaces.
7. Avoid culturally ambiguous metaphors when a direct symbol or label is available.

Treat verification marks, trust indicators, ministry categories, organization types, emergencies, analytics, journeys, and statuses as semantic systems rather than a collection of decorative badges.

## Motion

Use motion to explain relationship, causality, state change, progress, spatial transition, or priority. Keep durations and easing consistent by semantic purpose. Allow interruption, avoid blocking core work, preserve input responsiveness, and respect reduced-motion preferences.

Do not animate merely to make the platform feel modern. Avoid motion that implies certainty, success, or progress unsupported by system state.

## Data visualization

Start with the decision or question, then choose the representation. Define metric meaning, unit, period, source, freshness, comparison basis, uncertainty, and action.

- Use tables when precise lookup and comparison dominate.
- Use bars for categorical comparison, lines for ordered trends, and maps only when location is analytically relevant.
- Use pie or donut charts only for simple part-to-whole relationships with few categories and clear labels.
- Avoid ornamental 3D effects, misleading axes, excessive color, and dashboard grids with equal visual weight for unequal decisions.
- Provide text alternatives, accessible summaries, and non-color differentiation where needed.
- Design loading, no-data, partial-data, stale-data, restricted-data, and error states.

## Content and trust language

Use plain, specific language. Name the actor, action, object, consequence, status, and next step. Distinguish recommendations, official requirements, public submissions, automated analysis, and verified records.

A badge must explain a real status. A trust indicator must have a verifiable basis. An urgency treatment must correspond to genuine consequence. Never use visual authority to overstate certainty or official endorsement.

## Evolve without fragmentation

Before accepting a new pattern, require:

1. A recurring user need.
2. Evidence that an existing pattern cannot satisfy it through composition or extension.
3. Semantic naming and token mapping.
4. Complete states, accessibility, responsiveness, and content rules.
5. Examples and tests.
6. A migration or adoption path.
7. Ownership and documentation.

Review the system periodically for duplicate variants, unused tokens, inconsistent semantics, undocumented patterns, and product-specific overrides. Consolidate carefully, preserving compatibility until consumers migrate.
