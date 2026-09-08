# HAKI Navigator Product and Platform Gap Register

| Priority | Gap | User/platform impact | Dependency | Recommended owner/workstream | Approval boundary |
|---|---|---|---|---|---|
| P0 | Civic poll schema imports are absent, blocking TypeScript validation. | Core build assurance unavailable; poll persistence cannot be trusted. | Historical schema and migration contract. | Database/application contract workstream. | Migration/schema approval required. |
| P0 | Protected/admin procedures receive a mock administrator identity. | Potential authorization bypass and inaccurate role behavior. | Auth contract, test plan, product roles. | Security/authentication workstream. | Code and security approval required. |
| P0 | Managed runtime DB differs from intended canonical Supabase path; PGlite fallback can seed/alter ephemeral state. | Live data assurance and canonical verification blocked. | Platform-managed runtime configuration. | Infrastructure/runtime workstream. | Managed configuration approval required. |
| P1 | Duplicate `0003` generated migration baseline. | Canonical migration sequence fails in local rollback validation. | Managed Supabase migration-history verification. | Migration-governance workstream. | Migration-history approval required. |
| P1 | Unmatched `/pulse/create` and `/workspace` targets. | User journeys can terminate at Not Found. | Original product-intent evidence. | Navigation/product workstream. | Code/UI approval required. |
| P1 | Unregistered `ParticipationDetail` workflow. | Potential response pathway is inaccessible. | CIPE/Pulse product ownership decision. | Civic participation workstream. | Route/UI approval required. |
| P2 | Unmounted advanced civic and intelligence components. | Capability investment may be hidden or redundant. | Historical integration contract and UX ownership. | UX/platform workstream. | Code/UI approval required. |
| P2 | Static route imports and large modules. | Potential initial-load and maintainability cost. | Production bundle measurement and behavior tests. | Performance workstream. | Code/build approval required. |
| P2 | Generic breadcrumb and dense-header observations. | Orientation and responsive usability risk. | Responsive accessibility review. | UX/accessibility workstream. | UI approval required. |
| P3 | Documentation/history volume is high and contains stale/generated artifacts. | Discovery cost and maintenance drift. | Ownership taxonomy and archival policy. | Documentation governance. | Documentation-only approval sufficient. |

## Dependency-aware sequencing

1. Verify managed Supabase runtime and migration-history state without changing it.
2. Approve security/authentication remediation design and isolated tests.
3. Approve migration-governance plan for the duplicate baseline only after step 1.
4. Reconcile civic poll schema contract and restore compiler validation.
5. Resolve navigation/product ownership for Pulse, Workspace, and participation detail before UI work.
6. Measure bundle/runtime behavior before performance refactors.
