# APPLICATION LAYER CONSTITUTION (ALC)
## Version 1.0

---

## Chapter 1: ALC Principles

The Application Layer Constitution (ALC) dictates the structure, patterns, and strict boundaries of the Haki Navigator application codebase. It translates the Database Architecture Constitution (DAC) into the TypeScript/React layer. The ALC is governed by the following core principles:

1.  **Strict Type Safety from Database to Client:** Every column in the DAC must have a corresponding, inferred TypeScript type in the client via Drizzle ORM and tRPC. `any` types are strictly forbidden.
2.  **Thin Router Layer:** tRPC routers are solely responsible for input validation (via Zod), authorization checks, and calling domain services. Business logic must reside in isolated service functions, not in router definitions.
3.  **Client-Side AI Integration (UDRE):** The Universal Digital Rights Engine (UDRE) operates as a primary interface paradigm. The application layer must provide standard React components and tRPC endpoints to stream AI responses and render structured UI tool calls dynamically.
4.  **Offline-First Resilience:** The application must support intermittent connectivity. Critical data mutations must be pushed to a local queue and synchronized to the `sys_offline_sync_queue` table when connectivity is restored.
5.  **Component Modularity by Domain:** React components and pages must be organized strictly by the 15 DAC namespaces. Cross-domain dependencies must be explicitly managed through shared layout components.

## Chapter 2: Technology Stack Constitution

The Haki Navigator application layer relies on a strictly defined set of technologies. No alternative libraries may be introduced without amending this constitution.

| Layer | Technology | Justification |
| :--- | :--- | :--- |
| **Framework** | Vite + React + TypeScript | Fast build times, strong typing, and standard component architecture. |
| **Styling** | TailwindCSS + shadcn/ui | Utility-first CSS for rapid, consistent UI development without custom stylesheets. |
| **Database ORM** | Drizzle ORM | Edge-compatible, zero-dependency ORM providing 1:1 SQL schema mapping and full type safety. |
| **API Layer** | tRPC | End-to-end typesafe APIs without code generation or GraphQL overhead. |
| **Validation** | Zod | Runtime schema validation integrated directly with tRPC and React Hook Form. |
| **State Management** | React Query (@tanstack/react-query) | Server state synchronization, caching, and optimistic updates. |
| **Routing** | React Router (DOM) | Client-side routing with nested layouts and loader functions. |
| **Authentication** | Custom JWT / eCitizen OAuth | Secure token-based authentication mapped to `core_sessions` and `core_humans`. |

## Chapter 3: Project Structure

The codebase is organized as a monorepo, strictly separating the client (React) from the server (tRPC/Drizzle).

```text
/haki-navigator
├── /client                 # React Application
│   ├── /src
│   │   ├── /components     # Shared UI components (shadcn/ui)
│   │   ├── /domains        # Domain-specific components (e.g., /domains/health, /domains/legal)
│   │   ├── /hooks          # Custom React hooks
│   │   ├── /layouts        # App layouts (Main, Auth, Dashboard)
│   │   ├── /pages          # Route components
│   │   ├── /lib            # Utilities (trpc client, cn, formatters)
│   │   └── App.tsx         # Router configuration
├── /server                 # Node.js Backend
│   ├── /src
│   │   ├── /db             # Database connection and Drizzle instance
│   │   ├── /schema         # Drizzle schema definitions (split by namespace)
│   │   ├── /routers        # tRPC routers (split by namespace)
│   │   ├── /services       # Business logic and external integrations
│   │   ├── /middleware     # Auth and logging middleware
│   │   └── index.ts        # tRPC server entry point
├── /shared                 # Shared Types and Constants
│   ├── /types              # Shared TypeScript interfaces
│   └── /constants          # System-wide enums and constants
```
## Chapter 4: Drizzle ORM Schema Layer

The Drizzle ORM schema must exactly mirror the DAC v1.0. To maintain manageability across 175+ tables, the schema definition is split into 15 files corresponding to the DAC namespaces.

### 4.1. Schema File Organization (`/server/src/schema/`)

*   `01_tax.ts` (Taxonomy)
*   `02_loc.ts` (Geography)
*   `03_core.ts` (Human Identity)
*   `04_org.ts` (Organisations)
*   `05_srv.ts` (Services)
*   `06_jrn.ts` (Journeys/Workflows)
*   `07_knw.ts` (Knowledge Base)
*   `08_pub.ts` (Publications)
*   `09_dom.ts` (All 20 Specific Domains)
*   `10_int.ts` (Interactions)
*   `11_ai.ts` (AI / UDRE)
*   `12_opp.ts` (Opportunities)
*   `13_asset.ts` (Asset Registry)
*   `14_fin.ts` (Finance)
*   `15_sys.ts` (System & Audit)
*   `index.ts` (Central export file combining all schemas)

