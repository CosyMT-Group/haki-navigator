# HAKI SCALE ARCHITECTURE

Living deliverable for `HAKI_SCALE_DIRECTIVE.md`. Updated as the audit/implementation/load-test cycle proceeds. Sections below map to the directive's required deliverable structure.

**Last updated:** 2026-10-04 (recon phase, in progress)

---

## 0a. ⚠️ DOMINANT FINDING: network round-trip latency, not query cost

**Measured against the real production database, 2026-10-05.** This finding reframes the entire scale picture and should be read before any other section.

| Measurement | Result |
|---|---|
| `SELECT 1` (pure network RTT baseline) | **~180 ms** median, 5 runs |
| `SELECT count(*) FROM organizations` (3,501 rows) | **~179 ms** median — *identical to baseline* |
| Same count, server-side execution only (`EXPLAIN ANALYZE`) | **0.69 ms** |

The app is geographically distant from its database (Supabase `eu-central-1`). **Server-side query execution is ~0.7 ms while the round-trip costs ~180 ms — roughly 260× the actual query cost.** Postgres is not the bottleneck; the network between app and Postgres is.

Consequences, which redirect several of this mission's priorities:

1. **Round-trip *count* dominates everything.** Optimizing a query from 5 ms to 0.5 ms is worthless here; eliminating one round-trip saves ~180 ms. Every N+1 is catastrophic rather than merely wasteful (quantified in §10).
2. **The capacity model's "3–5 queries per request" assumption (§1) now has a hard latency meaning:** 3–5 × 180 ms = **540–900 ms of pure network latency per request**, before any application work. That alone makes the 10 M-DAU latency target unreachable in the current topology.
3. **Highest-leverage remaining change is infrastructure, not code: co-locate the app server with the database region.** This would cut ~180 ms from *every* round-trip platform-wide — almost certainly a larger win than all remaining code optimizations combined. Flagged for a deployment decision; not something to change unilaterally.
4. **It strengthens the case for caching** (§5) far beyond the original reasoning: a cache hit avoids a ~180 ms round-trip, not a ~1 ms query.
5. **It retroactively re-scores an already-shipped fix.** The `lastSignedIn` write (§2.1) was a sequential `await` on every authenticated request — i.e. it was costing a full ~180 ms round-trip on nearly every authenticated request, not merely adding database write load. Throttling it removes that round-trip from ~99 % of requests.

Methodology caveat, stated plainly: earlier readings in the same session showed this count query at 1062–1188 ms. Those were **cold-connection artifacts** (TLS handshake + pooler setup) and transient network jitter, not query cost — which is exactly why the figures above are medians of 5 runs on a warmed connection, cross-checked against server-side `EXPLAIN ANALYZE`. The initial high readings were my own misreading, corrected by measurement rather than left in the record as a finding.

---

## 0. Baseline facts (verified directly, not assumptions)

- Backend: Express + tRPC (`@trpc/server`), Drizzle ORM + `pg` against PostgreSQL/Supabase. 55 router files under `server/routers/`.
- Schema: `drizzle/schema.ts`, 5009 lines.
- Frontend: React 19, wouter, React Query 5, Vite 7.
- `express-rate-limit` is a dependency (present, extent of actual use TBD by audit).
- No Redis, no queue/worker library (no BullMQ/Bee-Queue/etc.), no CDN/edge-cache config found at kickoff — to be confirmed/refuted by the infra audit fork.
- Unrelated uncommitted WIP exists in git status (OIC panels, AccountIdentityMenu, AppLayout, etc.) — not touched by this mission.

---

## 1. CAPACITY MODEL

