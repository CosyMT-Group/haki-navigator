# Haki Navigator - Database Architecture Constitution (DAC)

## 1. Introduction

This document outlines the Database Architecture Constitution (DAC) for the Haki Navigator platform. It serves as a foundational guide for understanding the system's data model, ensuring consistency, integrity, and maintainability across all database operations. The Haki Navigator database is built using MySQL/MariaDB, managed through Drizzle ORM, and defined in TypeScript within `drizzle/schema.ts`.

## 2. Core Entities and Table Structures

The Haki Navigator database is designed around several key entities, each represented by a dedicated table. Below is a summary of the primary tables, their purpose, and key fields.

### 2.1. Users (`users`)

Stores core user information, authentication details, and role-based access control.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `openId`          | `varchar(64)` | Unique identifier from authentication provider. | `NOT NULL`, `UNIQUE` |
| `name`            | `text`        | User's full name.                               |                   |
| `email`           | `varchar(320)`| User's email address.                           |                   |
| `loginMethod`     | `varchar(64)` | e.g., 'google', 'email/password'.               |                   |
| `role`            | `text`        | User's role (e.g., 'user', 'admin').            | `NOT NULL`, `DEFAULT 'user'` |
| `county`          | `varchar(100)`| User's county of residence.                     |                   |
| `lifeStage`       | `varchar(64)` | User's life stage.                              |                   |
| `preferredLanguage`| `varchar(16)` | User's preferred language.                      | `DEFAULT 'en'`    |
| `phoneNumber`     | `varchar(20)` | User's phone number.                            |                   |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |
| `updatedAt`       | `timestamp`   | Last update timestamp.                          | `NOT NULL`, `DEFAULT NOW()` |
| `lastSignedIn`    | `timestamp`   | Last sign-in timestamp.                         | `NOT NULL`, `DEFAULT NOW()` |

### 2.2. Household Members (`household_members`)

Manages information about household members associated with a primary user, enabling delegated access and personalized journey tracking.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `ownerId`         | `integer`     | Foreign key to `users.id` (the account holder). | `NOT NULL`        |
| `memberName`      | `text`        | Name of the household member.                   | `NOT NULL`        |
| `relationship`    | `varchar(64)` | Relationship to the owner (e.g., 'spouse', 'child'). | `NOT NULL`        |
| `dateOfBirth`     | `varchar(20)` | Date of birth of the member.                    |                   |
| `notes`           | `text`        | Additional notes.                               |                   |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |

### 2.3. Delegations (`delegations`)

Records delegated access rights between users, allowing one user to act on behalf of another for specific scopes.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `delegatorId`     | `integer`     | Foreign key to `users.id` (person being acted for). | `NOT NULL`        |
| `delegateId`      | `integer`     | Foreign key to `users.id` (person acting).      | `NOT NULL`        |
| `scope`           | `json`        | Array of permissions (e.g., `["all"]`, `["healthcare"]`). | `NOT NULL`        |
| `expiresAt`       | `timestamp`   | Expiration date of the delegation.              |                   |
| `isActive`        | `boolean`     | Whether the delegation is active.               | `NOT NULL`, `DEFAULT TRUE` |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |

### 2.4. Journey Templates (`journey_templates`)

Defines the structure and metadata for various user journeys (e.g., 
applying for a birth certificate, registering a business).

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `slug`            | `varchar(128)`| URL-friendly unique identifier.                 | `NOT NULL`, `UNIQUE` |
| `title`           | `text`        | Title of the journey template.                  | `NOT NULL`        |
| `domain`          | `varchar(64)` | Category of the journey (e.g., government, legal). | `NOT NULL`        |
| `situationTriggers`| `json`        | Keywords/phrases that trigger this journey.     | `NOT NULL`        |
| `description`     | `text`        | Detailed description of the journey.            | `NOT NULL`        |
| `jurisdiction`    | `varchar(64)` | Geographic jurisdiction (e.g., KE).             | `NOT NULL`, `DEFAULT 'KE'` |
| `estimatedDays`   | `integer`     | Estimated days to complete the journey.         |                   |
| `complexity`      | `text`        | Complexity level (e.g., simple, moderate, complex). | `DEFAULT 'moderate'` |
| `tags`            | `json`        | Tags for categorization.                        |                   |
| `isActive`        | `boolean`     | Whether the template is active.                 | `NOT NULL`, `DEFAULT TRUE` |
| `lastVerifiedAt`  | `timestamp`   | Last verification timestamp.                    | `NOT NULL`, `DEFAULT NOW()` |
| `verifiedBy`      | `text`        | User who last verified the template.            |                   |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |
| `updatedAt`       | `timestamp`   | Last update timestamp.                          | `NOT NULL`, `DEFAULT NOW()` |

