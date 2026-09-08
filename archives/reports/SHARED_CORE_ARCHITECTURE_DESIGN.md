# Haki Navigator: Shared Core Architecture Design

## Executive Summary

This document outlines the design for the Shared Core Architecture of Haki Navigator, a critical step towards unifying the platform across diverse devices and operating systems. The Shared Core will encapsulate all platform-agnostic business logic, domain models, and essential services, ensuring a single source of truth and consistent behavior across Web, PWA, Android, iOS, and Desktop applications.

## 1. Core Principles of the Shared Core

As per the primary objective, the Shared Core will strictly adhere to the following principles:

*   **One Source of Truth:** All canonical data models and business rules reside here.
*   **One Business Logic Layer:** All core application logic is implemented once.
*   **One Workflow Engine:** The citizen journey and institutional workflows are managed centrally.
*   **One Authentication System:** Abstracted authentication mechanisms.
*   **One Search Engine:** Unified search capabilities.
*   **One AI Engine:** Centralized AI orchestration.
*   **One Notification Engine:** Consistent notification delivery.
*   **One Permission System:** Granular access control.
*   **One API Layer:** All client-server communication via a single, well-defined API.
*   **One Database Schema:** Canonical data storage definition.
*   **One Knowledge Model:** Unified representation of institutional knowledge.

## 2. Existing Shared Core Components & Their Role

Based on the Cross-Platform Audit, the following existing components form the foundation of the Shared Core:

### 2.1 `shared/` Directory (Domain Models & Business Logic)

This directory already serves as the primary repository for platform-agnostic domain models, types, and core business logic. It will be the heart of the Shared Core.

*   **Components:**
    *   `_core/errors.ts`: Centralized error handling definitions.
    *   `ckm.ts`: Core Knowledge Model definitions.
    *   `const.ts`: Shared constants.
    *   `governance.ts`: Governance-related types and logic.
    *   `ops.ts`: Operational types.
    *   `pcp.ts`: Platform Control Plane types (feature flags, config, etc.).
    *   `types.ts`: General shared types.
    *   `udre.ts`: User Data Rights Engine types.
    *   `acp.ts`, `ckp.ts`, `clcf.ts`, `clcfDigitalTwin.ts`, `clcfKnowledgeGraph.ts`, `clcfPir.ts`, `guidanceModel.ts`, `humanIntent.ts`, `humanNavigation.ts`, `interactionCapabilities.ts`, `journeyArchitecture.ts`, `navigationEngine.ts`, `navigationUtility.ts`, `pel.ts`, `pelVerification.ts`, `personalWorkspace.ts`, `preventive.ts`, `psa.ts`, `resolutions.ts`, `searchExperience.ts`, `situations.ts`, `taxonomyData.ts`, `upr.ts`, `uprPir.ts`, `userArchetypes.ts`, `voiceNavigation.ts`: Various domain-specific models and types that define the Haki Navigator's core business logic and data structures.

### 2.2 `client/src/lib/` Directory (Client-Side Utilities)

This directory contains client-side utilities and configurations that are largely independent of specific UI frameworks and can be integrated into the Shared Core.

*   **Components:**
    *   `i18n.ts`: Internationalization utilities.
    *   `trpc.ts`: tRPC client setup, abstracting API calls.
    *   `utils.ts`: General utility functions (e.g., `cn` for Tailwind class merging).
    *   `categoryFilterMetadata.ts`: Metadata for category filtering.
    *   `ecosystemIntelligence.ts`: Logic related to ecosystem intelligence.

### 2.3 `server/_core/` Directory (Server-Side Core Logic)

The server-side core logic, including tRPC router definitions and database interactions, forms another crucial part of the shared business logic, accessible via the API layer.

*   **Components:**
    *   `context.ts`: tRPC context definition.
    *   `db.ts`: Database connection and Drizzle ORM setup.
    *   `index.ts`: Main server entry point.
    *   `trpc.ts`: tRPC router initialization.

## 3. Proposed Shared Core Architecture

### 3.1 Platform Abstraction Layer (PAL)

To effectively abstract platform-specific APIs and ensure a consistent interface across all target environments, a **Platform Abstraction Layer (PAL)** will be introduced. This layer will serve as a crucial intermediary, providing a unified API for functionalities that vary significantly between web, mobile, and desktop platforms.

**Design Principles:**

*   **Interface-Driven:** The PAL will define clear TypeScript interfaces for each abstracted capability, ensuring that all platform-specific implementations adhere to a common contract.
*   **Dependency Injection:** Platform-specific implementations will be injected at runtime, allowing the Shared Core to remain agnostic to the underlying environment.
*   **Minimal Surface Area:** Only functionalities that genuinely differ across platforms will be abstracted, minimizing overhead.

**Key Modules and Responsibilities:**