### 4.2. Drizzle Implementation Rules

1.  **Enum Definitions:** PostgreSQL `ENUM` types defined in the DAC must be mapped using `pgEnum` in Drizzle before being referenced in tables.
2.  **Vector Support:** The `pgvector` extension must be handled using custom types or the `drizzle-orm/pg-core` vector support.
3.  **Geometry Support:** PostGIS `GEOMETRY` columns must be mapped using `customType` to handle GeoJSON parsing and serialization.
4.  **Timestamps:** All `TIMESTAMPTZ` columns must use `timestamp({ withTimezone: true })`. `created_at` must use `.defaultNow()`. `updated_at` relies on the database trigger defined in the DAC.
5.  **Relations:** Drizzle relations (`relations()`) must be explicitly defined for every foreign key to enable nested querying via the Drizzle Query API.

### 4.3. Example Schema Definition (`03_core.ts`)

```typescript
import { pgTable, uuid, varchar, date, boolean, timestamp, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { locJurisdictions, locAddresses, locCountries } from './02_loc';

// Map DAC Enum
export const entityStatusEnum = pgEnum('entity_status', ['DRAFT', 'ACTIVE', 'SUSPENDED', 'ARCHIVED', 'DELETED']);

// Define Table
export const coreHumans = pgTable('core_humans', {
  id: uuid('id').defaultRandom().primaryKey(),
  authProviderId: varchar('auth_provider_id', { length: 512 }).unique(),
  fullLegalName: varchar('full_legal_name', { length: 512 }).notNull(),
  preferredName: varchar('preferred_name', { length: 255 }),
  dateOfBirth: date('date_of_birth'),
  placeOfBirthId: uuid('place_of_birth_id').references(() => locJurisdictions.id),
  genderIdentity: varchar('gender_identity', { length: 64 }),
  primaryNationality: varchar('primary_nationality', { length: 2 }).references(() => locCountries.iso2),
  phoneNumber: varchar('phone_number', { length: 30 }),
  email: varchar('email', { length: 512 }),
  addressId: uuid('address_id').references(() => locAddresses.id),
  jurisdictionId: uuid('jurisdiction_id').references(() => locJurisdictions.id),
  isVerified: boolean('is_verified').default(false).notNull(),
  status: entityStatusEnum('status').default('ACTIVE').notNull(),
  // Vector embedding omitted for brevity; handled via customType
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// Define Relations
export const coreHumansRelations = relations(coreHumans, ({ one, many }) => ({
  jurisdiction: one(locJurisdictions, {
    fields: [coreHumans.jurisdictionId],
    references: [locJurisdictions.id],
  }),
  address: one(locAddresses, {
    fields: [coreHumans.addressId],
    references: [locAddresses.id],
  }),
  // many-to-many or one-to-many defined here
}));
```
## Chapter 5: tRPC Router Contracts

The API layer is strictly defined via tRPC. The `appRouter` combines multiple sub-routers, mapped generally to the DAC namespaces.

### 5.1. Router Organization (`/server/src/routers/`)

*   `coreRouter`: Human identity, profiles, sessions.
*   `orgRouter`: Organisation lookup, directory, structure.
*   `srvRouter`: Service catalog, eligibility checks.
*   `jrnRouter`: Journey execution, application submission, step progression.
*   `knwRouter`: Legal knowledge base, FAQs, article retrieval.
*   `domRouter`: Domain-specific actions (e.g., `dom.health.getRecords`, `dom.land.searchParcels`).
*   `aiRouter`: UDRE chat streaming, intent resolution.
*   `oppRouter`: Opportunity board, applications.

### 5.2. Router Implementation Rules

1.  **Input Validation:** Every procedure MUST validate input using `zod`.
2.  **Authorization:** Procedures must use the appropriate middleware (`publicProcedure`, `protectedProcedure`, `adminProcedure`).
3.  **No Business Logic in Routers:** Routers must only validate input, check auth, and pass data to a service function located in `/server/src/services/`.

### 5.3. Example Router Contract (`jrnRouter.ts`)