### 2.5. Journey Nodes (`journey_nodes`)

Represents individual steps or actions within a `journey_template`.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `templateId`      | `integer`     | Foreign key to `journey_templates.id`.          | `NOT NULL`        |
| `stepNumber`      | `integer`     | Order of the step within the journey.           | `NOT NULL`        |
| `title`           | `text`        | Title of the step.                              | `NOT NULL`        |
| `description`     | `text`        | Detailed description of the step.               | `NOT NULL`        |
| `institution`     | `text`        | Institution involved (e.g., Huduma Centre).     | `NOT NULL`        |
| `institutionType` | `varchar(64)` | Type of institution (e.g., government, court).  |                   |
| `requiredDocuments`| `json`        | List of required documents.                     | `NOT NULL`        |
| `fees`            | `json`        | Details of fees (label, amount, currency).      |                   |
| `estimatedDays`   | `integer`     | Estimated days for this step.                   |                   |
| `deadline`        | `text`        | Deadline for the step.                          |                   |
| `commonFailureModes`| `json`        | Common reasons for failure.                     |                   |
| `tips`            | `json`        | Helpful tips for the step.                      |                   |
| `officeAddress`   | `text`        | Address of the office.                          |                   |
| `officeHours`     | `text`        | Office hours.                                   |                   |
| `phoneNumber`     | `text`        | Phone number for the office.                    |                   |
| `website`         | `text`        | Website of the institution.                     |                   |
| `bestTimeToVisit` | `text`        | Recommended time to visit.                      |                   |
| `peakHours`       | `text`        | Peak hours to avoid.                            |                   |
| `sourceUrl`       | `text`        | URL of the information source.                  |                   |
| `sourceName`      | `text`        | Name of the information source.                 |                   |
| `verificationTier`| `text`        | Verification status (e.g., official, verified). | `DEFAULT 'verified'` |
| `lastVerifiedAt`  | `timestamp`   | Last verification timestamp.                    | `NOT NULL`, `DEFAULT NOW()` |
| `isBranchPoint`   | `boolean`     | Indicates if this is a branching point.         | `DEFAULT FALSE`   |
| `branchCondition` | `text`        | Condition for branching.                        |                   |
| `nextNodeIds`     | `json`        | Array of next node IDs for graph traversal.     |                   |
| `isOptional`      | `boolean`     | Indicates if the step is optional.              | `DEFAULT FALSE`   |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |
| `updatedAt`       | `timestamp`   | Last update timestamp.                          | `NOT NULL`, `DEFAULT NOW()` |

### 2.6. Active Journeys (`active_journeys`)

Tracks user-specific instances of `journey_templates`.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `userId`          | `integer`     | Foreign key to `users.id`.                      | `NOT NULL`        |
| `forMemberId`     | `integer`     | Foreign key to `household_members.id` (if for a member). |                   |
| `templateId`      | `integer`     | Foreign key to `journey_templates.id`.          | `NOT NULL`        |
| `resumeCode`      | `varchar(8)`  | Short human-readable code to resume journey.    | `NOT NULL`, `UNIQUE` |
| `state`           | `text`        | Current state of the journey.                   | `NOT NULL`, `DEFAULT 'S2_JOURNEY_PRESENTED'` |
| `currentNodeId`   | `integer`     | Current `journey_node.id` the user is on.       |                   |
| `situationText`   | `text`        | Original user input for the journey.            |                   |
| `userAnswers`     | `json`        | User's answers to disambiguation questions.     |                   |
| `notes`           | `text`        | Additional notes for the active journey.        |                   |
| `isActive`        | `boolean`     | Whether the journey is active.                  | `NOT NULL`, `DEFAULT TRUE` |
| `completedAt`     | `timestamp`   | Timestamp when the journey was completed.       |                   |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |
| `updatedAt`       | `timestamp`   | Last update timestamp.                          | `NOT NULL`, `DEFAULT NOW()` |