*   **`platform-api/navigation.ts`:** This module will abstract all navigation-related operations. Instead of direct `window.location` manipulation or `wouter` calls, the Shared Core will interact with this module.
    *   **Functions:** `navigate(path: string, options?: NavigationOptions)`, `goBack()`, `openExternalUrl(url: string)`, `getQueryParams(): Record<string, string>`.
    *   **Web Implementation:** Will wrap `wouter`'s `useLocation` and `navigate` functions, and `window.location` for external URLs.
    *   **Native Implementation (Conceptual):** Will integrate with React Navigation (for mobile) or Electron's `shell` module (for desktop) for internal and external navigation respectively.
*   **`platform-api/storage.ts`:** This module will provide a unified interface for persistent data storage, replacing direct `localStorage` and `sessionStorage` calls.
    *   **Functions:** `getItem(key: string): Promise<string | null>`, `setItem(key: string, value: string): Promise<void>`, `removeItem(key: string): Promise<void>`.
    *   **Web Implementation:** Will use `localStorage` and `sessionStorage`.
    *   **Native Implementation (Conceptual):** Will utilize `AsyncStorage` (React Native) or `electron-store` (Electron).
*   **`platform-api/device.ts`:** This module will abstract various device-specific capabilities, including clipboard access, sharing, and network status detection.
    *   **Functions:** `copyToClipboard(text: string): Promise<void>`, `share(options: ShareOptions): Promise<void>`, `getNetworkStatus(): 'online' | 'offline'`, `openUrl(url: string): Promise<void>`.
    *   **Web Implementation:** Will wrap `navigator.clipboard`, `navigator.share`, and `navigator.onLine`.
    *   **Native Implementation (Conceptual):** Will use React Native's `Clipboard` and `Share` APIs, and NetInfo for network status. For desktop, Electron's `clipboard` and `shell` modules.

This PAL will ensure that the business logic within the Shared Core remains clean, testable, and entirely decoupled from the underlying platform, significantly enhancing portability.

### 3.2 Unified API Layer (tRPC)

The existing tRPC (TypeScript Remote Procedure Call) setup is a cornerstone of the Haki Navigator's backend-for-frontend architecture. It will be solidified as the **sole API layer** for all client-server communication across every platform. This approach inherently provides end-to-end type safety, ensuring that data contracts between the client and server are always consistent and validated at compile time.

**Design Principles:**

*   **End-to-End Type Safety:** Leverage tRPC's capabilities to ensure that all API requests and responses are fully type-safe, reducing runtime errors and improving developer experience.
*   **Single API Gateway:** All data fetching, mutations, and subscriptions will be exposed exclusively through tRPC procedures, eliminating the need for separate REST or GraphQL endpoints.
*   **Performance & Caching:** Implement robust caching strategies at both the client (using `@tanstack/react-query`) and server layers to optimize data retrieval and reduce network overhead.

**Enhancements and Responsibilities:**

*   **Comprehensive Data Exposure:** Ensure that all data required by any platform (Web, Mobile, Desktop) is exposed through well-defined tRPC procedures. This includes data for core features like the Business Directory, CIPE Hub, Knowledge Base, and user-specific data.
*   **Optimized Queries:** Continuously review and optimize database queries within tRPC procedures to minimize latency and resource consumption.
*   **Error Handling:** Standardize error handling within tRPC, providing clear and actionable error messages to the client.
*   **Authentication & Authorization:** Integrate tRPC with the authentication module (discussed below) to enforce granular access control for all API endpoints.
*   **Data Transformation:** Implement necessary data transformations within the tRPC layer to provide clients with data in the most consumable format, reducing client-side processing.

### 3.3 Centralized State Management

Effective state management is paramount for a cross-platform application to ensure data consistency, responsiveness, and a seamless user experience across all devices. The Shared Core will adopt a **Centralized, Platform-Agnostic State Management System** that decouples state logic from UI components and integrates seamlessly with the Platform Abstraction Layer (PAL) for persistence.

**Design Principles:**

*   **Single Source of Truth:** All application-wide state will be managed in a centralized store, preventing data fragmentation and inconsistencies.
*   **Platform Agnostic:** The state management logic itself will not depend on any specific platform API, making it reusable across web, mobile, and desktop.
*   **Predictable State Changes:** State mutations will follow clear patterns, making the application easier to debug and maintain.
*   **Performance Optimized:** The chosen solution will prioritize efficient updates and re-renders, minimizing performance overhead.

**Proposed Solution:**

*   **State Management Library:** A lightweight and performant state management library such as **Zustand** or **Jotai** is recommended. These libraries offer a hook-based API that integrates well with React (and by extension, React Native) and provides excellent developer experience.
    *   **Rationale:** Both Zustand and Jotai are known for their simplicity, minimal boilerplate, and excellent performance, making them ideal for a cross-platform context where bundle size and rendering efficiency are critical.
