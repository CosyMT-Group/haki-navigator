# Haki Navigator: Responsive Layouts & Device Layout Guide

## Executive Summary

This document provides a comprehensive guide to responsive layouts and device-specific adaptations for the Haki Navigator platform. Building upon the Adaptive Design System Specification, this guide details how the application's user interface will intelligently adjust and optimize its presentation across a diverse range of devices, including mobile phones, tablets, desktops, and large displays, while accommodating various input modalities and screen orientations.

## 1. Core Principles of Responsive Layouts

*   **Mobile-First Design:** Prioritize the design and development for smaller screens first, progressively enhancing for larger viewports.
*   **Fluid Grids:** Utilize flexible grid systems that scale proportionally with screen size.
*   **Flexible Images & Media:** Ensure all media assets adapt to their container size without overflow or distortion.
*   **Breakpoints:** Define strategic breakpoints where layout and content adjustments are made.
*   **Content Prioritization:** Display essential information prominently on smaller screens, progressively revealing more detail on larger screens.
*   **Touch vs. Pointer:** Optimize interactions for both touch-based and pointer-based input methods.

## 2. Breakpoints and Grid System

### 2.1 Tailwind CSS Breakpoints

As identified in the Adaptive Design System Specification, Haki Navigator leverages Tailwind CSS's default breakpoints:

*   `sm`: 640px
*   `md`: 768px
*   `lg`: 1024px
*   `xl`: 1280px
*   `2xl`: 1536px

### 2.2 Grid System

The application primarily uses CSS Grid and Flexbox in conjunction with Tailwind's responsive utilities to create dynamic layouts. The `container` utility class provides a consistent maximum width and horizontal padding.

## 3. Device-Specific Layout Patterns

### 3.1 Mobile Layouts (Phones & Small Tablets)

*   **Navigation:** Vertical navigation (e.g., bottom tabs, drawer menus).
*   **Content:** Single-column layouts, stacked elements, emphasis on scrollability.
*   **Interactions:** Touch-optimized gestures, large tap targets.

### 3.2 Tablet Layouts (Medium Screens)

*   **Navigation:** Collapsible sidebars, top navigation with more items.
*   **Content:** Multi-column layouts, increased information density.
*   **Interactions:** Support for both touch and keyboard/mouse.

### 3.3 Desktop Layouts (Large Screens)

*   **Navigation:** Persistent sidebars, extensive top navigation.
*   **Content:** Complex multi-panel layouts, rich data displays.
*   **Interactions:** Pointer-optimized, keyboard shortcuts.

### 3.4 Large Display Layouts (Extra-Large Screens)

*   **Content:** Optimized for maximum information density, advanced data visualizations.
*   **Interactions:** Enhanced multi-window support, drag-and-drop.

## 4. Component Layout Adaptations

### 4.1 Navigation Components

Navigation components are central to user interaction and require careful adaptation across devices to maintain usability and consistency. The Haki Navigator employs several navigation patterns that respond to different screen sizes.

*   **Global Navigation (`AppLayout`):** The `client/src/components/AppLayout.tsx` component is the primary global navigation container. It intelligently adapts its presentation:
    *   **Mobile/Small Screens:** The sidebar is typically hidden or presented as an overlay (e.g., a drawer menu), and a simplified top bar or bottom navigation might be used.
    *   **Tablet/Medium Screens:** The sidebar might become collapsible or partially visible.
    *   **Desktop/Large Screens:** A persistent, full-width sidebar is displayed, providing quick access to main sections. The `NAV_CONFIG` within `AppLayout.tsx` defines the structure of this navigation.
*   **Contextual Navigation (`Tabs`):** `shadcn/ui` `Tabs` components are used for organizing content within a page. Their layout adapts to available space:
    *   **Mobile/Small Screens:** Tabs might become horizontally scrollable or transform into a dropdown (`Select`) to conserve space.
    *   **Desktop/Large Screens:** Tabs are typically displayed as a full horizontal row.
    *   **Examples:** `client/src/pages/CipeConsultationDetail.tsx`, `client/src/pages/PollsHub.tsx`, `client/src/pages/PreventiveGuidance.tsx`.

### 4.2 Cards & Lists

Cards and lists are primary vehicles for displaying collections of information. Their layout adaptations are crucial for maintaining readability and information density across different screen sizes.

*   **Card Grids:** The Haki Navigator frequently uses grids of cards to display items such as business profiles, knowledge articles, or user archetypes. These grids are designed to be highly responsive:
    *   **Mobile/Small Screens:** Typically render as a single column, stacking cards vertically to ensure content is readable without horizontal scrolling.
    *   **Tablet/Medium Screens:** Often transition to two or three columns, increasing information density.
    *   **Desktop/Large Screens:** Can display three or more columns, optimizing for screen real estate.
    *   **Examples:** `client/src/pages/Home.tsx` (for various feature panels), `client/src/pages/BusinessDirectory.tsx`, `client/src/pages/UserArchetypeDirectory.tsx`.
