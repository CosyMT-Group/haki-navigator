# Road accident vertical-slice acceptance criteria

These are release tests, not claims that the features already exist.

## A. Call-first behaviour
- Emergency screen loads without authentication.
- A visible call action can invoke the device dialler for the configured emergency number without requiring GPS permission, incident form completion or sign-in.
- If the device cannot open a telephone link, the UI displays the number and a clear manual calling instruction.
- The UI never says HAKI has dispatched an ambulance merely because the dialler opened.

## B. Location
- GPS capture records latitude, longitude, horizontal accuracy, device fix timestamp, capture timestamp, source, permission state and confidence.
- Stale or low-accuracy fixes are visibly labelled.
- If GPS is denied, unavailable or offline, user can describe road, landmark, direction, county and nearby junction.
- Cached location is labelled as last-known, with original timestamp and accuracy; never represented as current.
- A location is not transmitted to 922 unless a real authorised integration has returned a submission receipt.

## C. Witness and casualty reporting
- A witness can report for another person without claiming to be the casualty.
- Reporter relationship and safe callback method are recorded.
- One master incident supports multiple casualty subjects.
- Unknown/unconscious casualties can be recorded without identity.
- Casualty-specific details are access-controlled and minimised.
- Idempotent retry does not create duplicate incidents or duplicate subjects.

## D. First aid
- Each instruction is linked to an approved protocol, source, version, reviewer, approval date and review/expiry date.
- Instructions are scenario-specific and avoid dangerous movement or unqualified diagnosis.
- Images and video have captions/transcripts, accessible controls and low-bandwidth variants.
- Offline availability is explicit; unavailable media does not block calling or reporting.

## E. Facility matching
- A maternity-only capability claim cannot satisfy road-trauma requirements.
- Unverified, expired or inactive capability claims are excluded from recommendations.
- Missing coordinates, stale operational status or missing contact produce an ineligible/unknown state, not a fabricated match.
- Results distinguish clinically eligible, nearest, open, available and accepting.
- Specialist escalation includes a reason and evidence for the selected facility.
- No facility is described as having accepted a patient without a recorded acknowledgement.

## F. 922, hospital and police channels
- Phone-call initiation is logged as a user-device action, not a dispatch acknowledgement.
- External adapter responses are idempotent and stored with provider, timestamp, reference and status.
- Failed/unsupported integration is clearly labelled and never simulated as success.
- Hospital phone number is displayed only if source and verification are current.
- Hospital pre-alert is labelled sent only after external submission receipt; accepted only after acknowledgement.
- HAKI police statement reference is separate from official OB number.
- Official OB number is shown only after verified NPS acknowledgement.

## G. Offline and recovery
- Local persistence failure is surfaced; no false "saved" confirmation.
- Sensitive payload is minimised and protected at rest.
- Retry uses stable idempotency key and bounded backoff with recoverable pending state.
- Duplicate sync, multiple tabs and intermittent connectivity do not duplicate records.
- Device loss/shared-device exposure is considered in retention and deletion design.

## H. Timeline and institutional intelligence
- Every state change records actor, source, event time, received time and evidence reference.
- Client timestamps are not treated as authoritative server timestamps.
- Unknown/missing external events remain unknown; they are not scored as institutional failure.
- Public performance bands require validated definitions, comparable denominators, sample thresholds, confidence and an appeal/correction process.
- Internal quality dashboards distinguish service time, data completeness, integration coverage and evidence confidence.

## I. Database and deployed application
- Staging server connects to Supabase project ref `lgrcqxsclmxgytifyrew`.
- A database-backed tRPC read succeeds through the actual staging origin.
- Wrong/missing canonical URL fails readiness and never falls back to another database.
- No privileged database secret appears in browser assets, API responses or logs.
- Migrations are tested against a restored copy before staging application.
- RLS and role tests prove least-privilege access for every actor.
