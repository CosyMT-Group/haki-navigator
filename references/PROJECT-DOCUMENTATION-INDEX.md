# Haki Navigator: Project Documentation Index

This index lists the six permanent governance documents that control the Haki Navigator platform. These documents form a complete, mutually consistent constitution governing architecture, implementation, knowledge, engineering, and operations.

| Document | File Path | Purpose | Primary Audience | Maintenance Responsibility |
|---|---|---|---|---|
| **Architecture Constitution** | `references/IMPLEMENTATION-CONSTITUTION.md` | Freezes the core architecture and dictates what code may and may not be written. | Software Engineers, Architects | Principal Architect |
| **Developer Handover** | `handover.md` | Provides the technical operating manual for developers, explaining the five pillars and the 11-step development sequence. | Software Engineers, QA | Engineering Lead |
| **Knowledge Operations Manual (KOM)** | `references/KNOWLEDGE-OPERATIONS-MANUAL.md` | Dictates how trusted data enters, evolves, and is verified within the frozen architecture. | Researchers, Editors, Legal Reviewers | Knowledge Manager |
| **Platform Operations Manual (POM)** | `references/PLATFORM-OPERATIONS-MANUAL.md` | Dictates how the platform is monitored, secured, and operated in production (incident response, rollouts, SLAs). | SREs, Platform Managers, Support | Head of Operations |
| **Engineering Standards (HES)** | `references/ENGINEERING-STANDARDS.md` | Defines the mandatory engineering, database, implementation, testing, documentation, and pull request standards for all contributors. | All Engineers | Engineering Lead |
| **Documentation Consistency Report** | `references/DOCUMENTATION-CONSISTENCY-REPORT.md` | Certifies that all governance documents are internally consistent and contain no contradictions. | All Stakeholders | Principal Architect |

## The Golden Rule of Documentation
No document may propose a new architectural layer, a new database table, or a new tRPC router. The architecture is frozen. All documents must strictly describe how to use, populate, or operate the existing systems (CKM, UDRE, Governance, OPS, PCP, Taxonomy).
