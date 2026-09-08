# Haki Navigator: Offline-First Architecture Plan

## Executive Summary

This document outlines the Offline-First Architecture Plan for the Haki Navigator platform. Recognizing that consistent internet connectivity is not guaranteed for all citizens, this plan details the strategies, technologies, and implementation steps required to ensure the application remains functional, reliable, and useful even in low-connectivity or completely offline environments. This is a critical requirement for a true Digital Public Infrastructure (DPI).

## 1. Core Principles of Offline-First Design

*   **Local Data First:** The application should always attempt to read from and write to a local data store first, syncing with the remote server asynchronously.
*   **Graceful Degradation:** Features that strictly require a live connection should degrade gracefully, providing clear feedback to the user rather than failing silently or crashing.
*   **Optimistic UI Updates:** User interactions should immediately reflect in the UI, assuming the eventual success of background synchronization.
*   **Conflict Resolution:** Robust mechanisms must be in place to handle data conflicts that arise when multiple clients modify the same data while offline.
*   **Transparent Sync Status:** Users should always be aware of their connection status and the synchronization state of their data.

## 2. Current State Assessment

The Haki Navigator, in its current iteration, primarily operates as an online-first web application. While it leverages modern web technologies, its offline capabilities are nascent and largely simulated.

### 2.1 Web Application Dependencies

*   **Live API Calls:** The application relies heavily on real-time API calls to the backend via tRPC for data retrieval and submission. This design inherently assumes a persistent and stable internet connection.
*   **In-Memory Caching:** Some data is temporarily cached in memory, notably through `react-query`, which provides a degree of data persistence for short periods or during brief network interruptions. However, this is not a robust solution for prolonged offline use.
*   **No Persistent Local Database:** There is currently no dedicated, persistent local database implemented on the client-side (browser) to store application data for offline access. This means that once the network connection is lost, most dynamic content and interactive features become unavailable.

### 2.2 Offline Packs (Simulated Functionality)

*   **`OfflinePacks.tsx`:** The `client/src/pages/OfflinePacks.tsx` page exists within the application. However, its current implementation is a placeholder or simulation of offline capabilities. It does not actively download, store, or manage data for true offline consumption.
*   **Limited Scope:** The concept of "Offline Packs" suggests an intention to allow users to download specific bundles of content (e.g., knowledge articles, journey templates) for offline use. This feature is currently not functional in an offline context.

### 2.3 Data Model Discrepancy

*   **Server-Side Drizzle ORM:** The backend utilizes Drizzle ORM with a PostgreSQL database, providing a well-defined and type-safe schema. This server-side schema is robust and comprehensive.
*   **Client-Side Adaptation Required:** For an offline-first approach, this server-side data model needs to be effectively mirrored or adapted for client-side storage. This involves defining a client-side schema that can store and manage data locally, ensuring compatibility and efficient synchronization with the remote Drizzle schema.

## 3. Proposed Architecture

### 3.1 Client-Side Storage

To transition Haki Navigator to a truly offline-first platform, a robust and performant client-side data storage solution is paramount. This local database will serve as the primary source of truth for the application, enabling immediate data access and UI responsiveness regardless of network availability.

**Platform-Specific Considerations:**

*   **Web/PWA (Browser):** For web and Progressive Web Applications, **IndexedDB** is the foundational technology for persistent, structured data storage directly within the browser. It offers significant storage capacity and transactional capabilities. Libraries such as `idb` (a lightweight wrapper) or higher-level, reactive abstractions like `RxDB` or `WatermelonDB` can simplify interaction with IndexedDB.
*   **Native Mobile (React Native - iOS/Android):** On native mobile platforms, **SQLite** is the industry standard for embedded relational databases. It provides robust, high-performance local storage. Libraries like `react-native-sqlite-storage` offer direct access to SQLite. Alternatively, more advanced ORMs like `WatermelonDB` are built on top of SQLite for React Native.
*   **Desktop (Electron):** For desktop applications built with Electron, **SQLite** remains an excellent choice for local data persistence, offering reliability and performance. Node.js-based SQLite drivers can be used directly, or solutions like `WatermelonDB` can integrate seamlessly.

**Recommendation: Cross-Platform Client-Side Database**