### 2.7. Action Completions (`action_completions`)

Records when a user completes a specific step (`journey_node`) within an `active_journey`.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `journeyId`       | `integer`     | Foreign key to `active_journeys.id`.            | `NOT NULL`        |
| `nodeId`          | `integer`     | Foreign key to `journey_nodes.id`.              | `NOT NULL`        |
| `userId`          | `integer`     | Foreign key to `users.id`.                      | `NOT NULL`        |
| `completedAt`     | `timestamp`   | Timestamp of completion.                        | `NOT NULL`, `DEFAULT NOW()` |
| `notes`           | `text`        | Notes about the completion.                     |                   |
| `wasBlocked`      | `boolean`     | Whether the user was blocked.                   | `DEFAULT FALSE`   |
| `blockReason`     | `text`        | Reason for being blocked.                       |                   |

### 2.8. Opportunities (`opportunities`)

Stores information about grants, scholarships, tenders, and other funding opportunities.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `title`           | `text`        | Title of the opportunity.                       | `NOT NULL`        |
| `type`            | `text`        | Type of opportunity (e.g., grant, scholarship). | `NOT NULL`        |
| `provider`        | `text`        | Provider of the opportunity.                    | `NOT NULL`        |
| `description`     | `text`        | Detailed description.                           | `NOT NULL`        |
| `eligibility`     | `json`        | Eligibility criteria.                           | `NOT NULL`        |
| `targetDomains`   | `json`        | Life domains this applies to.                   |                   |
| `targetLifeStages`| `json`        | Life stages this applies to.                    |                   |
| `amount`          | `text`        | Amount (e.g., "Up to KES 500,000").             |                   |
| `currency`        | `varchar(8)`  | Currency (e.g., KES).                           | `DEFAULT 'KES'`   |
| `deadline`        | `varchar(64)` | Application deadline.                           |                   |
| `applicationUrl`  | `text`        | URL for application.                            |                   |
| `contactEmail`    | `text`        | Contact email.                                  |                   |
| `contactPhone`    | `text`        | Contact phone.                                  |                   |
| `county`          | `varchar(100)`| County (null for national).                     |                   |
| `jurisdiction`    | `varchar(8)`  | Jurisdiction (e.g., KE).                        | `DEFAULT 'KE'`    |
| `isActive`        | `boolean`     | Whether the opportunity is active.              | `NOT NULL`, `DEFAULT TRUE` |
| `lastVerifiedAt`  | `timestamp`   | Last verification timestamp.                    | `NOT NULL`, `DEFAULT NOW()` |
| `sourceName`      | `text`        | Name of the source.                             |                   |
| `sourceUrl`       | `text`        | URL of the source.                              |                   |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |
| `updatedAt`       | `timestamp`   | Last update timestamp.                          | `NOT NULL`, `DEFAULT NOW()` |

### 2.9. Conversation Messages (`conversation_messages`)

Logs AI chat turns for user interactions.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `userId`          | `integer`     | Foreign key to `users.id`.                      |                   |
| `sessionId`       | `varchar(64)` | Unique session identifier.                      | `NOT NULL`        |
| `role`            | `text`        | Role of the speaker (user, assistant, system).  | `NOT NULL`        |
| `content`         | `text`        | Message content.                                | `NOT NULL`        |
| `turnType`        | `varchar(32)` | Type of conversation turn.                      |                   |
| `groundingRef`    | `text`        | Reference to knowledge source.                  |                   |
| `journeyId`       | `integer`     | Foreign key to `active_journeys.id` (if part of a journey). |                   |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |

### 2.10. Feedback (`feedback`)