*   **Persistence Integration:** The state management solution will integrate with the `platform-api/storage.ts` module from the PAL for persisting global state. This will allow user preferences, session data, and cached content to be saved and rehydrated using platform-appropriate secure storage mechanisms.
    *   **Mechanism:** Custom middleware or plugins will be developed for the chosen state management library to interact with the PAL's storage interface (`getItem`, `setItem`, `removeItem`). This ensures that web applications use `localStorage`/`sessionStorage`, while native applications can use `AsyncStorage` (React Native) or `electron-store` (Electron) without modifying the core state logic.
*   **Global Contexts:** Existing React Contexts like `ThemeContext`, `UserPlatformContext`, and `NotificationContext` will be refactored to leverage this centralized state management system. This will consolidate global state logic and reduce the number of independent context providers.

**Benefits:**

*   **Consistency:** Ensures that the application state behaves identically across all platforms.
*   **Maintainability:** Centralizes state logic, making it easier to understand, test, and debug.
*   **Scalability:** Supports the growth of the application by providing a robust and efficient way to manage complex state.
*   **Offline Resilience:** Enables seamless state persistence and rehydration, crucial for offline-first experiences.

### 3.4 Workflow & Journey Engine

The Haki Navigator's core value proposition lies in its ability to guide citizens through complex institutional workflows and journeys. This **Workflow & Journey Engine** is a critical component of the Shared Core, ensuring that the logic for navigating these processes is consistent and robust across all platforms.

**Design Principles:**

*   **Data-Driven Workflows:** All workflows will be defined as data (e.g., CKMWorkflow), allowing for dynamic updates and personalization without requiring code changes.
*   **Platform-Agnostic Execution:** The engine will execute workflow logic independently of the UI, enabling consistent behavior on web, mobile, and desktop.
*   **Extensible:** The engine should be designed to easily incorporate new types of steps, actions, and integrations as the platform evolves.

**Components and Responsibilities:**