**All numbers below are explicit, labeled assumptions** — HAKI has no production telemetry yet (pre-scale, likely low real DAU today per prior sessions' notes on thin data). These are engineering planning targets derived from the 10M DAU goal, not measurements. They will be revised once the load-testing phase produces real numbers against this architecture.

### Traffic assumptions

| Assumption | Value | Basis |
|---|---|---|
| Target DAU | 10,000,000 | Directive's stated target |
| Actions (page views + API calls) per user per day | 15 | HAKI is a browse/search/discovery app (organizations, services, emergencies, notices) — assumed similar to a civic-directory/local-search product, not a high-engagement social app |
| Total daily requests | 150,000,000 | DAU × actions/day |
| Peak-hour share of daily traffic | 20% | Standard consumer-app daytime peak concentration assumption (no HAKI-specific diurnal data exists yet) |
| Peak-hour requests | 30,000,000 | 20% of daily |
| **Average peak RPS** | **~8,300 req/s** | Peak-hour requests ÷ 3600s |
| Burst multiplier over average peak (viral event, breaking news, emergency surge) | 3–4× | Conservative planning multiplier for spiky civic/emergency traffic |
| **Design burst target (edge/cache layer)** | **~25,000–35,000 req/s** | Average peak × burst multiplier |
| Read : write ratio | 95 : 5 | Directory/discovery product is read-dominated; writes are profile edits, case creation, service requests, notifications-triggering actions |
| **Reads/sec at average peak** | **~7,900** | |
| **Writes/sec at average peak** | **~420** | |
| DB queries issued per API request (pre-optimization) | 3–5 | Placeholder pending the database-audit fork's actual N+1 findings; will replace with a measured figure |
| **Raw DB QPS at peak if every request hits Postgres directly** | **~25,000–40,000 queries/sec** | This is the number that makes a cache layer non-optional, not optional-if-convenient — a single Postgres primary realistically sustains a small fraction of this for anything beyond trivial indexed point-lookups |
| Search share of actions | ~10% | |
| **Search QPS at peak** | **~800** | |

### Growth / largest-table candidates (to be confirmed against real schema by the DB audit fork)

- **Notifications** — one row per user per triggering event; at 10M DAU this is the single fastest-growing table (candidate for 100M+ rows within 1–2 years) and the strongest partitioning/retention candidate.
- **Organizations / services / taxonomy join tables** — large but slower-growing (supply-side data, not per-user).
- **Audit/activity logs** (if present) — append-only, high write volume, strong partitioning/archival candidate.
- **Emergency/case tables** — lower volume than notifications but latency-critical (see `[[project_emergency_redesign]]`-era work) — correctness and write-safety matter more than raw throughput here.

### Hot paths (to be confirmed/refined by audit)

- Organization/service search and listing endpoints (highest read volume by definition of the product).
- Organization profile fetch (likely fans out to services/locations/facilities/intelligence sub-queries — N+1 risk).
- Notification delivery/fan-out on broadcast-style events (one write event → many recipient rows).
- Any "intelligence"/analytics computation re-run per request rather than precomputed (flagged in prior project memory re: OIC panels — needs confirmation this request cycle).

---

## 2. BOTTLENECKS FOUND (audit — in progress)

Four parallel read-only audit passes are running: **database/schema**, **API/backend**, **frontend**, **infra/caching/observability**. Findings will be appended here, most severe first, as each completes.

### Frontend audit — COMPLETE

1. **MODERATE — "Load more" pagination re-fetches from scratch each click.** `client/src/pages/BusinessDirectorySearch.tsx:162,196,206,223`: `resultLimit` starts at 50 and grows (`setResultLimit`), re-querying `limit: resultLimit` from the top every time rather than fetching only the increment. At 10M-user scale, deep paging by power users multiplies DB scan + network cost per click instead of being O(page size). PROPOSAL: cursor/keyset pagination (fetch next page only, append client-side) backed by an index on the sort column; check the same pattern in `BusinessDirectoryExplore.tsx` and `InstitutionDirectory.tsx`.
2. **MODERATE — No list virtualization anywhere.** No `react-window`/`react-virtual` found in `client/src` (verified via grep). `BusinessDirectory.tsx`, `BusinessDirectoryExplore.tsx`, `BusinessDirectorySearch.tsx`, `InstitutionDirectory.tsx`, `PartnerDirectory.tsx`, `UserArchetypeDirectory.tsx` all render results via plain `.map()`. Bounded today by server `limit` (default 50), but repeated "load more" clicks grow the DOM linearly with no windowing. PROPOSAL: virtualize once lists regularly exceed ~150-200 rendered rows.
3. **LOW — Suspense fallback is a bare spinner, not a skeleton.** `client/src/App.tsx:354-360` (`RouteLoadingFallback`). Perceived-performance nit, not a scale blocker.

**Already solid, confirmed no action needed:** route-level code splitting is already thorough (`App.tsx:1-122`, every route except Home/NotFound is `React.lazy`, explicitly to keep recharts/xlsx ~2MB out of the initial bundle); `main.tsx:11-24` QueryClient defaults are already scale-aware (`refetchOnWindowFocus: false`, bounded retry, rate-limit short-circuit, `httpBatchLink` batching tRPC calls); per-query `staleTime` deliberately tuned (1-5 min) across most sampled pages; org logos already use `loading="lazy"` (`BusinessCard.tsx:48,169`).

**Not fully checked (time budget):** exhaustive sibling-component duplicate-query hunting across every page; hover/link prefetching — not confirmed as a problem, flagged for a deeper pass if wanted.

### API/backend audit — COMPLETE

Scope: `server/_core/*`, `server/routers/*.ts` (55 routers).

1. **CRITICAL — every authenticated request writes to the DB.** `server/_core/context.ts:17` → `sdk.authenticateRequest` (`server/_core/sdk.ts:290-317`) runs on every tRPC HTTP request, and for any resolved logged-in user unconditionally does `await db.upsertUser({ openId, lastSignedIn })` — an UPDATE on every request, not just login. tRPC batches multiple procedure calls per HTTP request, but each distinct HTTP request re-triggers this. At 10M-users/day scale this is unbounded write amplification on `users` (lock contention + WAL volume) for a field that doesn't need second-level freshness. PROPOSAL: only update `lastSignedIn` if stale by >5-15 min (check against the already-fetched row), or move to an async/fire-and-forget write.
2. **HIGH — no caching of user/session lookups.** Same path does a DB read (`db.getUserByOpenId`) on every request too — no in-memory/short-TTL cache keyed by session token or openId. Combined with #1: every request costs ≥1 DB read + 1 DB write before business logic runs. PROPOSAL: short-TTL in-process LRU cache for verified-session → user; revisit distributed cache only if multi-instance consistency becomes a measured problem.
3. **HIGH — N+1 in `getTaxonomyChildrenWithCounts`.** `server/routers/organizations.ts:257-286`: fetches children (1 query), then `Promise.all(children.map(...))` issues one recursive-CTE count query *per child*. Hot path for every taxonomy-browse expand, uncached. PROPOSAL: single query joining children against a recursive CTE computing all descendant sets at once (`GROUP BY`), or precompute/cache per-node descendant-inclusive counts (only change when org classifications change).
4. **HIGH — no server-side caching anywhere for read-heavy, rarely-changing data.** Confirmed via grep: no actual cache layer in `server/` (the word "cache" only appears in unrelated comments/tests). `getTaxonomyTree`, `countBySector`, `getCounties`, `getInstitutionTypes`, `getGovernmentLevels` (`organizations.ts`) run a fresh DB query (several with recursive CTEs/correlated subqueries) on every call despite backing data that changes rarely. PROPOSAL: cache-aside with short TTL (minutes) for these specific endpoints once traffic justifies it — in-process cache first; Redis only if horizontal scaling makes per-instance misses a demonstrated problem.
5. **MEDIUM — legacy `search` procedure uses leading-wildcard `ILIKE '%term%'`.** `organizations.ts:33-89` (`businessProfiles`/`ckmOrganisations`/`institutions` name search) can't use a standard B-tree index unless backed by trigram (`pg_trgm`) — flagged for DB-audit fork to confirm index presence. The newer `searchOrganizations` (lines 181-247) already does this correctly (trigram `similarity()`, `tsvector`/`ts_rank`, prefix match) — old `search` proc looks superseded but still live; worth confirming callers and retiring it rather than maintaining two search paths.
6. **MEDIUM — no background/async job infrastructure at all.** No queue/worker library in repo (no bull/bullmq/node-cron). Only two `setInterval` uses, both SSE heartbeats (`realtimeFeed.ts:100`, `realtimeNotifications.ts:111`) — not job scheduling. Not an active bug today (no heavy sync per-request work found), but a real gap the moment notification fan-out/analytics/data-sync features are added — design before needed, not after a regression.
7. **LOW — rate limiting is global-per-IP only, uniform across all `/api/trpc` traffic.** `server/_core/index.ts:81-88`: `generalApiRateLimiter` (600 req/15min/IP) in front of every tRPC call; auth endpoints correctly get a tighter separate limiter (10/15min) accounting for tRPC batching. IP-based limiting at scale will false-positive behind carrier-grade NAT (common in Kenya). No change needed until measured; flag as future per-session/per-user limiting candidate.
8. **Already correct, no action needed:** `.limit()` pagination already present in 39/55 router files (437 occurrences); tRPC context/middleware is minimal/cheap; payment webhooks correctly registered before `express.json()` for raw-body signature verification; `express.json({ limit: "50mb" })` is intentional for uploads.

(External-dependency timeout/retry/circuit-breaker resilience is the infra audit fork's scope, not duplicated here.)

### Infra/caching/observability audit — COMPLETE

1. **CRITICAL — DB write on every single authenticated request.** Independently confirms API-audit finding §2.1 — same `sdk.ts:290-317` unconditional `upsertUser({ lastSignedIn })` on every request. Two independent audits flagging this as the top finding.
2. **CRITICAL — Realtime SSE pub/sub is in-process memory only; breaks under horizontal scaling.** `server/_core/realtimeFeed.ts:9,25,32` and `server/_core/realtimeNotifications.ts`: both use a local `Map<channel, Set<listener>>` registry (the file's own comment admits this). A publish on instance A never reaches a listener connected on instance B — silently breaks realtime notifications/feed for a large share of users the moment the app runs behind a load balancer with >1 instance. This is a **hard single-instance ceiling** — HAKI cannot horizontally scale the API tier today without silently breaking realtime features. PROPOSAL: back with Postgres LISTEN/NOTIFY (no new infra needed) or Redis pub/sub if Redis gets added elsewhere for other reasons.
3. **HIGH — org/business/institution/notices/polls/situation/ckm/engagementIndex/institutions search is unanchored `ILIKE` with zero supporting index anywhere.** Confirmed zero `tsvector`/`pg_trgm`/GIN definitions in `drizzle/schema.ts`. Becomes a full sequential scan per search keystroke as tables grow. PROPOSAL: `pg_trgm` + GIN trigram indexes on searched name columns, or full-text search (`tsvector`+GIN) where word-relevance matters more than substring match. (Cross-check against API audit's note that the newer `searchOrganizations` proc already does this correctly for one table — this finding is about the *other* unmigrated search call sites.)
4. **MEDIUM — no caching layer anywhere, confirmed.** No redis/ioredis/node-cache in package.json; no `Cache-Control` on any API response except SSE (`no-store`) and `storageProxy.ts:113`. PROPOSAL (ordering matters): let DB/API audits identify specific high-traffic cacheable public/non-personalized endpoints first → add targeted HTTP/CDN `Cache-Control` there (zero new infra) → reach for Redis only for a demonstrated case HTTP caching can't cover.
5. **MEDIUM — no structured logging/metrics/tracing.** No winston/pino/sentry/datadog/opentelemetry; error handling is bare `console.error`/`console.warn`. Without this, the directive's own P50/P95/P99 observability and load-testing requirements are currently impossible to fulfill in production — **nothing can be measured yet.** This should land early/alongside other fixes since every other optimization needs to be measured to be validated.
6. **LOW-MEDIUM — no background job/queue infrastructure, confirmed independently.** Scheduled work appears to run via externally-triggered "cron" callbacks hitting normal API routes (`CRON_OPEN_ID_PREFIX`/`isCron` in sdk.ts), not an in-process scheduler — so no obvious "runs N× across N instances" risk from that specific mechanism today.
7. **Inconclusive, handed to API audit:** external service resilience (timeout/retry/fallback) for `server/payments/mpesa.ts`, `server/_core/map.ts`, and 16 files total using axios/fetch/Stripe — not traced exhaustively by this fork.
8. **Not a problem:** JWT-based auth verification itself (jose/HS256) scales fine with no DB hit for the token check — the DB cost is specifically the post-verification lookup+write in #1.

### Database/schema audit — COMPLETE

**Correction to the infra audit's finding #3 above:** "zero tsvector/pg_trgm/GIN anywhere" is only true of `drizzle/schema.ts`'s Drizzle `.index()` calls — Drizzle has zero index-definition calls in the whole 5009-line file; **all indexing is actually done via raw-SQL migrations**, invisible to a schema.ts-only read. The real Postgres database already has: GIN trigram indexes on `business_profiles.{name,tradingName,description,category,industry,subcategory}` and `organizations.canonical_name` (migration `0058`, with an EXPLAIN-verified comment confirming Bitmap Index Scan); a generated `tsvector` + GIN index on `organization_names` backing the current `searchOrganizations` proc (migration `0072`); and 51 FK-column indexes added via a `databaseIntegrity.test.ts`-driven sweep (migration `0084`). **This is a maturity signal — prior sessions already did real, evidenced index work; don't re-propose adding trigram indexes to `business_profiles`/`organizations`, they exist.**

Real gaps found:
1. **MEDIUM — `ckm_organisations.name` and `institutions.name` have no trigram/GIN index**, unlike `business_profiles.name`. The legacy `search` proc (flagged by the API audit) runs unanchored `ILIKE` against all three, but only one is index-backed. PROPOSAL: `CREATE INDEX idx_ckm_organisations_name_trgm ON ckm_organisations USING gin (name gin_trgm_ops);` + equivalent for `institutions.name` — small, additive, low-risk migration, same pattern as migration 0058.
2. **LOW-MEDIUM — no materialized views/precomputed aggregates anywhere** (confirmed zero `MATERIALIZED VIEW` in any migration). Consistent with the taxonomy-counts N+1 (API audit #3) being computed live. PROPOSAL: once that N+1 is collapsed into one query, evaluate whether to materialize/cache it entirely given taxonomy classification changes rarely.
3. **LOW — widespread `.offset()` pagination**, all bounded by `.limit()` (not unbounded), across `businesses.ts`, `businessEvents.ts`, `ckm.ts` (7 sites), `governance.ts` (6), `notices.ts`, `opportunity.ts`, `ops.ts` (3), `udre.ts` (2). Same class of issue as the frontend directory "load more" pattern. PROPOSAL: not urgent at current volumes; migrate highest-traffic ones (`ckm.ts`, `notices.ts`) to keyset/cursor pagination once deep pagination is actually exercised at scale.
4. **INFORMATIONAL — connection pool is explicitly configured, not defaulted.** `server/db.ts:80-86`: `new Pool({ connectionTimeoutMillis: 10000, idleTimeoutMillis: 30000, max: 10, ssl })`, with a documented prior-incident fix (too-tight 3s timeout caused spurious disconnects against the remote Supabase pooler) and a 3-attempt retry loop. `max: 10` is conservative/reasonable today; will need to scale up (or lean on Supabase's own pgbouncer transaction pooling) as concurrent volume grows — a capacity-model-driven tuning parameter, not a bug.
5. **Not yet investigated:** `notifications` table's index coverage specifically — the capacity model (§1) predicts this is the fastest-growing table, but no migration gave it bespoke indexing/partitioning attention. Needs its own pass before it gets large.

---

## 3. TARGET ARCHITECTURE / PROPOSED CHANGES

All four audit passes (database, API/backend, frontend, infra/observability) are complete. Two findings were independently confirmed by separate audits (strong signal), and one audit finding (infra's "zero search indexes") was corrected by the deeper DB audit — the system is more mature on search/indexing than it first appeared, less mature on caching/observability/horizontal-scaling readiness.

**Prioritized punch list, awaiting user go-ahead before any implementation:**

| # | Finding | Severity | Risk to fix | Blocks horizontal scaling? |
|---|---|---|---|---|
| 1 | Unconditional `lastSignedIn` DB write on every request (`sdk.ts:290-317`) | CRITICAL | Low — isolated code change | No, but pure waste at 10M DAU |
| 2 | Realtime SSE pub/sub is in-process memory only (`realtimeFeed.ts`, `realtimeNotifications.ts`) | CRITICAL | Medium — needs Postgres LISTEN/NOTIFY or Redis pub/sub | **Yes — hard ceiling today** |
| 3 | No server-side caching anywhere (session lookups, taxonomy tree, counties, institution types) | HIGH | Low (in-process) / Medium (if Redis) | Partially |
| 4 | N+1 in `getTaxonomyChildrenWithCounts` | HIGH | Low — query rewrite | No |
| 5 | No structured logging/metrics/tracing | HIGH (enables everything else) | Medium — new dependency/tooling decision | No, but blocks validating all other fixes |
| 6 | `ckm_organisations`/`institutions` name search unindexed | MEDIUM | Low — additive migration | No |
| 7 | Legacy `search` proc superseded by `searchOrganizations` but still live | MEDIUM | Low — confirm callers, retire | No |
| 8 | Frontend "load more" re-fetch + no virtualization | MEDIUM | Low | No |
| 9 | No background job/queue infra | MEDIUM (latent) | N/A — design concern, nothing to fix yet | No |
| 10 | IP-only rate limiting | LOW | N/A — no change until measured | No |
| 11 | `.offset()` pagination at DB layer | LOW | Low, but widespread | No |

Items 1, 4, 6, 7, 8 are small, isolated, low-risk code/migration changes — good candidates to implement first. Item 2 is the one genuine architectural blocker for horizontal scaling and needs a design decision (Postgres LISTEN/NOTIFY vs. Redis pub/sub). Item 5 needs a tooling decision (self-hosted vs. hosted APM) before implementation since it's a new dependency. Item 3's in-process portion is low-risk; a Redis addition is explicitly gated by the directive's "prove the need first" rule and isn't justified by anything found yet.

---

## 4. DATABASE SCALE PLAN

DB audit complete — see §2. Starting point is better than assumed: trigram/full-text search indexing and FK-index hygiene already received real, evidenced attention in prior sessions (migrations 0058, 0072, 0084). Remaining work:
- ✅ Trigram indexes on `ckm_organisations.name` and `institutions.name` — migration `0096`, applied to production.
- ✅ `platform_notifications` indexing — migration `0097`, applied to production. It had **no index beyond its primary key**; see §10 for the measured result. Partitioning deferred as premature at current size, with the trigger condition recorded in §11.
- Collapse the taxonomy-counts N+1 into one query; evaluate materializing it.
- Defer offset→cursor pagination migration for `ckm.ts`/`notices.ts` until traffic data justifies it.
- Revisit `max: 10` pool size once real concurrent load is measured.

---

## 5. CACHE PLAN

**Implemented 2026-10-05** — `server/_core/cache.ts`.

### Why in-process, and explicitly NOT Redis or CDN/edge

- **Not Redis.** The directive requires proving need before adding infrastructure. The measured problem (§0a) is that round-trips cost ~180 ms while queries execute in ~0.7 ms. Redis would *add* a network hop to solve a problem caused by network hops. Nothing measured so far justifies it. The module's surface is deliberately small enough to re-point at Redis if cross-instance miss amplification ever shows up in the metrics.
- **Not HTTP/CDN caching — and this is a correctness finding, not a preference.** The client uses tRPC's `httpBatchLink`, which batches several procedures into one HTTP request/response. A single response can therefore contain both public reference data *and* user-private data, so marking it `Cache-Control: public` would push private data into shared caches — exactly what the directive forbids. Edge caching here would first require splitting public and private procedures onto separate links. Deliberately not done; recorded so the original plan's step 1 isn't naively retried.

### What is cached

| Procedure | Namespace | TTL |
|---|---|---|
| `getTaxonomyChildrenWithCounts` (per `parentSlug`) | `taxonomy` | 5 min |
| `getTaxonomyTree`, `countBySector` | `taxonomy` | 5 min |
| `getCounties` | `reference` | 5 min |
| `getInstitutionTypes`, `getGovernmentLevels` (per `sectorSlug`) | `reference` | 5 min |
| auth user row lookup (`sdk.authenticateRequest`) | `user` | **15 s** |

### Safety properties (each has a test)

- **Opt-in only**, explicit key + TTL per call site; nothing is cached implicitly.
- **No cross-user leakage**: user-scoped data must go through `cachedPerUser()`, which folds the user id into the key structurally rather than relying on call sites to remember.
- **Failures are never cached** — a memoized error would turn a transient blip into TTL-long downtime; the real error propagates to every waiter.
- **Stampede protection / single-flight**: concurrent misses for one key await a single underlying query.
- **Bounded memory**: hard cap of 1000 entries with oldest-first eviction, plus capped metric namespaces.
- **Cross-instance invalidation** rides the existing Postgres LISTEN/NOTIFY event bus — no new infrastructure. Without this, in-process caching would have reintroduced precisely the multi-instance inconsistency the event bus was built to fix. Local eviction is synchronous and unconditional, so the instance handling a write is never the one serving stale data even if the broadcast fails.
- **Write paths invalidate**: `setOrganizationClassifications` evicts `taxonomy` + `reference`; profile/phone updates and the throttled `lastSignedIn` write evict the user's auth row.

### Auth cache — security reasoning, stated explicitly

The cached item is only the **user row lookup that follows an already-valid session**. `verifySession()` (JWT verification) is the actual trust boundary and is **never cached**, so a forged, tampered or expired token is still rejected on every single request. The bounded consequence is that a `users.role` change or deactivation can go unobserved for up to 15 s. Mitigations: the TTL is seconds not minutes; `invalidateCachedUser()` drops it immediately and is wired into the profile write paths; and a test asserts the TTL cannot be casually raised above 30 s. Audited and confirmed: no runtime code path assigns `users.role` today (the `role:` writes in `businesses.ts` are organization-membership roles, a different column), so role changes happen by deliberate admin action where a 15 s convergence window is acceptable.

---

## 6. API SCALE PLAN

API/backend audit complete — see §2. Highest-priority implementation candidates (pending DB-audit cross-check and user go-ahead for anything touching the hot auth path):
- Throttle/async-ify the per-request `lastSignedIn` write (§2.1) — likely the single highest-leverage fix found so far, since it affects literally every authenticated request.
- Short-TTL in-process cache for session→user lookup (§2.2) and for rarely-changing reference data (taxonomy tree, counties, institution types) (§2.4).
- Collapse the per-child N+1 in taxonomy descendant counts into one query (§2.3).
- Confirm and retire the legacy leading-wildcard `search` procedure in favor of the already-correct `searchOrganizations` (§2.5), pending a callers check.
- No queue/worker infra exists (§2.6) — not urgent today, but should be designed in before any notification-fan-out/analytics-async feature is added rather than retrofitted under load.

---

## 7. FRONTEND SCALE PLAN

Frontend audit complete — see §2. Baseline (code splitting, React Query config, lazy image loading) is already in good shape; two concrete fixes queued for the implementation phase:
- Cursor/keyset pagination for directory "load more" flows (replaces growing-`limit` re-fetch).
- List virtualization once a directory's rendered row count regularly exceeds ~150-200.
Both are small, isolated, reversible changes — candidates for early implementation once the DB audit confirms the backend pagination they depend on.

---

## 8. BACKGROUND WORK PLAN

*(pending)*

---

## 9. OBSERVABILITY PLAN

**Implemented 2026-10-05** — `server/_core/metrics.ts`, exposed via admin-gated `admin.getPerformanceMetrics`.

Landed deliberately *before* the caching work, because the directive forbids unmeasured scalability claims and caching in particular cannot be honestly validated (hit rates, latency deltas) without a measurement substrate. It immediately earned its place by surfacing the §0a network-latency finding and enabling the measured 26× N+1 result in §10.

What it captures:
- **Per-tRPC-procedure**: request count, approximate P50/P95/P99, mean, max, error count, error counts broken down by TRPC code, error rate. Ranked slowest-by-P95 so the output points at the next thing worth fixing.
- **Database**: query count, approximate percentiles, error rate, and a bounded top-N of slowest observed queries (normalized SQL text + duration + timestamp).
- **Process**: RSS / heap used / heap total, uptime.

Deliberate design decisions:
- **Zero new dependencies.** No pino/OpenTelemetry/Sentry. The directive forbids unnecessary technology additions, and a hosted APM is a cost-and-vendor decision that isn't mine to make unilaterally. `snapshot()` is shaped so it can be exported to a real APM or scrape endpoint later without rework.
- **Bounded memory throughout** — fixed-boundary histogram buckets (no retained samples), hard-capped tracked-key map with overflow folded into `__other__`, fixed-capacity slow-query list. A metrics layer that leaks would be worse than none at this target.
- **No query parameter values are ever recorded** — only normalized SQL text. Parameters routinely carry personal data, and the directive requires that performance work not weaken security. There is an explicit test asserting this property.
- **Instrumentation can never break a request** — the recording call is wrapped; the pool wrapper passes through all call shapes, rethrows unchanged, and is idempotent so a pool is never double-wrapped.
- **Honest labelling**: every percentile field is suffixed `Approx`, and the snapshot payload itself carries a `note` stating that percentiles are bucket-interpolated approximations and that counters are per-instance since process start — so an operator reading the endpoint can't mistake them for exact or cluster-wide figures.

Known gaps, recorded rather than hidden:
- Queries issued via `pool.connect()` (explicit transactions) are not timed; the pooled `pool.query` path used by the overwhelming majority of app queries is.
- Per-instance only; there is no aggregation across instances (that's what exporting to a real APM would add).
- No distributed tracing spans yet — the directive's `REQUEST → API → SERVICE → DATABASE → EXTERNAL` tracing goal is only partially met (API and DB layers are timed; no correlation ID threading them together yet).

---

## 10. LOAD TEST RESULTS

No full synthetic load test yet (would be clearly labeled as such). What exists instead is **real, measured verification against the actual production Supabase database** for the one item that most needed it — the cross-instance event bus, since that's the item where "it compiles" and "it actually works across instances" are furthest apart:

- **Critical infrastructure finding, confirmed by direct testing, not assumption:** `CANONICAL_DATABASE_URL` points at Supabase's **transaction-mode** PgBouncer pooler (port 6543). A raw two-connection test (one LISTEN, one separate NOTIFY, with an idle gap to simulate two server instances) against port 6543 **failed to deliver** — confirming PgBouncer transaction pooling's documented incompatibility with LISTEN/NOTIFY (session state doesn't survive the pooler handing the backend to someone else between statements). The same test against **port 5432 on the same host/credentials (session mode)** delivered correctly every time.
- The event bus (`server/_core/eventBus.ts`) now resolves a LISTEN-safe connection independently of the app's query pool: `DATABASE_LISTEN_URL` if set, else auto-derived by swapping `:6543` → `:5432` on a detected Supabase pooler host, else falls back to the original URL with a loud warning. This is exposed in `health().urlDerivation` for ops visibility.
- **Cross-process delivery test** (two separate Node processes, each with their own `getEventBus()` instance, against the real database): publish from process A received correctly by process B. Round-trip (publish call → delivery) measured at **~1.4s**, dominated by this module's current "open a brand-new short-lived connection per publish" design (fresh TCP+TLS handshake to Supabase each time) — a known, acceptable cost for now (publish is fire-and-forget from the caller's perspective), flagged in §11 as the first thing to optimize if event volume grows.
- **Reconnect-after-drop test**: forcibly closed the listener's connection mid-run, confirmed automatic reconnect (`health().reconnectCount` incremented, `connected` returned to `true`), and confirmed a subsequently-published event was still correctly delivered after the reconnect — proving the exponential-backoff reconnect logic actually restores a working subscription, not just a "connected" flag.
- Verification scripts were throwaway (not committed) and published only synthetic test payloads on dedicated test-only channel names (`scale_test_topic`, `scale_reconnect_topic`) — no production notification/feed data was touched.

### Taxonomy N+1 fix — measured before/after against the real production database

Run 2026-10-05 on a warmed connection, same database, same real data (28 top-level taxonomy children, 3,501 organizations). Both query shapes executed directly so the comparison isolates the data-access pattern:

| Shape | Round-trips | Measured |
|---|---|---|
| **OLD** — 1 query for children + 1 recursive-CTE count *per child* | 29 | **5272 ms** |
| **NEW** — single recursive CTE computing all counts at once | 1 | **202 ms** |
| | | **26.1× faster, 5070 ms saved per call** |

This is the §0a network-latency finding made concrete: the 28 eliminated round-trips × ~180 ms each account for essentially the entire 5.07 s saving. The taxonomy-browse cascade is a high-traffic public path, and it was costing over five seconds per expand.

### lastSignedIn throttle

Not separately benchmarked, but its magnitude follows directly from the measured ~180 ms round-trip baseline (§0a): it was one sequential `await`ed write per authenticated request, so throttling it to once per 10 minutes removes ~180 ms from ~99% of authenticated requests. Covered by unit tests (`server/lastSignedInThrottle.test.ts`) for the staleness logic itself.

### Event bus publish — measured before/after against the real production database

The original implementation opened a **brand-new `pg.Client` per publish**, paying a full TCP+TLS handshake every time (~1.4 s) and churning one connection per notification — a connection-exhaustion risk under any real fan-out, which mattered more than the latency.

Replaced with a small dedicated publish pool (`max: 4`), and the two workloads deliberately split across pooler modes:

| | Connection | Why |
|---|---|---|
| **LISTEN** | session mode (`:5432`), one long-lived client | A transaction-mode pooler silently drops LISTEN registrations (§0a / module header) |
| **NOTIFY** | transaction pooler (`:6543`), pooled | A single `pg_notify()` statement is the ideal transaction-pooling workload; scales to far more publishers and keeps scarce session-mode slots free for the listener |

That cross-mode split was **verified by direct test, not assumed**: a NOTIFY issued through the transaction pooler *is* delivered to a session-mode listener.

| Measurement | Before | After |
|---|---|---|
| Publish latency (warm) | ~1400 ms | **178 ms** (median of 5) |
| First publish (cold pool) | ~1400 ms | 1253 ms (one-time connection setup) |
| 20 concurrent publishes | 20 fresh connections | 1814 ms, **4 pooled connections** |
| Delivery integrity | — | **26 of 26** events received back over LISTEN |

Warm publishes now sit at the ~180 ms network floor, i.e. optimal without co-location. The queue-usage health poller was also moved onto this pool instead of opening a connection per poll, and given `unref()` so it can't hold a process open.

**New finding this exposed, recorded not fixed:** `publishBroadcastCivicNotification` (`server/_core/civicNotifications.ts`) fans out with `Promise.all(allUsers.map(...))` — one row insert *and* one NOTIFY per user. Pooling makes each publish cheap but does not fix the shape: at the capacity model's user counts this is a per-request unbounded fan-out, exactly what the directive's BACKGROUND PROCESSING section forbids. With `max: 4` the measured ceiling is roughly **22 publishes/sec/instance**, which is the right place for backpressure to sit rather than letting it open unbounded connections. The real fix is a queue (open item 7), not a bigger pool — deliberately not papered over by raising `max`.

### Notifications — measured before/after against the real production database

The audit's §2.5 "notifications not yet investigated" item turned out to hide the worst single set of defects found in this mission. Verified directly against production: `platform_notifications` had **no indexes at all beyond its primary key on `id`** — on the table the capacity model (§1) predicts grows fastest in HAKI. On top of that, both read paths were structurally wrong:

- `getUnreadCounts` did `SELECT *` of every one of the user's notifications and counted them **in JavaScript**.
- `listNotifications` did `SELECT *` of every one of the user's notifications, then applied category/`isRead` filters and `.slice(0, limit)` **in JavaScript** — so the `limit` parameter had no effect whatsoever on what the database read or sent. This is a textbook instance of the directive's "never fetch millions of rows merely to display 20."

Both rewritten to push filtering, ordering, aggregation and `LIMIT` into SQL, plus migration `0097` adding the two missing indexes. Measured against a real user who has **2,550 notifications**, warmed connection, median of 5 runs:

| Query | Before | After | Rows transferred |
|---|---|---|---|
| `listNotifications` | 1609 ms | **182 ms** (8.8×) | 2550 → **50** |
| `getUnreadCounts` | 1641 ms | **180 ms** (9.1×) | 2550 → **1** |

Both now sit at the ~180 ms network floor from §0a — i.e. the query cost is essentially eliminated and only the unavoidable round-trip remains, which is the best achievable without co-location.

Planner confirmation (with `enable_seqscan=off`, since at 2,676 total rows the planner still rightly prefers a seq scan today — the indexes are for growth):
- `listNotifications` → `Index Scan using idx_platform_notifications_user_created` under a `Limit`, cost **3.47** for 50 rows vs **169.79** for the full set, so it genuinely stops early rather than scanning and sorting the user's whole history.
- `getUnreadCounts` → `Index Only Scan using idx_platform_notifications_user_unread`: the partial index serves the query **without touching the heap at all**, the optimal outcome.

Contract preserved: unread counts remain true uncapped totals while the list stays capped — the pre-existing regression test `notificationArchitectureRepair.test.ts` ("unread count stays correct past the 50-item listNotifications cap") passes against the rewrite.

### Caching — measured before/after against the real production database

Run 2026-10-05, warmed connection, real data, via the actual tRPC router (`appRouter.createCaller`) so the measurement includes the real middleware path, not just the cache module:

| Public read | Cold (real DB) | Warm (cached) |
|---|---|---|
| `getTaxonomyChildrenWithCounts(root)` | 338 ms | **0 ms** |
| `getTaxonomyTree` | 733 ms | **0 ms** |
| `getCounties` | 181 ms | **1 ms** |
| `countBySector` | 206 ms | **0 ms** |
| **Total** | **1458 ms** | **1 ms** |

**~1457 ms removed from every warm page load** that touches this reference data — consistent with §0a, since each of these was paying one or more ~180 ms round-trips.

**Stampede protection, measured:** 20 concurrent cold requests for the same key issued **1 database query** (19 coalesced), completing in 195 ms. Without single-flight those 20 misses would each have issued their own round-trip (~20 × 180 ms). Reported cache hit rate for that burst: 0.95.

**Cross-instance invalidation, verified across two separate OS processes** against the real database: process B cached a value; process A published `invalidate("taxonomy", key)`; B's entry was evicted and its loader re-ran — confirming invalidation genuinely crosses instances over the LISTEN/NOTIFY bus rather than only working in-process.

### Cache verified end-to-end through the live HTTP server

The 1458→1 ms figures above are in-process (deliberately, to isolate the cache from framework cost). Re-verified through the actually-running dev server over HTTP, which also establishes the framework's own overhead:

| Request | Measured |
|---|---|
| 404 tRPC path (no DB, no cache — pure framework baseline) | 345–476 ms |
| **Cached** `getTaxonomyChildrenWithCounts` | **311–349 ms** — at/below baseline |
| **Uncached** `searchOrganizations` | 545–571 ms — ~200 ms above baseline |

The cached endpoint costs no more than an endpoint that does nothing at all, while an uncached one costs baseline + ~200 ms (one real round-trip). That's the cache working end-to-end. The ~330 ms floor here is dev-mode Vite/Express/superjson overhead, not database work, and is not representative of production.

### Legacy search procedure retired

`organizations.search` (three unanchored `ILIKE '%term%'` queries across `business_profiles` / `ckm_organisations` / `institutions`) is **removed**, along with the now-dead `OrganizationSearchResult` type and `ilike` import. It was a second, unindexed search path no user could reach.

Retired only after confirming three things rather than assuming them:
1. **Zero callers** anywhere outside its own test file — `UniversalSearch.tsx` had already migrated to `searchOrganizations`.
2. **All 3,433 active organizations have at least one `organization_names` row** (checked against production), so the replacement's index-backed path covers the entire active set with no organization invisible to it. This was the real risk, since `searchOrganizations` resolves through `organization_names` rather than the domain tables.
3. **Every behaviour its tests protected was ported to run against `searchOrganizations` first and shown to pass** — per-type canonical `organizationId` resolution, correct `href` routing, no cross-type contamination, post-merge phantom-result exclusion, and honest empty results. A fourth test (active-only filtering) was added. Verified live afterwards: the procedure now returns `NOT_FOUND` while `searchOrganizations` returns real results.

### Broadcast fan-out bounded

`publishBroadcastCivicNotification` was `Promise.all(allUsers.map(...))` — one insert *and* one NOTIFY per user, all at once, inside one request. A 10k-user broadcast would attempt ~20k concurrent database operations. Now batched (25 at a time) with `allSettled` so one bad recipient can't abort delivery to everyone after them, and it reports real delivered/failed counts instead of silently "succeeding".

Stated honestly: this makes the current behaviour **safe, not scalable**. It is still synchronous with the caller's request, and a million-user broadcast has no business running inside an HTTP request. The correct fix remains a queued background job (open item 7); bounded batching is the interim guard, not the destination.

### Frontend: a wasted query per cascade render

`BusinessDirectorySearch.tsx` ran `searchBusinesses` unconditionally, but whenever the taxonomy cascade is active, `displayedOrganizations` is built from `browseOrganizations` **only** and those rows are discarded entirely. Every cascade render therefore paid a full round-trip plus ~115 KB of 94-column rows for nothing. Now gated with `enabled: !useRealCascade`.

This required fixing three latent correctness issues the gating exposed, rather than just adding the flag:
- `isLoading`/`isError`/`refetch` all came from `searchBusinesses`, which is permanently idle in cascade mode — so cascade mode would have rendered "No organizations found" while its own query was still in flight. Now reads whichever source is active.
- The "Load more" visibility gate compared `serverBusinesses.length >= resultLimit` *even in cascade mode* — consulting the wrong source entirely. Now uses the active source's count. (This was a pre-existing bug, not one I introduced.)
- `useRealCascade` had to move above the queries that gate on it; `const` isn't hoisted, so referencing it earlier would have thrown a temporal-dead-zone `ReferenceError`.

### Observability layer

Verified against the real production database, not only against test doubles: pool instrumentation captured real query timings and correctly populated the slow-query list. **One real bug was caught by this live verification and fixed:** bucket-interpolated percentiles could report a value above the observed maximum (`p95Approx: 850 ms` while `max: 534 ms`), because interpolation can run toward a bucket's upper boundary with no observation near it. Now clamped to the observed max, re-verified live (`p95Approx: 530` ≤ `max: 530`), with two regression tests added.

---

## 11. REMAINING BOTTLENECKS

Fixed this pass (code + tests, see §2–§7 for detail):
- ✅ Unconditional `lastSignedIn` write on every request → throttled to once per 10 minutes (`server/_core/sdk.ts`, `isLastSignedInStale`). Removes a ~180 ms round-trip from ~99% of authenticated requests.
- ✅ Taxonomy child-counts N+1 → single recursive-CTE query (`organizations.ts`'s `getTaxonomyChildrenWithCounts`). **Measured 26.1× faster: 5272 ms → 202 ms** (§10).
- ✅ In-process-only realtime pub/sub → Postgres LISTEN/NOTIFY event bus with a transport-agnostic interface, verified cross-instance against the real database (§10).
- ✅ Legacy unindexed `organizations.search` retired after proving no coverage or reachability was lost (§10).
- ✅ Unbounded broadcast fan-out (`Promise.all` over every user) bounded to batches of 25 with `allSettled` and honest delivered/failed reporting — safe, explicitly not yet scalable (§10).
- ✅ Frontend wasted a full round-trip + ~115 KB per cascade render on discarded rows; gated, plus three latent loading/load-more bugs fixed (§10).
- ✅ Event bus opened a fresh connection per publish → pooled publisher, with LISTEN on session mode and NOTIFY on the transaction pooler (each verified against the real database). **Measured ~1400 ms → 178 ms** per publish (§10).
- ✅ `platform_notifications` had zero indexes beyond its PK, and both read paths fetched every row to filter/count in JavaScript → two indexes added (migration `0097`, applied) and both paths pushed into SQL. **Measured 1609→182 ms and 1641→180 ms**, rows transferred 2550→50 and 2550→1 (§10).
- ✅ No caching → in-process TTL cache with single-flight, bounded memory and cross-instance invalidation over the existing event bus (`server/_core/cache.ts`). **Measured 1458 ms → 1 ms** on cached public reads; 20-way stampede collapses to 1 query (§10). Auth user row cached at a deliberately short 15 s TTL with the JWT trust boundary left uncached.
- ✅ Zero observability → in-process metrics registry (`server/_core/metrics.ts`): per-procedure approximate P50/P95/P99, error rates by TRPC code, DB query timing, bounded slow-query capture, admin-gated `admin.getPerformanceMetrics`. Zero new dependencies, bounded memory, no query parameter values recorded.

Still open, in priority order:

0. **🔴 DEPLOYMENT TOPOLOGY (new #1 priority, needs your decision — infrastructure, not code).** Per §0a, the app sits ~180 ms from its database while queries execute in ~0.7 ms. Co-locating the app server with the Supabase region would cut ~180 ms from every round-trip platform-wide — very likely a bigger win than every remaining code item on this list combined. I have not acted on this because it's a hosting/deployment change, not a code change.
1. ~~**Migration 0096** (`ckm_organisations.name` / `institutions.name` trigram indexes)~~ — ✅ **APPLIED to production 2026-10-05.** Verified before applying (`pg_trgm` already installed; target tables small at 331 / 46 rows, so a plain non-concurrent `CREATE INDEX` was near-instant with no meaningful write-lock window) and after (both indexes exist with `indisvalid = true`; `EXPLAIN` with `enable_seqscan=off` confirms each is genuinely usable for the real `ILIKE '%term%'` shape). Note honestly: at current row counts the planner correctly still prefers a sequential scan because the tables are tiny — the index exists for growth, and the seqscan-disabled check is what proves it will engage as the tables grow, rather than claiming a speedup that isn't real today. Applied via a raw `pg` client on the session-mode port, deliberately **not** via `getDb()`, to rule out any seeding/autoprovision side effects.
2. ~~**Event bus publish latency (~1.4s/call)**~~ — ✅ **DONE.** Pooled publisher + LISTEN/NOTIFY split across pooler modes. **Measured ~1400 ms → 178 ms**, and no longer one connection per publish (§10).
3. ~~**No caching layer anywhere**~~ — ✅ **DONE** (§5). Measured 1458 ms → 1 ms on cached public reads; stampede protection and cross-instance invalidation both verified. Remaining sub-items: extend caching to the org directory/search listing endpoints (not yet cached — these take many more input permutations, so they need a key-cardinality assessment first), and revisit edge caching only if public/private tRPC links are ever split.
4. ~~**No structured logging/metrics/tracing**~~ — ✅ **DONE** (§9). Remaining sub-gaps: no cross-instance aggregation, no distributed tracing correlation IDs, `pool.connect()` transaction queries untimed. A hosted-APM decision is still open but no longer blocking.
5. ~~Legacy leading-wildcard `search` procedure~~ — ✅ **DONE.** Removed after verifying zero callers, full `organization_names` coverage of all 3,433 active orgs, and porting every protected behaviour onto `searchOrganizations` first (§10).

6. **`searchBusinesses` SELECT * narrowing — INVESTIGATED THOROUGHLY, DELIBERATELY NOT APPLIED.** Full reasoning, since this reverses an earlier plan:
   - The procedure does a bare `db.select()` (= `SELECT *`) across a FULL JOIN of `organizations` + `business_profiles`: measured **94 columns, 2348 bytes/row**, vs. **475 bytes/row (4.9× smaller, 79.8% less)** for a plausible card-shaped projection. A direct instance of the directive's "NO SELECT * on large production paths".
   - But per §0a, round-trips cost ~260× more than query/payload work, so this is a secondary-order win compared to everything else fixed this session — worth doing only if it's genuinely low-risk.
   - **It is not low-risk**, and the risk is structural, not incidental. `calculateBusinessIntelligenceScore` (`server/utils/businessIntelligence.ts`, itself edited "2026-10-04" per its own header comment — i.e. actively changing) reads **20 fields** spanning every one of its six scoring dimensions: verification/claim status, licenses/certifications/accreditations/memberships/brandsCarried, website fields, `cxMetrics`, `servicesOffered`/`productsOffered`/`deliveryOptions`/`specializations`, `rating`/`reviewCount`, `performanceMetrics`, `yearEstablished`/`registrationStatus`. `BusinessCard.tsx` (rendered by 3+ pages) needs those PLUS area/county/town/logoUrl/tradingName/etc. — roughly **31 of 94 columns**, already a third of the row.
   - **Checked the other consumers rather than assuming they'd overlap, and they don't.** `GrowthCompetitionOpportunityPanel.tsx` (an OIC panel you are actively editing this session) calls the same procedure needing only **`slug` + `verificationStatus`** — nothing else. There is no single narrow "card shape" that fits every consumer; a safe fix would need either a per-consumer `shape` parameter (real design/testing surface across 6 call sites) or a hand-maintained superset allowlist that has to be kept in lockstep with an actively-changing scoring algorithm. A silent miss there doesn't error — it renders a trust score computed from `undefined` fields.
   - **Decision: leave `searchBusinesses` as-is.** The 4.9× payload reduction is real but secondary; the regression surface (an actively-edited OIC panel plus a just-changed trust-scoring function, both reachable through the same endpoint) is not worth it for a secondary-order win. Revisit only if `calculateBusinessIntelligenceScore`'s field list is first formalized into a named, exported constant (so a SELECT could reference it directly instead of duplicating it by hand) — that refactor is itself the real prerequisite, not the SELECT change.
   - Virtualization remains genuinely low priority: it only matters past ~150–200 rendered rows, i.e. 3+ "load more" clicks, which is rare.

7. ~~Frontend wasted query per cascade render~~ — ✅ **DONE.** `searchBusinesses` now skipped when the cascade owns the results, plus three latent loading/load-more correctness bugs the gating exposed (§10).
8. **No background job/queue infrastructure — no longer purely latent.** `publishBroadcastCivicNotification` already performs an unbounded per-request fan-out (one insert + one NOTIFY per user, via `Promise.all` over *every* user) — see §10. This is the first concrete case that genuinely needs a queue rather than a faster publish path, and it should be addressed before any broadcast feature is used at scale. Raising the publish pool's `max` would hide the symptom, not fix it.
9. ~~`notifications` table's own indexing/partitioning review~~ — ✅ **DONE.** Migration `0097` applied to production (two indexes: `(userId, createdAt DESC)` and a partial `(userId, category) WHERE isRead=false AND isArchived=false`), and both read paths rewritten from `SELECT *`-plus-JavaScript into real SQL. **Measured 1609→182 ms and 1641→180 ms** (§10). Partitioning deliberately NOT done: at 2,676 rows it would be premature per the directive's "partition based on actual access patterns and growth, not because it sounds scalable" — the indexes are the correct intervention at this size. Revisit partitioning (likely by `createdAt` range, with an archival policy for read+archived rows) once the table approaches tens of millions of rows.

10. **Migration tooling gap, now fixed:** raw SQL migrations (0030+) aren't tracked by drizzle-kit's journal and `autoMigrateDatabase` is intentionally off in production, so applying one reviewed migration was ad-hoc. Added `scripts/apply-sql-migration.mjs` (dry-run support, raw `pg` client so it can never trigger seeding, session-mode port for DDL, verifies resulting index validity). It also fixes a real trap hit while applying 0097: naively splitting a migration on `;` breaks when a `--` comment contains a semicolon, feeding comment prose to Postgres as SQL. The script strips comments before splitting.