Captures user feedback and corrections for various entities.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `userId`          | `integer`     | Foreign key to `users.id`.                      |                   |
| `journeyId`       | `integer`     | Foreign key to `active_journeys.id`.            |                   |
| `nodeId`          | `integer`     | Foreign key to `journey_nodes.id`.              |                   |
| `type`            | `text`        | Type of feedback (e.g., correction, outdated).  | `NOT NULL`        |
| `message`         | `text`        | Feedback message.                               | `NOT NULL`        |
| `status`          | `text`        | Status of the feedback (open, reviewed, resolved). | `NOT NULL`, `DEFAULT 'open'` |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |

### 2.11. Verification Requests (`verification_requests`)

Manages requests for verifying the freshness and accuracy of knowledge base content.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `nodeId`          | `integer`     | Foreign key to `journey_nodes.id` (if node-level). |                   |
| `templateId`      | `integer`     | Foreign key to `journey_templates.id` (if template-level). |                   |
| `requestedBy`     | `integer`     | Foreign key to `users.id` (requester).          | `NOT NULL`        |
| `assignedTo`      | `integer`     | Foreign key to `users.id` (reviewer).           |                   |
| `priority`        | `text`        | Priority level (low, medium, high, critical).   | `NOT NULL`, `DEFAULT 'medium'` |
| `status`          | `text`        | Status of the request.                          | `NOT NULL`, `DEFAULT 'open'` |
| `notes`           | `text`        | What needs checking.                            |                   |
| `resolvedNotes`   | `text`        | Notes after resolution.                         |                   |
| `resolvedAt`      | `timestamp`   | Timestamp of resolution.                        |                   |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |
| `updatedAt`       | `timestamp`   | Last update timestamp.                          | `NOT NULL`, `DEFAULT NOW()` |

### 2.12. Institution County Offices (`institution_county_offices`)

Details about various institutions' offices at the county level.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `institutionKey`  | `varchar(128)`| Unique key for the institution (e.g., sha, kra). | `NOT NULL`        |
| `institutionName` | `text`        | Display name of the institution.                | `NOT NULL`        |
| `county`          | `varchar(100)`| County where the office is located.             | `NOT NULL`        |
| `officeAddress`   | `text`        | Physical address.                               |                   |
| `phoneNumber`     | `text`        | Primary phone number.                           |                   |
| `altPhoneNumber`  | `text`        | Alternative phone number.                       |                   |
| `officeHours`     | `text`        | Office hours.                                   |                   |
| `trafficLevel`    | `text`        | Estimated traffic level.                        | `DEFAULT 'moderate'` |
| `avgWaitMinutes`  | `integer`     | Average waiting time in minutes.                |                   |
| `serviceRate`     | `integer`     | Service rate percentage.                        |                   |
| `bestTimeToVisit` | `text`        | Recommended time to visit.                      |                   |
| `peakHours`       | `text`        | Peak hours to avoid.                            |                   |
| `isHeadOffice`    | `boolean`     | Indicates if it's the head office.              | `NOT NULL`, `DEFAULT FALSE` |
| `website`         | `text`        | Website of the office.                          |                   |
| `notes`           | `text`        | Additional notes.                               |                   |
| `lastVerifiedAt`  | `timestamp`   | Last verification timestamp.                    | `NOT NULL`, `DEFAULT NOW()` |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |
| `updatedAt`       | `timestamp`   | Last update timestamp.                          | `NOT NULL`, `DEFAULT NOW()` |

### 2.13. Emergency Contacts (`emergency_contacts`)

Stores Kenya-specific emergency contact information.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `name`            | `text`        | Name of the contact/service.                    | `NOT NULL`        |
| `category`        | `varchar(64)` | Category (e.g., police, medical).               | `NOT NULL`        |
| `phone`           | `text`        | Primary phone number.                           | `NOT NULL`        |
| `altPhone`        | `text`        | Alternative phone number.                       |                   |
| `description`     | `text`        | Description of the service.                     |                   |
| `county`          | `varchar(100)`| County (null for national).                     |                   |
| `isActive`        | `boolean`     | Whether the contact is active.                  | `NOT NULL`, `DEFAULT TRUE` |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |

### 2.14. Taxonomy Categories (`taxonomy_categories`)