Given Haki Navigator's ambition to be a unified cross-platform DPI, the selection of a client-side database that can operate consistently across Web, PWA, Native Mobile, and Desktop is critical. We recommend evaluating **WatermelonDB** or **RxDB** for this role:

*   **WatermelonDB:**
    *   **Strengths:** Built for performance on React Native (using SQLite) and supports web (using IndexedDB). It is highly optimized for large datasets and complex queries, offering a "lazy" approach to data loading that ensures UI responsiveness. It provides a reactive API, making it easy to integrate with React components.
    *   **Suitability:** Excellent for applications with significant local data requirements and a strong emphasis on performance and responsiveness, aligning with Haki Navigator's data-intensive nature.
*   **RxDB:**
    *   **Strengths:** A NoSQL database for JavaScript applications, supporting IndexedDB, WebSQL, and adapters for SQLite (via Cordova/Capacitor). It is fully reactive, providing real-time data synchronization and powerful query capabilities. RxDB has built-in replication features, which are crucial for offline-first synchronization.
    *   **Suitability:** Ideal for applications requiring real-time data updates, complex data synchronization, and flexible schema management. Its replication capabilities are a strong advantage for an offline-first DPI.

Both options offer robust solutions for managing local data, providing reactive interfaces, and supporting the cross-platform vision. A detailed proof-of-concept and performance benchmarking will be required to make the final selection.

### 3.2 Synchronization Engine

A robust synchronization engine is the heart of any offline-first application. It is responsible for orchestrating the seamless flow of data between the client-side local database and the remote server database, ensuring data consistency and availability.

**Key Components and Strategies:**

*   **Background Synchronization:**
    *   **PWA (Web):** Leverage **Service Workers** and the Background Sync API to enable data synchronization even when the web application is closed or in the background. This ensures that local changes are pushed to the server and remote updates are pulled down when connectivity is restored.
    *   **Native Mobile (iOS/Android):** Utilize platform-specific background task APIs (e.g., iOS Background Fetch, Android WorkManager) to perform data synchronization without requiring the app to be actively open. This is crucial for maintaining up-to-date data and delivering timely notifications.
*   **Synchronization Protocol:** A well-defined protocol is essential for efficient and reliable data exchange.
    *   **Delta Sync:** Instead of transferring entire datasets, the engine should implement a delta synchronization mechanism. This involves tracking changes (inserts, updates, deletes) on both the client and server since the last successful sync and exchanging only these deltas. This minimizes network usage and improves sync speed.
    *   **Version Tracking:** Each data record should have a version identifier (e.g., a timestamp, a hash, or a sequential counter) to facilitate conflict detection and resolution.
*   **Conflict Resolution Strategy:** Data conflicts inevitably arise when the same record is modified independently on the client and server while offline. A clear strategy is required:
    *   **Last Write Wins (LWW):** The simplest strategy, where the most recent change (based on timestamp) overrides older changes. This is suitable for non-critical data where some data loss is acceptable.
    *   **Server Authoritative:** The server's version of the data always takes precedence. Client changes are discarded if a conflict occurs. This is suitable for highly sensitive data where server integrity is paramount.
    *   **Client Authoritative:** The client's version of the data always takes precedence. Server changes are overwritten. This is generally less common for critical systems.
    *   **Merge Resolution:** For more complex data structures, a merge strategy can attempt to combine changes from both client and server. This requires sophisticated logic to identify and merge divergent changes.
    *   **Manual Resolution:** For critical conflicts, the system might flag the conflict and prompt the user to manually resolve it.
*   **Change Data Capture (CDC):** Implement CDC mechanisms on both the client and server to efficiently track changes. On the client, this could involve intercepting database writes. On the server, database triggers or logical replication can be used.

**Recommendation:** Implement a **Server Authoritative Delta Sync** with a clear versioning scheme for most data, and explore **Manual Resolution** for highly critical data where user input is essential. The synchronization engine should be part of the Shared Core Architecture, providing a unified API for data sync operations across all platforms.

### 3.3 API Layer Adaptation

The existing tRPC (TypeScript Remote Procedure Call) layer is a core component of Haki Navigator's data flow. To support an offline-first architecture, this layer needs strategic adaptation to interact seamlessly with both local and remote data sources.

**Key Adaptations:**