*   **`shared/ckm.ts`:** This file already defines the `CKMWorkflow` and `CKMWorkflowStep` types, which are the canonical data structures for workflows. This will remain the core definition.
*   **`shared/journeyArchitecture.ts`:** This module will house the core logic for managing citizen journeys, including progress tracking, step validation, and state transitions. It will consume the `CKMWorkflow` definitions.
*   **Workflow Execution Logic:** The logic currently embedded in `client/src/components/WorkflowRenderer.tsx` (e.g., `StepCard`'s state management, `onMarkComplete` functionality) will be extracted and moved into the `shared/journeyArchitecture.ts` module or a dedicated `shared/workflowEngine.ts` module. This ensures that the core logic for executing a workflow step is centralized and reusable.
*   **Integration with PAL:** The workflow engine will interact with the PAL for actions that require platform-specific capabilities, such as opening external URLs (`platform-api/navigation.ts`) or persisting step completion (`platform-api/storage.ts`).

**Benefits:**

*   **Consistency:** Guarantees that all citizens experience the same, verified workflow logic regardless of their device.
*   **Maintainability:** Centralizes workflow logic, simplifying updates and bug fixes.
*   **Scalability:** Supports the creation and management of an ever-growing library of citizen journeys and institutional workflows.
*   **Offline Capability:** Enables caching of workflow definitions and progress, supporting offline journey execution.

### 3.5 Authentication Module

Authentication is a critical cross-cutting concern that requires a robust and adaptive solution for a unified DPI platform. The Shared Core will incorporate an **Adaptive Authentication Module** that abstracts the underlying authentication mechanisms, providing a consistent API for all platforms while leveraging platform-specific capabilities for security and user experience.

**Design Principles:**

*   **Platform-Agnostic API:** The module will expose a unified API for login, logout, session management, and user information retrieval, independent of the authentication provider or platform.
*   **Secure Token Management:** Authentication tokens will be stored securely using platform-appropriate mechanisms.
*   **Adaptive Flows:** The module will support different authentication flows (e.g., web redirects, native OAuth, biometric) based on the current platform.
*   **Centralized Authorization:** Integration with the permission system (part of the Shared Core) to enforce granular access control.

**Components and Responsibilities:**

*   **`shared/auth.ts`:** This module will define the core interfaces and functions for authentication, including:
    *   `login(credentials: any, platformOptions?: any): Promise<UserSession>`
    *   `logout(): Promise<void>`
    *   `getAuthStatus(): Promise<AuthStatus>`
    *   `getUserSession(): Promise<UserSession | null>`
*   **Platform-Specific Implementations:**
    *   **Web:** Will wrap the existing server-side authentication (`server/_core/auth.ts`) and leverage the PAL for `window.location.href` redirects and cookie management.
    *   **Mobile (Conceptual):** Will integrate with native OAuth libraries (e.g., `react-native-app-auth`) for secure authentication flows and `react-native-keychain` for secure token storage.
    *   **Desktop (Conceptual):** Will use Electron's `session` and `keytar` modules for secure token storage and potentially integrate with system-level authentication providers.
*   **Integration with tRPC:** The authentication module will seamlessly integrate with the tRPC API layer to ensure that all protected endpoints are secured and user context is correctly passed.
*   **UserPlatformContext Refactoring:** The `client/src/contexts/UserPlatformContext.tsx` will be refactored to consume this adaptive authentication module, ensuring that the global user state is derived from the unified authentication source.

**Benefits:**

*   **Enhanced Security:** Utilizes platform-native secure storage for tokens, reducing vulnerabilities.
*   **Improved User Experience:** Provides adaptive login flows that feel native to each device, including biometric options.
*   **Consistency:** Ensures a single, reliable source for authentication status and user identity across the entire platform.
*   **Simplified Development:** Developers interact with a single authentication API, abstracting away platform complexities.

*   **Design:** A `shared/auth.ts` module providing functions for login, logout, and session management, leveraging the PAL for secure token storage and platform-specific UI redirects.

## 4. Implementation Strategy

The transition to a unified Shared Core will be an iterative process, focusing on incremental changes to minimize disruption and ensure continuous functionality. The following phased approach is recommended:

### 4.1 Phase 1: Shared Core Refinement & PAL Development

*   **Action:** Conduct a thorough review of the existing `shared/` directory to ensure all modules are truly platform-agnostic. Extract any web-specific logic or assumptions. Simultaneously, define the TypeScript interfaces for the Platform Abstraction Layer (PAL) and implement the initial web-specific concrete implementations for `platform-api/navigation.ts`, `platform-api/storage.ts`, and `platform-api/device.ts`.
*   **Deliverable:** Refined `shared/` modules, PAL interfaces, and web-specific PAL implementations.

### 4.2 Phase 2: Centralized State & Authentication Integration

*   **Action:** Introduce the chosen state management library (e.g., Zustand/Jotai) and refactor existing global contexts (`ThemeContext`, `UserPlatformContext`, `NotificationContext`) to use this centralized store. Integrate the state persistence mechanism with the `platform-api/storage.ts` module. Develop the `shared/auth.ts` module and integrate it with the PAL for login/logout flows and secure token storage.
*   **Deliverable:** Centralized state store, refactored global contexts, and adaptive authentication module.

### 4.3 Phase 3: Client-Side Abstraction & Cleanup

*   **Action:** Systematically modify client-side components and pages to consume the newly developed PAL and centralized state. This involves replacing direct `window`/`document` calls, `localStorage`/`sessionStorage` usage, and `wouter` navigation with their PAL equivalents. Remove any remaining web-only assumptions identified in the Cross-Platform Audit.
*   **Deliverable:** Client-side codebase updated to use PAL and centralized state, reducing platform-specific dependencies.

### 4.4 Phase 4: Workflow Engine Centralization

*   **Action:** Extract the workflow execution logic from `client/src/components/WorkflowRenderer.tsx` and move it into a dedicated `shared/workflowEngine.ts` module. Ensure this engine interacts with the PAL for any platform-specific actions (e.g., opening external links, marking steps complete with persistence).
*   **Deliverable:** Centralized workflow engine, making journey execution logic reusable across platforms.

### 4.5 Phase 5: Comprehensive Testing & Validation

*   **Action:** Develop and execute a comprehensive suite of unit, integration, and end-to-end tests for the Shared Core. Verify that all business logic, state management, authentication, and workflow execution behave consistently and correctly across simulated web, mobile, and desktop environments.
*   **Deliverable:** Fully tested and validated Shared Core.

## 5. Deliverables

Upon completion of Phase 2, the following deliverables will be produced:

*   **Shared Core Architecture Blueprint:** This comprehensive document, detailing the design principles, existing components, proposed architecture, and implementation strategy for the Haki Navigator Shared Core.
*   **Platform Abstraction Layer (PAL) Specification:** A detailed document outlining the interfaces and concrete implementations for platform-agnostic functionalities (navigation, storage, device capabilities).
*   **Unified API Specification:** Comprehensive documentation of all tRPC endpoints, including input/output schemas, authentication requirements, and error handling.
*   **Centralized State Management Plan:** A detailed strategy document for implementing the centralized state management solution, including library selection, persistence integration, and refactoring of existing global contexts.
*   **Workflow & Journey Engine Specification:** Documentation of the extracted and centralized workflow execution logic, including its interaction with the PAL.
*   **Adaptive Authentication Module Specification:** A detailed design for the adaptive authentication module, covering its API, platform-specific implementations, and secure token management.