Defines hierarchical navigation categories for the platform.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `slug`            | `varchar(128)`| URL-friendly unique identifier.                 | `NOT NULL`, `UNIQUE` |
| `parentSlug`      | `varchar(128)`| Slug of the parent category (NULL for top-level). |                   |
| `jurisdiction`    | `varchar(8)`  | Geographic jurisdiction.                        | `NOT NULL`, `DEFAULT 'KE'` |
| `label`           | `text`        | Display label for the category.                 | `NOT NULL`        |
| `description`     | `text`        | Description of the category.                    |                   |
| `icon`            | `varchar(64)` | Icon name.                                      | `NOT NULL`, `DEFAULT 'compass'` |
| `colorToken`      | `varchar(64)` | Color token for UI.                             | `NOT NULL`, `DEFAULT 'blue'` |
| `sortOrder`       | `integer`     | Order for display.                              | `NOT NULL`, `DEFAULT 0` |
| `isPinned`        | `boolean`     | Whether the category is pinned.                 | `NOT NULL`, `DEFAULT FALSE` |
| `isActive`        | `boolean`     | Whether the category is active.                 | `NOT NULL`, `DEFAULT TRUE` |
| `exampleQuery`    | `text`        | Example query for AI routing.                   |                   |
| `journeyDomain`   | `varchar(64)` | Maps to `journey_templates.domain`.             |                   |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |
| `updatedAt`       | `timestamp`   | Last update timestamp.                          | `NOT NULL`, `DEFAULT NOW()` |

### 2.15. Taxonomy User Recents (`taxonomy_user_recents`)

Tracks recently accessed taxonomy categories by users.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `userId`          | `integer`     | Foreign key to `users.id`.                      | `NOT NULL`        |
| `categorySlug`    | `varchar(128)`| Foreign key to `taxonomy_categories.slug`.      | `NOT NULL`        |
| `accessedAt`      | `timestamp`   | Timestamp of last access.                       | `NOT NULL`, `DEFAULT NOW()` |

### 2.16. Organizations (`ckm_organisations`)

Stores information about various organizations, including State Corporations.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `slug`            | `varchar(128)`| URL-friendly unique identifier.                 | `NOT NULL`, `UNIQUE` |
| `name`            | `text`        | Official name of the organization.              | `NOT NULL`        |
| `org_type`        | `varchar(64)` | Type of organization (e.g., government, private). | `NOT NULL`        |
| `verification_status`| `varchar(64)` | Verification status.                            | `NOT NULL`        |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |
| `updatedAt`       | `timestamp`   | Last update timestamp.                          | `NOT NULL`, `DEFAULT NOW()` |

### 2.17. Locations (`ckm_locations`)

Stores information about various locations, including Health Facilities and Schools.

| Field Name        | Data Type     | Description                                     | Constraints       |
| :---------------- | :------------ | :---------------------------------------------- | :---------------- |
| `id`              | `serial`      | Primary key, auto-incrementing.                 | `PRIMARY KEY`     |
| `slug`            | `varchar(128)`| URL-friendly unique identifier.                 | `NOT NULL`, `UNIQUE` |
| `name`            | `text`        | Name of the location.                           | `NOT NULL`        |
| `location_type`   | `varchar(64)` | Type of location (e.g., hospital, school).      | `NOT NULL`        |
| `address_county`  | `varchar(100)`| County where the location is.                   |                   |
| `lat`             | `decimal`     | Latitude.                                       |                   |
| `lng`             | `decimal`     | Longitude.                                      |                   |
| `metadata`        | `json`        | JSON object for additional details.             |                   |
| `createdAt`       | `timestamp`   | Record creation timestamp.                      | `NOT NULL`, `DEFAULT NOW()` |
| `updatedAt`       | `timestamp`   | Last update timestamp.                          | `NOT NULL`, `DEFAULT NOW()` |

## 3. Relationships

The Haki Navigator database employs a relational model to connect various entities, ensuring data consistency and enabling complex queries. Key relationships include:

