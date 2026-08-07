# Human Journey Coverage and Release Gates

## Audit gate

Confirm repository, schema, CKM, taxonomy, seeds, routes, and existing journeys were searched. Record reused artifacts, enhanced artifacts, new artifacts, archived artifacts, and remaining gaps. Do not begin implementation if a duplicate route or state machine is being created.

## Data gate

Confirm every service-specific value is sourced from CKM/UDRE or a documented official source. Use honest unavailable states for missing fees, timing, locations, and legal evidence. Do not fabricate metrics, offices, outcomes, or eligibility decisions.

## Human gate

Check that a first-time user can identify the goal, first action, required documents, responsible organization, channel, likely waiting, failure recovery, help path, and completion criterion. Test Quick, Standard, Detailed, and Professional guidance levels.

## Accessibility gate

Test keyboard navigation, screen-reader names, focus visibility, reduced motion, contrast, touch target size, small text, mobile layout, long labels, and error/empty/offline states. Ensure status is not communicated by color alone.

## Integration gate

Confirm links and data paths to Ask HAKI, Human Journeys, CKM, organization intelligence, notices, CIPE, emergency, search, offline, source disclosure, and feedback. Prefer existing routers and components.

## Release gate

Run TypeScript, unit/integration tests, production build, route smoke tests, screenshot checks at 390×844 and 1440×900, and `git diff --check`. Record known environment caveats. Commit only after all critical gates pass.
