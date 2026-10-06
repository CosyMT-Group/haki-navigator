# HAKI — WHOLE-SYSTEM SCALABILITY & PERFORMANCE DIRECTIVE

**Status: FROZEN BASELINE — standing directive, confirmed correct 2026-10-04.**

This is the verbatim standing mission for making HAKI operate at massive public-internet scale. It is the sole focus of this track of work: **no product features or visual redesign unless the change is required for performance.** Any future session resuming this work should read this file first, then `HAKI_SCALE_ARCHITECTURE.md` (the living deliverable, created/updated during execution) for current progress.

Note: two other long-form directives (an "Emergencies" rebuild and an "Organizations ecosystem excellence" rebuild) were pasted earlier in this same session and explicitly retracted by the user ("pause wrong instruction" / "undo the freezing") before this one. Nothing was implemented for either — ignore them unless the user reintroduces them deliberately.

---

## YOUR ONE AND ONLY TASK

Take full ownership of making the **entire HAKI application capable of operating at massive public-internet scale**.

HAKI will eventually serve more than **10,000,000 users per day**, with millions of activities, searches, page views, organization lookups, service journeys, notifications and database operations.

This is not a request to optimise one page. This is a **whole-system scalability and performance mission**. Do not work on product features or visual redesign during this mission unless a change is required for performance.

## THE GOAL

HAKI must remain extremely fast, responsive under heavy load, database-efficient, resilient to traffic spikes, safe under concurrent writes, capable of handling millions of records and millions of daily operations, observable, horizontally scalable, and recoverable when dependencies fail.

Target: not "it works on my machine" but "the architecture can support HAKI becoming a national-scale and eventually global public platform."

## TAKE CONTROL OF THE ENTIRE STACK

Audit and improve, where justified: Browser → frontend bundle → rendering → React Query/data fetching → API/tRPC → Express/backend → caching → database connections → PostgreSQL → background jobs → external services → storage → notifications → search → analytics → observability.

Authority to redesign the mechanics where the current implementation cannot scale. Preserve correct product behaviour. Do not preserve inefficient architecture merely because it already exists.

## FIRST: BUILD A REAL CAPACITY MODEL

Do NOT use "10 million users/day" as a superficial number. Translate into engineering requirements. Model: DAU, peak concurrent users, requests/second, peak RPS, reads/sec, writes/sec, DB queries/sec, search queries/sec, notifications/sec, background jobs/sec, largest tables, expected annual record growth, traffic spikes, hot endpoints, hot DB rows, hot organizations/services/taxonomies.

Use explicit assumptions. Where production telemetry doesn't exist yet, clearly label assumptions. Do not invent benchmark results.

## SECOND: AUDIT THE WHOLE REPOSITORY

Find: slow queries, N+1 queries, repeated/duplicate queries, unnecessary joins, unbounded queries, SELECT *, missing/bad indexes, inefficient count queries, expensive recursive queries, inefficient taxonomy queries, offset pagination, oversized API responses, over-fetching, under-caching, unnecessary client refetching, excessive React renders, huge JS bundles, blocking requests, synchronous expensive operations, DB connection exhaustion risks, long transactions, lock contention, unbounded background work, memory leaks, realtime scaling risks, notification fan-out problems, expensive analytics calculated on every request.

Search the entire repository. Do not optimize based only on the home page.

## DATABASE SCALABILITY

Treat PostgreSQL as a core scalability engineering problem. Investigate: indexing strategy (composite, partial, covering where justified), query plans/EXPLAIN ANALYZE, recursive query performance, large-table scans, connection pooling, transaction duration, lock contention, vacuum/autovacuum health, statistics, partitioning candidates, archival strategy, read replicas, materialized views, precomputed aggregates, denormalized read models, database-level aggregation, write amplification.

For very large tables, determine whether partitioning is justified by actual access patterns and growth — not because it sounds scalable.

## DATA ACCESS ARCHITECTURE

The application must not repeatedly reconstruct expensive intelligence from millions of rows on every user request. Where appropriate: raw transactional data → aggregation/read model → fast API → cache → UI. Precompute expensive, repeatedly-requested analytics. Use real-time calculation only where freshness requires it. Never sacrifice correctness for speed.

## CACHING

Deliberate multi-level strategy: browser cache + CDN/edge cache + application cache + Redis/distributed cache + database. Cache-aside where appropriate, explicit TTLs, invalidation on writes where correctness requires it, protection against cache stampedes, request coalescing/single-flight for hot keys. Never cache personalized/private data incorrectly or serve stale data where business rules require strong freshness. Evaluate CDN/edge + stale-while-revalidate for high-volume public GET surfaces, and Redis/distributed cache for hot DB/API results — but prove the need before introducing new infrastructure.

## CONNECTIONS

Connection pooling, not per-request connections. Evaluate pool sizing, transaction pooling/session requirements, API concurrency, connection exhaustion, long-running requests, DB connection limits. Degrade gracefully rather than collapse under spikes.

## API SCALABILITY

Evaluate every major endpoint for latency, payload size, query count, DB cost, cacheability, concurrency, pagination, error behaviour. Eliminate N+1. Batch where appropriate. Selective fields over full records. Cursor/keyset pagination over deep OFFSET for large datasets. Never fetch millions of rows to display 20.

## SEARCH

Must stay fast as data grows from thousands to millions of records. Investigate whether Postgres search suffices per workload; evaluate dedicated search/indexing only where measured requirements justify it — not because it's fashionable.

## FRONTEND PERFORMANCE