```typescript
import { z } from 'zod';
import { router, protectedProcedure, publicProcedure } from '../trpc';
import { journeyService } from '../services/journeyService';

export const jrnRouter = router({
  // Start a new civic journey
  startJourney: protectedProcedure
    .input(z.object({
      serviceId: z.string().uuid(),
    }))
    .mutation(async ({ ctx, input }) => {
      return await journeyService.initializeInstance(ctx.user.id, input.serviceId);
    }),

  // Get active journeys for the logged-in user
  getMyJourneys: protectedProcedure
    .query(async ({ ctx }) => {
      // RLS ensures the user only sees their own data at the DB level
      return await journeyService.getUserInstances(ctx.user.id);
    }),

  // Submit a step response
  submitStep: protectedProcedure
    .input(z.object({
      instanceId: z.string().uuid(),
      nodeId: z.string().uuid(),
      responseData: z.record(z.any()), // Validated deeper in the service against the node schema
    }))
    .mutation(async ({ ctx, input }) => {
      return await journeyService.processStepSubmission(
        ctx.user.id,
        input.instanceId,
        input.nodeId,
        input.responseData
      );
    }),
});
```
## Chapter 6: React Page Architecture

The client-side routing structure is built using React Router. The application is divided into distinct zones, reflecting the user's context (Public, Authenticated Citizen, UDRE Interface).

### 6.1. Route Map

```text
/                       # Public Landing Page
/login                  # Authentication Entry (eCitizen / Custom)
/udre                   # Universal Digital Rights Engine (Main Chat Interface)
/dashboard              # Authenticated Citizen Dashboard (Overview)
/services               # Service Directory (mv_service_directory)
/services/:slug         # Specific Service Details & Eligibility
/journeys               # Active Applications and Workflows
/journeys/:ref          # Specific Journey Execution View
/profile                # Core Identity & Biometric status
/wallet                 # Financial, Asset, and Opportunity overviews
/knowledge              # Legal & Civic Knowledge Base
/domains                # Specific Domain Dashboards
  ├── /health           # Health Records, Insurance, Appointments
  ├── /legal            # Cases, Legal Aid
  ├── /land             # Parcels, Titles, Buildings
  └── /education        # Admissions, Exam Results
```

### 6.2. Component Contracts

1.  **Smart vs. Dumb Components:** Pages (`/pages/`) are "smart"—they connect to tRPC, manage state, and handle side effects. UI components (`/components/ui/`) are strictly "dumb"—they accept props and emit events, remaining completely agnostic of tRPC or business logic.
2.  **Data Fetching:** All data fetching MUST use the tRPC React Query hooks (`trpc.router.query.useQuery`). Manual `fetch` calls are forbidden unless interacting with a third-party API directly from the client (which should be rare).
3.  **Mutations:** Form submissions MUST use `react-hook-form` integrated with `@hookform/resolvers/zod`. The Zod schema used on the client MUST be the exact same schema used by the tRPC router input.

### 6.3. Example Page Implementation (`JourneyExecution.tsx`)

```tsx
import { useParams } from 'react-router-dom';
import { trpc } from '@/lib/trpc';
import { DynamicFormRenderer } from '@/components/DynamicFormRenderer';

export function JourneyExecutionPage() {
  const { ref } = useParams<{ ref: string }>();
  
  // Fetch journey state
  const { data: instance, isLoading } = trpc.jrn.getInstanceByRef.useQuery({ ref: ref! });
  const submitMutation = trpc.jrn.submitStep.useMutation();

  if (isLoading) return <SkeletonLoader />;
  if (!instance) return <ErrorState message="Journey not found" />;

  const handleStepSubmit = async (formData: any) => {
    await submitMutation.mutateAsync({
      instanceId: instance.id,
      nodeId: instance.currentNodeId,
      responseData: formData
    });
  };

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold">{instance.template.name}</h1>
      <ProgressBar currentStep={instance.currentNode.sortOrder} />
      
      <div className="mt-8">
        <DynamicFormRenderer 
          schema={instance.currentNode.formSchema} 
          onSubmit={handleStepSubmit} 
          isSubmitting={submitMutation.isLoading}
        />
      </div>
    </div>
  );
}
```
## Chapter 7: Security Model & Middleware

The security architecture of Haki Navigator relies on a defense-in-depth approach, ensuring that authorization is enforced both at the application layer (tRPC middleware) and the database layer (PostgreSQL RLS).

### 7.1. Authentication Flow

1.  **Identity Provider:** The system integrates with external Identity Providers (e.g., eCitizen) via OAuth2/OIDC.
2.  **Session Creation:** Upon successful authentication, a record is created in `core_sessions`. A secure, HttpOnly, SameSite cookie containing a JWT is issued to the client.
3.  **Context Population:** On every tRPC request, the Node.js server extracts the JWT, verifies it against `core_sessions`, and populates the tRPC `ctx` object with the user's `core_humans` ID and `auth_provider_id`.