*   **Users to Household Members:** One-to-many (`users.id` to `household_members.ownerId`). A user can have multiple household members.
*   **Users to Delegations:** One-to-many (`users.id` to `delegations.delegatorId` and `delegations.delegateId`). Users can delegate access to other users.
*   **Journey Templates to Journey Nodes:** One-to-many (`journey_templates.id` to `journey_nodes.templateId`). A journey template consists of multiple nodes.
*   **Users to Active Journeys:** One-to-many (`users.id` to `active_journeys.userId`). A user can have multiple active journeys.
*   **Active Journeys to Journey Templates:** Many-to-one (`active_journeys.templateId` to `journey_templates.id`). An active journey is an instance of a journey template.
*   **Active Journeys to Journey Nodes:** Many-to-one (`active_journeys.currentNodeId` to `journey_nodes.id`). An active journey tracks the current node.
*   **Active Journeys to Action Completions:** One-to-many (`active_journeys.id` to `action_completions.journeyId`). An active journey can have multiple completed actions.
*   **Journey Nodes to Action Completions:** Many-to-one (`journey_nodes.id` to `action_completions.nodeId`). An action completion refers to a specific journey node.
*   **Users to Conversation Messages:** One-to-many (`users.id` to `conversation_messages.userId`). A user can have multiple conversation messages.
*   **Active Journeys to Conversation Messages:** One-to-many (`active_journeys.id` to `conversation_messages.journeyId`). Conversation messages can be part of an active journey.
*   **Users to Feedback:** One-to-many (`users.id` to `feedback.userId`). Users can submit multiple feedback entries.
*   **Active Journeys to Feedback:** One-to-many (`active_journeys.id` to `feedback.journeyId`). Feedback can be related to an active journey.
*   **Journey Nodes to Feedback:** One-to-many (`journey_nodes.id` to `feedback.nodeId`). Feedback can be related to a specific journey node.
*   **Users to Verification Requests:** One-to-many (`users.id` to `verification_requests.requestedBy` and `verification_requests.assignedTo`). Users can request and be assigned verification tasks.
*   **Journey Templates to Verification Requests:** One-to-many (`journey_templates.id` to `verification_requests.templateId`). Verification requests can be for a template.
*   **Journey Nodes to Verification Requests:** One-to-many (`journey_nodes.id` to `verification_requests.nodeId`). Verification requests can be for a specific node.
*   **Taxonomy Categories to Taxonomy Categories:** One-to-many (self-referencing `taxonomy_categories.slug` to `taxonomy_categories.parentSlug`). Creates a hierarchical structure for categories.
*   **Users to Taxonomy User Recents:** One-to-many (`users.id` to `taxonomy_user_recents.userId`). Users have multiple recent category accesses.
*   **Taxonomy Categories to Taxonomy User Recents:** Many-to-one (`taxonomy_user_recents.categorySlug` to `taxonomy_categories.slug`). Recent accesses refer to specific categories.

## 4. Indexing Strategies

Effective indexing is crucial for query performance. The following general strategies are applied:

*   **Primary Keys:** All `id` fields are automatically indexed as primary keys, ensuring fast lookups and uniqueness.
*   **Foreign Keys:** Foreign key columns (e.g., `ownerId`, `templateId`, `userId`) are indexed to optimize join operations and maintain referential integrity.
*   **Unique Constraints:** Columns with `UNIQUE` constraints (e.g., `users.openId`, `journey_templates.slug`, `active_journeys.resumeCode`, `taxonomy_categories.slug`, `ckm_organisations.slug`, `ckm_locations.slug`) are automatically indexed to enforce uniqueness and speed up lookups.
*   **Frequently Queried Columns:** Columns frequently used in `WHERE` clauses, `ORDER BY` clauses, or for filtering data will be considered for additional indexing. Examples include `users.email`, `journey_templates.domain`, `opportunities.type`, `opportunities.county`, `conversation_messages.sessionId`, `feedback.status`, `verification_requests.status`, `institution_county_offices.county`, `emergency_contacts.category`, `taxonomy_categories.jurisdiction`, `taxonomy_categories.parentSlug`, `ckm_organisations.org_type`, `ckm_locations.location_type`, `ckm_locations.address_county`.
*   **JSON Fields:** For `json` fields that are frequently queried (e.g., `journey_templates.situationTriggers`, `journey_nodes.requiredDocuments`, `opportunities.eligibility`, `ckm_locations.metadata`), appropriate JSON indexing strategies (e.g., functional indexes or full-text search indexes if supported by the database version) will be considered to optimize queries on their content.