Audit for huge initial bundles, unnecessary dependencies, unnecessary renders, giant component trees, excessive/duplicate API requests, blocking UI work, unoptimized assets, pages loading unneeded data. Introduce where appropriate: route-level code splitting, lazy loading, virtualized large lists, query caching, prefetching, progressive loading, skeletons, selective hydration/rendering, optimized assets. Users should see useful UI immediately.

## BACKGROUND PROCESSING

Never do expensive work synchronously in the request path when it can be async. Candidates: queues, workers, scheduled jobs, batch aggregation, indexing, notification fan-out, analytics computation, data imports, external sync. Jobs must be idempotent, retryable, observable, bounded, safe under duplication. Avoid one request spawning uncontrolled work.

## RATE LIMITING / BACKPRESSURE

Rate limiting, concurrency limits, queue limits, request timeouts, circuit breakers, retries with backoff, backpressure, graceful degradation. One expensive endpoint or abusive client must never exhaust the platform.

## ARCHITECTURE

Do NOT automatically reach for microservices. First determine whether the current architecture can scale horizontally as a well-structured modular system. Prefer the simplest architecture that meets the capacity target. Separate services only with a demonstrated reason (independent scaling, isolation, workload characteristics, reliability, async processing, operational necessity). Avoid distributed-system complexity without measurable benefit.

## REAL PERFORMANCE TARGETS

Measurable SLOs/SLIs for: initial page response, API latency, DB query latency, cached read latency, search latency, organization lookup, service lookup, common list endpoints, write operations, background job completion, error rate, availability. Use P50/P95/P99 — never averages alone.

## LOAD TESTING

Strategy covering: normal traffic, high traffic, sudden spike, DB-heavy workloads, search-heavy workloads, write-heavy workloads, hot organization/profile traffic, hot taxonomy traffic, notification bursts, simultaneous large numbers of users. Identify the first bottleneck. Then FIX → LOAD TEST → MEASURE → FIX AGAIN. No scalability claims without measurements. Where production traffic is unavailable, use controlled synthetic workloads clearly labeled as synthetic.

## OBSERVABILITY

Visibility for: request latency, error rate, DB latency, slow queries, cache hit/miss rate, queue depth, job failures, connection pool saturation, CPU, memory, storage, API throughput, search latency, external dependency latency. Tracing to follow REQUEST → API → SERVICE → DATABASE → EXTERNAL SERVICE.

## FAILURE DESIGN

For every critical dependency: "what happens when this becomes slow or unavailable?" Design timeouts, retries, fallbacks, circuit breakers, graceful degradation, stale cache where safe, async recovery, idempotency. Goal is resilience under failure, not merely speed.

## MILLIONS OF RECORDS

Assume individual tables may reach 10M, 100M+ records. Identify tables that become dangerous at scale. Evaluate indexes, partitions, archival, retention, data lifecycle, aggregation tables, denormalized read models, query patterns, FK indexing, uniqueness constraints, cleanup strategies. Do not wait until a table hits 100M rows to design for it.

## SECURITY AT SCALE

Performance work must not weaken security: authorization, tenant/user isolation, cache isolation, sensitive-data leakage, rate limiting, abuse protection, authenticated-vs-public caching, auditability. Never cache private data in a publicly shareable cache.

## WHAT YOU MAY CHANGE

Backend, database, indexes, query architecture, APIs, caching, background workers, frontend fetching, build configuration, infrastructure configuration, observability, supporting services — when required by the scalability mission. Do not redesign product functionality or change user-facing behaviour except where necessary for performance/resilience.

## ABSOLUTE RULES

NO fake benchmarks. NO invented capacity claims. NO "it should scale" without measurements/engineering evidence. NO premature microservices. NO unnecessary technology additions. NO SELECT * on large production paths. NO unbounded list queries. NO N+1. NO expensive computation on every request when precomputable. NO DB queries merely because the UI re-rendered. NO uncontrolled background jobs. NO unbounded pagination. NO hardcoded performance assumptions.

## FINAL DELIVERABLE — `HAKI_SCALE_ARCHITECTURE.md`

1. **HAKI SCALE ARCHITECTURE** — current architecture → bottlenecks → target architecture → proposed changes
2. **CAPACITY MODEL** — traffic assumptions → estimated load → required capacity → bottlenecks
3. **DATABASE SCALE PLAN** — tables → indexes → partitioning → replicas → aggregates → retention
4. **CACHE PLAN** — what's cached → where → TTL → invalidation → freshness guarantees
5. **API SCALE PLAN** — endpoints → latency → query cost → caching → pagination → batching
6. **FRONTEND SCALE PLAN** — bundles → fetching → rendering → caching → progressive loading
7. **BACKGROUND WORK PLAN** — queues → workers → jobs → retries → idempotency
8. **OBSERVABILITY PLAN** — metrics → logs → traces → alerts
9. **LOAD TEST RESULTS** — actual measurements
10. **REMAINING BOTTLENECKS** — anything still preventing target capacity

## MOST IMPORTANT INSTRUCTION

Do not optimize HAKI for today's traffic. Engineer it for the HAKI we intend to become. But do not blindly over-engineer — every major infrastructure change must answer: **what measured or demonstrable scaling problem does this solve?**

**MAKE HAKI FAST, SCALABLE, RESILIENT AND OPERABLE AT 10M USERS/DAY AND MILLIONS OF ACTIVITIES.**

Take the lead. Inspect the entire application. Measure first. Redesign the underlying mechanics where necessary. Implement the highest-value improvements. Load-test them. Then report exactly what changed and what capacity has actually been demonstrated.