*   **Local Resolvers / Data Access Layer:**
    *   Instead of directly invoking remote tRPC procedures for every data request, client-side tRPC queries and mutations will first interact with the local client-side database (e.g., WatermelonDB or RxDB).
    *   A new client-side data access layer will be introduced, which will act as an intermediary, intercepting tRPC calls. This layer will decide whether to fulfill the request from the local database, queue it for synchronization, or, if absolutely necessary, directly call the remote server.
    *   This approach ensures that the UI remains responsive by always attempting to serve data from the fastest available source (local).
*   **Dedicated Sync Endpoints (tRPC):**
    *   The server-side tRPC router will be extended with dedicated procedures specifically designed for handling synchronization requests from offline clients.
    *   These sync endpoints will be responsible for:
        *   **Receiving Client Deltas:** Accepting batches of changes (inserts, updates, deletes) from the client's local database.
        *   **Applying Changes:** Applying these client-side changes to the authoritative server database, adhering to the defined conflict resolution strategy.
        *   **Sending Server Deltas:** Providing the client with a batch of changes that have occurred on the server since the client's last successful sync.
        *   **Authentication & Authorization:** Ensuring that sync requests are properly authenticated and authorized, respecting Row Level Security (RLS) policies.
*   **Optimistic UI Integration:**
    *   The tRPC client will be configured to support optimistic updates. When a mutation is performed locally, the UI will immediately reflect the expected outcome, providing instant feedback to the user.
    *   If the subsequent background synchronization fails or results in a conflict, the UI will be updated to reflect the actual state, and the user will be notified.

**Benefits of this Adaptation:**

*   **Decoupling:** The UI becomes largely decoupled from immediate network availability.
*   **Performance:** Reduced perceived latency due to local data access.
*   **Consistency:** Ensures that the same data access patterns and validation logic can be applied to both local and remote operations.

## 4. Implementation Strategy

### 4.1 Phase 1: Foundation & Local Storage

This initial phase focuses on establishing the core client-side data persistence layer.

*   **Action:**
    1.  **Client-Side Database Selection:** Finalize the selection between WatermelonDB and RxDB based on a detailed proof-of-concept (PoC) and performance benchmarking, considering factors like ease of integration with React/tRPC, data modeling flexibility, and synchronization capabilities.
    2.  **Integration:** Integrate the chosen client-side database into the Haki Navigator frontend project.
    3.  **Schema Definition:** Define the client-side schema. This schema will be a subset or a direct mirror of the essential server-side Drizzle ORM schema, focusing on data required for offline functionality. Ensure type safety by generating TypeScript types from this client-side schema.
    4.  **Local Data Access Layer:** Implement a basic data access layer (DAL) that allows the application to perform Create, Read, Update, and Delete (CRUD) operations directly against the local database.
    5.  **Initial Data Seeding:** Develop mechanisms to initially seed the local database with essential public data (e.g., knowledge base articles, public business listings) upon first application launch or installation.
*   **Deliverable:** Integrated client-side database, defined client-side schema, basic local CRUD operations, and initial data seeding mechanism.

### 4.2 Phase 2: Synchronization & Conflict Resolution

This phase focuses on building the engine that keeps the local and remote databases in sync.

*   **Action:**
    1.  **Synchronization Engine Logic:** Develop the core synchronization logic on the client. This includes tracking local changes (deltas), managing sync state (e.g., last sync timestamp), and handling network connectivity events.
    2.  **Background Tasks:** Implement background synchronization mechanisms using Service Workers for PWAs and platform-specific background task APIs for native mobile applications.
    3.  **tRPC Sync Endpoints:** Create dedicated tRPC endpoints on the server to handle sync requests (pushing client deltas, pulling server deltas).
    4.  **Conflict Resolution Implementation:** Implement the chosen conflict resolution strategy (e.g., Server Authoritative Delta Sync) on the server. Ensure that conflicts are logged and, if necessary, flagged for manual resolution.
    5.  **Change Data Capture (CDC):** Implement CDC mechanisms on the server to efficiently track changes and generate server deltas for clients.
*   **Deliverable:** Functional synchronization engine, background sync capabilities, tRPC sync endpoints, and implemented conflict resolution strategy.

### 4.3 Phase 3: Feature Integration

This phase involves refactoring existing application features to leverage the newly established local storage and synchronization capabilities.

