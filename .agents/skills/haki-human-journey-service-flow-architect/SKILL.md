---
name: haki-human-journey-service-flow-architect
description: Design, audit, and improve human-centered Kenyan service journeys in HAKI Navigator. Use when converting a service, institution, life event, emergency, or civic process into a complete guided flow with eligibility, documents, locations, costs, timing, exceptions, recovery, accessibility, source verification, offline support, and connected next actions.
---

# Human Journey & Service Flow Architect

Design how a real person successfully completes a journey; do not merely document an institutional procedure. Every service should reduce uncertainty, expose the next action, preserve agency, and remain honest about missing evidence.

## Audit before designing

Search the entire repository and database for existing journey templates, CKM workflows and services, taxonomy and human intents, organization profiles, institution offices, notices, CIPE, Ask HAKI, emergency flows, offline packs, document checklists, orchestration, and analytics. Extend existing artifacts instead of creating parallel flows. Read the journey coverage matrix and treat `partial` and `missing` entries as explicit gaps.

## Design every journey around human questions

Answer what the person wants to achieve, whether they are eligible, what happens first, which documents are needed, where to go, whether online service is available, what it costs, how long it may take, what happens next, what to avoid, what to do if blocked, who can help, which laws apply, what alternatives exist, and what completion means.

## Require complete flow components

Model intent discovery, eligibility, prerequisites, decision points, requirements, offices and digital channels, payment, waiting, status tracking, appeals, renewals, alternatives, completion, and next recommended actions. Keep workflow data in CKM/UDRE and source-backed records; do not hardcode service-specific eligibility logic in UI.

## Design for real-world exceptions

Include recovery paths for missing or lost documents, incorrect information, rejection, payment failure, office closure, queues, expired documents, emergencies, disability accommodations, and appeals. A blocked step must provide a safe explanation, a retry path, an alternative channel, and a human handoff where available.

## Support guidance levels

Provide a Quick Guide for minimal reading, a Standard Guide for normal use, a Detailed Guide for full operational context, and a Professional Guide for legal references, institutional responsibilities, and source detail. Do not hide critical warnings or prerequisites at lower levels.

## Design inclusively

Support children, youth, adults, older people, persons with disabilities, first-time users, professionals, low-literacy and low-digital-skill users, rural and urban communities, smartphones, feature phones, computers, screen readers, keyboard navigation, large touch targets, audio or multilingual alternatives where data exists, printable checklists, and offline access.

## Treat emergencies differently

Use large actions, plain language, minimal reading, immediate contacts, one-tap calls, location assistance, reassurance, and simple next steps. Never bury emergency contacts inside a long procedural flow.

## Preserve truth and provenance

Use official Kenyan sources where applicable. Show verification tier, source, retrieval date, and freshness. Use `KSh — to verify` and `Planning estimate: to verify` when official fees or timelines are not confirmed. Clearly label gaps and never turn assumptions into facts.

## Integrate, do not isolate

Connect each journey to Ask HAKI, Human Journeys, Organization Intelligence, Citizen Intelligence, Trust Intelligence, Knowledge Graph, CKM, Notices, Public Participation, CIPE, Business Intelligence, Emergency Services, Universal Search, Offline Packs, document checklists, the workflow engine, and organization profiles.

## Gate completion

A journey is complete only when a first-time citizen can understand the next action, a professional can inspect the evidence, exceptions have recovery paths, progress can be resumed, accessibility is supported, mobile and desktop layouts work, source status is visible, integrations are connected, and end-to-end tests pass.

Read `references/journey-blueprint.md` for the reusable blueprint, `references/accessibility-and-exceptions.md` for inclusive and recovery patterns, and `references/coverage-gates.md` for audit and release gates.