*   **List Items:** For simpler lists or when information density is higher, list items are used. These also adapt responsively:
    *   **Mobile/Small Screens:** List items may simplify their content, showing only essential details, or stack elements vertically within each item.
    *   **Desktop/Large Screens:** List items can display more columns of data, potentially including additional metadata or actions.
    *   **Transformation:** In some cases, a list view on smaller screens might transform into a card-like grid view on larger screens, or vice-versa, depending on the content and interaction needs.

**Recommendations:**

*   **Consistent Grid Utilities:** Continue to leverage Tailwind CSS grid utilities (`grid-cols-`, `gap-`) with responsive prefixes for consistent card and list layouts.
*   **Content Truncation:** Implement intelligent content truncation or progressive disclosure for list items on smaller screens to prevent overflow and maintain readability.
*   **Touch Targets:** Ensure list items and cards have sufficiently large touch targets on mobile devices.

### 4.3 Forms & Inputs

Forms and input elements are crucial for user interaction and data submission. Their responsive behavior ensures usability and efficiency across various screen sizes and input methods.

*   **Form Fields:**
    *   **Mobile/Small Screens:** Form fields (e.g., `<Input>`, `<Select>`) are typically stacked vertically, utilizing the full width of the screen to maximize tap targets and readability. Labels are usually placed above the input field.
    *   **Tablet/Medium Screens:** Fields might start to arrange in two-column layouts for shorter forms, or remain stacked for longer forms to maintain focus.
    *   **Desktop/Large Screens:** Fields can be arranged side-by-side in multi-column layouts, optimizing for horizontal screen space. Labels can be placed to the left or above the input field.
    *   **Examples:** Forms in `client/src/pages/CipeConsultationDetail.tsx`, `client/src/pages/PollsHub.tsx`, `client/src/pages/PreventiveGuidance.tsx`.
*   **Buttons:**
    *   **Mobile/Small Screens:** Action buttons (e.g., `<Button>`) are often full-width, stacked vertically, and positioned at the bottom of the screen or within a fixed footer to ensure easy access.
    *   **Desktop/Large Screens:** Buttons typically have content-based widths and are arranged horizontally, often grouped with related actions.
    *   **Examples:** Submission buttons in various forms, navigation buttons in `client/src/components/AppLayout.tsx`.
*   **Checkboxes & Radio Groups:**
    *   **Mobile/Small Screens:** Options are usually stacked vertically with clear labels and large touch targets.
    *   **Desktop/Large Screens:** Options can be arranged horizontally or in grid-like structures, depending on the number of choices.
    *   **Examples:** `client/src/pages/PulseDetail.tsx` for multiple-choice and single-choice questions.

**Recommendations:**

*   **Consistent Input Sizing:** Ensure input fields maintain a minimum height for touch targets (e.g., 44px) on mobile devices.
*   **Keyboard Management:** For mobile, implement automatic scrolling to focused input fields and ensure the virtual keyboard does not obscure critical content or action buttons.
*   **Error Display:** Ensure validation errors are clearly visible and associated with their respective fields across all screen sizes.

## 5. Handling Orientation Changes

Handling changes in device orientation (portrait vs. landscape) is crucial for providing a seamless user experience, especially on mobile and tablet devices. The Haki Navigator's responsive design principles extend to how layouts adapt to these changes.

**Implementation & Considerations:**

*   **Fluid Layouts:** The use of Flexbox and CSS Grid, combined with relative units and responsive breakpoints, inherently allows layouts to reflow and adapt to changes in width and height.
*   **Content Prioritization:** On smaller screens, content prioritization becomes even more critical during orientation changes. Essential information should remain easily accessible, while less critical elements might be reordered, hidden, or placed in expandable sections.
*   **Navigation Adaptation:** Global and contextual navigation components (e.g., sidebars, bottom tabs) must adapt their presentation to best utilize the available space in both portrait and landscape modes.
    *   **Example:** A persistent sidebar on a tablet in landscape mode might collapse into a drawer menu in portrait mode.
*   **Input Fields:** Ensure that input fields and forms remain usable and that the virtual keyboard does not obscure critical information or action buttons during orientation changes.
*   **Media Queries:** Tailwind CSS's responsive prefixes (`sm:`, `md:`, etc.) effectively act as media queries, allowing for specific style adjustments based on the new viewport dimensions.

**Recommendations for Cross-Platform:**

*   **Thorough Testing:** Rigorously test all critical user journeys and key pages in both portrait and landscape orientations across a variety of mobile and tablet devices.
*   **Content Reordering:** Design specific content reordering strategies for complex layouts to ensure logical flow and readability in different orientations.
*   **Platform-Specific Guidelines:** Adhere to platform-specific guidelines for orientation handling (e.g., iOS Human Interface Guidelines, Material Design) to provide a native-like experience.
*   **Avoid Fixed Dimensions:** Minimize the use of fixed pixel dimensions for layout-critical elements, favoring flexible units and responsive utilities.

## 6. Safe Areas and Notches

Modern mobile devices often feature non-rectangular displays, such as notches, camera cutouts, and bottom home indicators. These "safe areas" must be respected to prevent UI elements from being obscured or clipped, ensuring a consistent and usable experience.

