# Human Journey Blueprint

Use this structure for every HAKI journey. Keep service-specific values in CKM, UDRE, verified organization records, and official source references.

| Layer | Required design question | Minimum output |
|---|---|---|
| Intent | What is the person trying to achieve? | Canonical intent, plain-language goal, alternative intents |
| Archetype | What capability or context affects guidance? | Optional accessibility, age, literacy, device, location, or representative context; never an eligibility gate |
| Eligibility | Can the person proceed? | Source-backed rule, decision rationale, honest uncertainty |
| Prerequisites | What must happen first? | Linked prerequisite journeys and dependencies |
| Requirements | What must the person prepare? | Document checklist, templates, validity warnings, missing-document paths |
| Process | What happens in order? | Numbered steps, action type, institution, channel, estimated planning time |
| Location | Where can the action happen? | Office, county, address, hours, phone, digital channel, location confidence |
| Cost | What will it cost? | Official fee or `KSh — to verify`, payment channel, hidden-cost warning |
| Risk | What commonly goes wrong? | Failure modes, prevention, recovery, escalation |
| State | How does the person resume? | Save, resume code, anonymous state rules, progress and completion status |
| Trust | Why should the person rely on this? | Source, verification tier, last verified date, freshness caveat |
| Alternatives | Is there another route? | Digital, in-person, assisted, emergency, appeal, and substitute paths |
| Completion | How do they know it is done? | Completion criteria, proof/receipt, status tracking, next action |

## Guidance levels

Quick Guide should show only the goal, first action, essential documents, immediate warning, and help route. Standard Guide should show the normal flow. Detailed Guide should expose offices, channels, costs, risks, alternatives, and completion evidence. Professional Guide should expose legal references, source details, institutional responsibilities, version dates, and unresolved gaps.

## Journey state model

Use the existing HAKI states where possible: entry, intake, disambiguation, journey presented, decision point, action in progress, blocked, action complete, journey complete, emergency, human handoff, and feedback. Do not create a second state machine in the UI.

## Completion contract

A journey is not complete when the final instruction is displayed. It is complete when the person has a clear completion criterion, knows what evidence to retain, can track or follow up, sees related next actions, and can report a problem or correction.
