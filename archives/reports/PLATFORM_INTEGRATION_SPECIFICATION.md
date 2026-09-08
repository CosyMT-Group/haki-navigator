# Haki Navigator: Platform Integration Specification

## Executive Summary

This document provides a comprehensive Platform Integration Specification for the Haki Navigator platform. As a cross-platform Digital Public Infrastructure (DPI), Haki Navigator must seamlessly interact with device hardware and native operating system capabilities—such as cameras, GPS, push notifications, biometric authentication, and file system storage—across Web, PWA, Android, iOS, and Desktop environments. This specification details the architecture, abstractions, and implementation strategies required to achieve uniform hardware integration.

## 1. Core Principles of Platform Integration

*   **Abstraction via PAL:** All hardware and native OS APIs must be accessed through the Platform Abstraction Layer (PAL) to decouple business logic from platform-specific SDKs.
*   **Graceful Degradation & Progressive Enhancement:** If a device lacks a specific hardware capability (e.g., GPS or camera), the application must gracefully degrade (e.g., fallback to manual address input or file upload) rather than fail.
*   **Explicit Permission Management:** Request hardware permissions contextually and transparently, explaining to the user *why* access is required before triggering native prompts.
*   **Security & Privacy Compliance:** Ensure biometric data, location coordinates, and captured media are handled in strict compliance with data protection laws (e.g., Kenya Data Protection Act).

## 2. Target Hardware & OS Capabilities

| Capability | Web / PWA | Android / iOS (Native) | Desktop (Electron) | Primary Use Case in Haki Navigator |
| :--- | :--- | :--- | :--- | :--- |
| **Camera & Image Capture** | HTML5 `getUserMedia` / `<input type="file">` | Native Camera API / Expo Camera | Native Desktop Camera / File Picker | Document scanning, evidence capture for legal/citizen reports, profile pictures. |
| **Geolocation (GPS)** | HTML5 Geolocation API | Native Location Services (Fused Location / CoreLocation) | IP/Network Geolocation or Manual Input | Finding nearest optimal government branches, health facilities (KMHFL), or courts. |
| **Push Notifications** | Web Push API + Service Workers | Firebase Cloud Messaging (FCM) / APNs | Native Desktop Notifications | Alerts on consultation deadlines, status updates on citizen journeys, notice board updates. |
| **Biometric Auth** | WebAuthn / Touch ID API (Supported browsers) | LocalAuthentication (FaceID / Fingerprint) | OS-level Credential Management | Secure login, signing official civic petitions, unlocking sensitive vault data. |
| **File System Access** | File System Access API / Blob downloads | Native Storage Access / Document Picker | Node.js `fs` module / Electron dialogs | Exporting structured reports (PDF/CSV), importing offline data packs. |

## 3. Detailed Hardware & OS Integration Architecture

### 3.1 Camera & Image Capture Integration
*   **Use Cases:** Scanning national identity documents, capturing photographic evidence for public grievance reporting, and uploading institutional avatars.
*   **Web/PWA Strategy:** Fall back gracefully from the HTML5 MediaStream API (live viewfinder) to standard `<input type="file" accept="image/*" capture="environment">` for mobile browsers and older desktop clients.
*   **Native Strategy:** Direct integration with `expo-camera` or native camera modules, allowing high-resolution framing, barcode/QR scanning for legal document verification, and automatic image compression before upload.

### 3.2 Geolocation & Mapping Integration
*   **Use Cases:** Powering the "Nearest Optimal Branch" locator, matching citizens to verified health facilities (KMHFL) or educational institutions (NEMIS), and geotagging community reports.
*   **Web/PWA Strategy:** Utilize `navigator.geolocation` with appropriate high-accuracy options and robust timeout/error handling for poor network conditions.
*   **Native Strategy:** Use platform-specific fused location providers (Android Fused Location Provider API, iOS CoreLocation) configured for balanced power consumption. Include offline geocoding fallback caches for remote regions in Kenya.

### 3.3 Push Notifications Integration
*   **Use Cases:** Real-time alerts regarding public participation windows closing, status updates on submitted legal petitions, and emergency civic notices.
*   **Web/PWA Strategy:** Register Service Workers and use the Push API combined with VAPID keys for browser push notifications.
*   **Native Strategy:** Integrate Firebase Cloud Messaging (FCM) for Android and Apple Push Notification service (APNs) for iOS, ensuring reliable delivery even when the application is backgrounded or killed.

### 3.4 Biometric Authentication Integration
*   **Use Cases:** Securely authenticating high-privilege user roles (e.g., institutional officers, platform administrators) and cryptographically signing citizen petitions (Non-Repudiation).
*   **Web/PWA Strategy:** Implement WebAuthn (FIDO2) standards supporting platform authenticators (Windows Hello, Touch ID, Face ID).
*   **Native Strategy:** Leverage local authentication packages (`expo-local-authentication` or biometric prompt APIs) to provide seamless facial and fingerprint recognition.

### 3.5 File System & Document Management
*   **Use Cases:** Exporting massive regulatory reports, downloading complete offline data packs (KMHFL, NEMIS, BRS registries), and saving generated PDF constitutions.
*   **Web/PWA Strategy:** Utilize the File System Access API where supported, falling back to standard browser blob downloads (`URL.createObjectURL`).
*   **Native Strategy:** Direct write access to application-sandboxed document directories (`FileSystem` APIs) for offline caching and sharing via native share sheets.

## 3. Platform Abstraction Layer (PAL) Design for Hardware

To implement hardware integrations cleanly, the PAL defines a set of uniform TypeScript interfaces that are implemented per platform.

### 3.1 Camera Service Interface
```typescript
interface CameraService {
  isAvailable(): Promise<boolean>;
  requestPermission(): Promise<boolean>;
  captureImage(options?: { quality?: number }): Promise<{ uri: string; base64?: string }>;
}
```
*   **Web Implementation:** Utilizes HTML5 canvas capture and file inputs.
*   **Native Implementation:** Wraps `expo-camera` or native camera intents.

### 3.2 Geolocation Service Interface
```typescript
interface GeolocationService {
  requestPermission(): Promise<boolean>;
  getCurrentPosition(): Promise<{ latitude: number; longitude: number; accuracy: number }>;
  watchPosition(callback: (pos: { latitude: number; longitude: number }) => void): number;
  clearWatch(watchId: number): void;
}
```
*   **Web/Native Implementation:** Abstracts `navigator.geolocation` and mobile location managers.

## 4. Implementation Roadmap & Deliverables

*   **Platform Integration Specification:** This document.
*   **PAL Hardware Modules:** Core TypeScript interface definitions and initial web/PWA stub implementations.
*   **Permission Flow UI Components:** Reusable dialogs for contextual permission requests.
