# Frozen Database-First Coding Rule

**Status:** Frozen architectural rule.  
**Applies to:** Every future HAKI Navigator feature, route, component, page, dashboard, directory, search experience, AI feature, and navigation flow.

## Governing principle

> **Hardcode behavior. Fetch information.**

When information exists in, belongs in, or is intended to be managed by the HAKI architecture, the application must obtain it through the canonical PostgreSQL/Supabase data layer, approved backend procedure, and typed frontend query. The frontend must not become a second source of real-world HAKI information.

## Required development sequence

Before implementation, identify the displayed information, distinguish static UI from dynamic data, locate the canonical table and existing procedure, reuse existing contracts, and reject duplicate sources of truth. If a source is unknown or unavailable, present a loading, empty, unavailable, or error state rather than manufacturing content.

The required runtime flow is:

`PostgreSQL/Supabase → backend/data-access layer → API/tRPC → React query layer → UI`

## Prohibited production patterns

The application must not hardcode or silently substitute database-managed organizations, products, services, locations, contacts, requirements, announcements, events, metrics, counts, badges, verification status, reviews, rankings, or real-world knowledge. Mock records are limited to isolated tests or explicitly marked prototypes.

## Completion gate

Every data-backed feature must document its canonical source, remove contradictory hardcodes, verify loading/empty/error states, and pass the database-first change test: create, update, and remove a record in the database; reload the application; and confirm that the UI reflects the resulting state.

## Authority

This project-local rule preserves the user-provided **HAKI Navigator — Frozen Database-First Coding Rule** and remains effective unless explicitly superseded by a documented architectural decision.