## 5. Data Integrity Rules

Data integrity is maintained through a combination of database constraints and application-level logic:

*   **Primary Keys:** Ensure uniqueness and non-nullability for each record.
*   **Foreign Keys:** Enforce referential integrity, preventing orphaned records and ensuring that relationships between tables are valid. Actions on delete (e.g., `CASCADE`, `SET NULL`, `RESTRICT`) will be carefully chosen based on business logic.
*   **NOT NULL Constraints:** Applied to essential fields to ensure that critical data is always present.
*   **UNIQUE Constraints:** Guarantee that specific columns or combinations of columns contain only distinct values.
*   **Default Values:** Provide sensible default values for columns where appropriate (e.g., `createdAt`, `updatedAt`, `isActive`, `role`, `jurisdiction`, `verificationTier`, `trafficLevel`, `sortOrder`, `isPinned`, `icon`, `colorToken`).
*   **Application-Level Validation:** Additional complex validation rules that cannot be expressed purely through database constraints are enforced within the application layer (e.g., business logic for journey state transitions, complex eligibility rules for opportunities).

## 6. Master Data Integration Strategy

The Haki Navigator platform integrates large datasets for State Corporations, Health Facilities, and Schools. The strategy for this master data integration is as follows:

*   **Sources:**
    *   **State Corporations:** Compiled from 2024/2025 government listings and leadership lists.
    *   **Health Facilities (KMHFL):** Kenya Master Health Facility List.
    *   **Schools (NEMIS):** National Education Management Information System.
*   **Target Tables:**
    *   State Corporations are mapped to the `ckm_organisations` table.
    *   Health Facilities and Schools are mapped to the `ckm_locations` table.
*   **Data Mapping:**
    *   **`ckm_organisations` (State Corporations):** Key fields include `slug`, `name`, `org_type` (set to 'government'), and `verification_status` (set to 'verified').
    *   **`ckm_locations` (Health Facilities):** Key fields include `location_type` (set to 'hospital'), `address_county`, `lat/lng` for geographic coordinates, and a `metadata` JSON object for facility type, owner, and sub-county details.
    *   **`ckm_locations` (Schools):** Key fields include `location_type` (set to 'school'), `address_county`, `lat/lng`, and a `metadata` JSON object for education level (Primary/Secondary), status (Public/Private), and zone/ward details.
*   **Integration Method:**
    *   **Modular JS Seeds (`scripts/seed-*.mjs`):** Used for automated deployments and initial data population during development and staging environments. These scripts leverage the Drizzle ORM for type-safe data insertion.
    *   **SQL Insert Scripts (`drizzle/seed_*.sql`):** Provided for direct database insertion, especially useful for production environments or when direct SQL access is preferred. These scripts are segmented into chunks (e.g., 1000 records per file for Health Facilities and Schools) to manage transaction size and facilitate easier execution.
*   **Data Refresh and Maintenance:**
    *   The master data is considered relatively static but will require periodic review and updates based on official government releases or changes in source data. A process for re-generating and re-integrating these datasets will be established.
    *   Versioning of master data seeds will be considered to track changes over time.

## 7. Future Considerations

*   **Auditing:** Implement comprehensive auditing for sensitive data changes.
*   **Sharding/Partitioning:** As data volume grows, explore sharding or partitioning strategies for large tables like `ckm_locations` or `conversation_messages`.
*   **Caching:** Introduce caching layers (e.g., Redis) for frequently accessed static data or query results to reduce database load.
*   **Full-Text Search:** Enhance search capabilities for `text` fields using dedicated full-text search engines (e.g., Elasticsearch, built-in MySQL/MariaDB full-text search).
*   **Data Archiving:** Define policies for archiving old or inactive data to maintain optimal database performance.

## 8. Conclusion

This Database Architecture Constitution provides a clear overview of the Haki Navigator database design, its underlying principles, and the strategy for managing its critical data assets. Adherence to these guidelines will ensure a robust, scalable, and maintainable data infrastructure for the platform.