**Current Implementation & Limitations:**

*   The current web application does not explicitly implement handling for device-specific safe areas (e.g., using `env(safe-area-inset-*)` CSS properties or JavaScript APIs). This is a common omission in web-first designs, as browsers typically handle basic viewport adjustments.

**Recommendations for Cross-Platform:**

*   **Platform-Specific Safe Area APIs:** For native mobile applications (iOS and Android), it is crucial to integrate with platform-specific safe area APIs (e.g., React Native `SafeAreaView` or `useSafeAreaInsets` from `react-native-safe-area-context`). These APIs provide the necessary padding to ensure content is always visible and interactive.
*   **CSS `env()` Function:** For Progressive Web Apps (PWAs) and web applications that aim for a more native feel, implement CSS `env()` variables (e.g., `safe-area-inset-top`, `safe-area-inset-bottom`) to dynamically adjust layouts based on device cutouts.
*   **Design Guidelines:** The Adaptive Design System should include clear guidelines on how components and layouts should behave within safe areas, ensuring critical UI elements (e.g., navigation bars, action buttons) are never obscured.

## 7. Implementation Guidelines

Implementing responsive and adaptive layouts effectively requires adherence to a set of guidelines that ensure consistency, maintainability, and optimal performance across all target platforms.

### 7.1 Leveraging Tailwind CSS for Web & PWA

*   **Responsive Utility Classes:** Continue to extensively utilize Tailwind CSS's responsive utility classes (e.g., `sm:`, `md:`, `lg:`, `xl:`, `2xl:`) for applying layout, spacing, typography, and visibility adjustments based on screen size. This declarative approach enhances readability and speeds up development for web and PWA targets.
*   **Custom Utilities:** Where necessary, define custom Tailwind CSS utilities or components (using `@apply` in CSS) for complex or frequently repeated responsive patterns, ensuring consistency and reducing redundancy.
*   **Container Queries (Future Consideration):** Explore the adoption of CSS Container Queries as they gain wider browser support. This would allow components to respond to the size of their parent container rather than the viewport, enabling more granular and flexible component-level responsiveness.

### 7.2 Component-Level Responsiveness

*   **Encapsulated Logic:** Design individual UI components to be inherently responsive. Each component should ideally encapsulate its own logic for adapting to different sizes, rather than relying solely on parent containers or global styles. This promotes reusability and maintainability.
*   **Props for Variation:** Utilize React props to allow for variations in component behavior or appearance based on context or platform, while keeping the core component logic shared.
*   **Conditional Rendering:** Employ conditional rendering for elements that are only relevant or visually appropriate on specific screen sizes or platforms (e.g., a complex data table might render as a simplified list on mobile).

### 7.3 Cross-Platform Layout Strategies

*   **Flexbox & Grid:** Continue to use CSS Flexbox and Grid for robust and flexible layout construction. These CSS properties translate well to React Native's Flexbox-based layout system, facilitating shared layout logic.
*   **Platform-Specific Overrides:** For native mobile and desktop applications, implement platform-specific layout overrides or components where necessary to adhere to native UI conventions (e.g., using `SafeAreaView` in React Native for iOS notches).
*   **Adaptive Component Libraries:** Leverage or build component libraries that are designed for cross-platform use (e.g., a custom Haki UI library that renders native components on mobile and web components on the web).

### 7.4 Rigorous Testing Across Devices

*   **Browser Developer Tools:** Utilize browser developer tools to simulate various screen sizes, resolutions, and device types during web development.
*   **Device Labs:** Conduct regular testing on a diverse range of physical devices (phones, tablets, desktops) to identify and address real-world layout and interaction issues.
*   **Automated Visual Regression Testing:** Implement automated visual regression testing in the CI/CD pipeline to catch unintended layout shifts or visual discrepancies across different breakpoints and platforms.
*   **User Acceptance Testing (UAT):** Involve end-users in testing across their preferred devices to gather feedback on usability and responsiveness.

## 8. Deliverables

Upon completion of Phase 4, the following deliverables will be produced:

*   **Responsive Layouts & Device Layout Guide:** This comprehensive document, detailing the principles, breakpoints, device-specific patterns, component adaptations, and implementation guidelines for responsive and adaptive layouts in Haki Navigator.
*   **Layout Component Library:** A collection of reusable, platform-agnostic layout components (e.g., `Container`, `Grid`, `Stack`, `SafeAreaView` abstraction) that facilitate consistent and efficient layout construction across all target platforms.
*   **Device Mockups & Visual Specifications:** A set of high-fidelity mockups and visual specifications for key application pages, demonstrating their optimized appearance and behavior across a representative range of devices (mobile portrait/landscape, tablet portrait/landscape, desktop, large display).
*   **Responsive Testing Matrix:** A detailed matrix outlining the devices, browsers, and screen sizes to be used for rigorous testing of responsive layouts, including expected visual outcomes and performance benchmarks.
*   **Orientation Handling Guidelines:** Specific guidelines for how layouts and components should behave during device orientation changes, ensuring a smooth and intuitive user experience.