### 7.2. tRPC Middleware Contracts

```typescript
import { TRPCError } from '@trpc/server';
import { middleware } from './trpc';

// Ensures the user is logged in
export const isAuthed = middleware(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  return next({
    ctx: {
      user: ctx.user, // User is now strongly typed as non-null
    },
  });
});

// Ensures the user has a specific organizational role
export const hasOrgRole = (requiredRole: string) => middleware(async ({ ctx, next }) => {
  if (!ctx.user) throw new TRPCError({ code: 'UNAUTHORIZED' });
  
  const hasRole = await checkUserRoleInDb(ctx.user.id, requiredRole);
  if (!hasRole) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Insufficient organizational permissions' });
  }
  return next({ ctx });
});
```

### 7.3. Database Row-Level Security (RLS) Binding

The application layer MUST explicitly bind the authenticated user's ID to the PostgreSQL session before executing queries. This ensures the DAC's RLS policies (`pol_core_humans_self`, `pol_jrn_instances_self`, etc.) function correctly, preventing any application bug from leaking cross-tenant data.

```typescript
// /server/src/db/index.ts
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const queryClient = postgres(process.env.DATABASE_URL!);
export const db = drizzle(queryClient);

// Helper to execute queries within an RLS-bound transaction
export async function withRLS<T>(
  authProviderId: string, 
  callback: (tx: any) => Promise<T>
): Promise<T> {
  return await db.transaction(async (tx) => {
    // Bind the session variable required by DAC RLS policies
    await tx.execute(sql`SET LOCAL app.current_user_auth_id = ${authProviderId}`);
    
    // Execute the business logic query
    return await callback(tx);
  });
}
```
## Chapter 8: Universal Digital Rights Engine (UDRE) & AI Layer

The UDRE acts as the primary civic interface, relying heavily on the `pgvector` HNSW indexes defined in the DAC.

### 8.1. Vector Search Implementation

To perform semantic search across civilisational data, the application layer uses `drizzle-orm`'s `sql` operator to calculate cosine distance.

```typescript
import { sql } from 'drizzle-orm';
import { db } from '../db';
import { knwArticles } from '../schema/07_knw';

export async function searchKnowledgeBase(queryEmbedding: number[]) {
  // Use vector_cosine_ops (<=>) for HNSW index utilization
  const similarity = sql<number>`1 - (${knwArticles.embedding} <=> ${JSON.stringify(queryEmbedding)}::vector)`;
  
  return await db.select({
    id: knwArticles.id,
    title: knwArticles.title,
    summary: knwArticles.plainSummary,
    similarity,
  })
  .from(knwArticles)
  .where(sql`${similarity} > 0.75`) // Confidence threshold
  .orderBy(sql`${knwArticles.embedding} <=> ${JSON.stringify(queryEmbedding)}::vector`)
  .limit(5);
}
```

### 8.2. Tool Calling and Structured Output

When the UDRE AI determines a user intent (e.g., `START_JOURNEY`), it must output a structured JSON tool call. The React client intercepts this tool call and renders the appropriate UI component (e.g., a confirmation modal or dynamic form) rather than displaying raw JSON to the user.

## Chapter 9: Offline-First Synchronization

To support regions with intermittent connectivity, the client application utilizes Service Workers and IndexedDB.

1.  **Local Queuing:** When offline, data mutations (e.g., submitting a journey step) are written to IndexedDB.
2.  **Sync Trigger:** Upon regaining connectivity, the Service Worker drains the local queue, sending batches to a dedicated `syncRouter` endpoint.
3.  **Conflict Resolution:** The server writes these payloads into the `sys_offline_sync_queue` table (DAC Part 5). A background worker processes the queue, utilizing the `vector_clock` JSONB field to resolve merge conflicts before updating the primary tables.

## Chapter 10: Deployment Topology

The application is designed for containerized deployment, ensuring scalability and isolation.

| Component | Infrastructure | Description |
| :--- | :--- | :--- |
| **Database** | PostgreSQL 16+ (TimescaleDB + pgvector) | Primary persistent store. Must be highly available with automated failover. |
| **Backend API** | Node.js Docker Container | Stateless tRPC server instances, scaled horizontally behind a load balancer. |
| **Frontend App** | Static Hosting (CDN) | Compiled Vite/React assets served globally via CDN for low-latency delivery. |
| **AI Gateway** | Dedicated Microservice | Manages rate-limiting, prompt injection protection, and embedding generation before hitting the LLM provider. |