*   **Action:**
    1.  **Core Feature Refactoring:** Identify and refactor critical user-facing features (e.g., Journey Orchestration, Knowledge Base, Business Directory, CIPE Hub) to primarily interact with the client-side local database. This involves updating data fetching logic to query the local store first and queuing mutations for background synchronization.
    2.  **Offline Packs Implementation:** Fully implement the "Offline Packs" feature. This will allow users to explicitly select and download specific datasets (e.g., a set of legal documents, a particular journey template, or a subset of the business directory) for guaranteed offline access. This involves:
        *   **UI for Pack Management:** Developing a user interface within `OfflinePacks.tsx` for users to browse, select, download, and manage their offline content.
        *   **Data Packaging:** Creating server-side logic to package requested data into bundles suitable for client-side download.
        *   **Client-Side Storage & Indexing:** Storing these downloaded packs efficiently in the local database and ensuring they are indexed for quick retrieval.
    3.  **Read-Only Offline Mode:** Ensure that all essential information and previously accessed data are available in a read-only mode when offline, providing a functional experience even without active synchronization.
*   **Deliverable:** Refactored core features utilizing local data, fully functional "Offline Packs" feature, and a demonstrable read-only offline experience.

### 4.4 Phase 4: UI/UX Enhancements

This final phase focuses on communicating the offline state and synchronization status clearly to the user, ensuring a transparent and predictable experience.

*   **Action:**
    1.  **Connection Status Indicators:** Implement clear, non-intrusive visual indicators throughout the application to show the current network connection status (e.g., online, offline, connecting). This could be a persistent icon in the header or a subtle banner.
    2.  **Synchronization Feedback:** Provide user feedback on synchronization progress. This includes indicating when data is actively syncing, when a sync has completed successfully, and, crucially, when a sync has failed or encountered a conflict.
    3.  **Optimistic UI Refinement:** Ensure that optimistic UI updates are implemented consistently across all interactive features. When a user performs an action (e.g., submitting a form, updating a profile) while offline, the UI should immediately reflect the change, and the action should be queued for later synchronization.
    4.  **Error Handling & Recovery:** Design clear error messages and recovery flows for situations where synchronization fails persistently or when manual conflict resolution is required.
    5.  **Offline State Design:** Review and refine the design of all pages and components to ensure they look and behave appropriately when data is unavailable or when the application is in a read-only offline state.
*   **Deliverable:** Comprehensive UI/UX enhancements for offline awareness, consistent optimistic UI updates, and robust error handling for synchronization issues.

## 5. Deliverables

Upon completion of Phase 6, the following deliverables will be produced:

*   **Offline-First Architecture Plan:** This comprehensive document, detailing the principles, current state assessment, proposed architecture (client-side storage, synchronization engine, API adaptation), and implementation strategy for Haki Navigator.
*   **Client-Side Database Integration:** A fully integrated and functional client-side database (e.g., WatermelonDB or RxDB) within the frontend application, capable of persistent local data storage.
*   **Client-Side Database Schema:** A well-defined and type-safe schema for the client-side database, mirroring essential parts of the server-side Drizzle ORM schema.
*   **Synchronization Engine Implementation:** A functional synchronization engine on the client, capable of tracking local changes, managing sync state, and interacting with background sync mechanisms (Service Workers for PWA, platform-specific APIs for native).
*   **tRPC Sync Endpoints:** Dedicated tRPC endpoints on the server for handling client-side delta synchronization, including receiving client changes and sending server updates.
*   **Conflict Resolution Strategy Implementation:** The chosen conflict resolution strategy (e.g., Server Authoritative Delta Sync) implemented on the server, with mechanisms for logging conflicts and, if necessary, flagging for manual resolution.
*   **Refactored Core Features:** Key user-facing features (e.g., Journey Orchestration, Knowledge Base) refactored to primarily interact with the local database, demonstrating offline functionality.
*   **Functional Offline Packs Feature:** A fully implemented "Offline Packs" feature, allowing users to explicitly download and manage specific datasets for offline access, complete with UI for management.
*   **UI/UX Enhancements for Offline Awareness:** Clear visual indicators for network connection status, synchronization progress, and error handling, ensuring a transparent user experience.
*   **Proof of Concept (PoC) Demonstrations:** Demonstrable proof-of-concept implementations of core features functioning completely offline, showcasing local data access and background synchronization.
