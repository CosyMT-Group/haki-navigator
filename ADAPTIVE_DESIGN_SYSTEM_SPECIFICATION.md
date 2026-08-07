# Haki Navigator: Adaptive Design System Specification

## Executive Summary

This document outlines the design and principles for the Haki Navigator Adaptive Design System. The goal is to establish a single, unified, and flexible design language that provides a consistent, high-quality user experience across all supported platforms and devices, including phones, tablets, desktops, large monitors, and various input modalities (touch, mouse, keyboard, stylus).

## 1. Core Principles of the Adaptive Design System

*   **Consistency:** Ensure a uniform look, feel, and behavior across all platforms.
*   **Adaptability:** Design components and layouts that intelligently adjust to different screen sizes, orientations, and input methods.
*   **Accessibility:** Adhere to WCAG 2.2 AA standards or better, making the platform usable by all citizens.
*   **Efficiency:** Provide reusable components and clear guidelines to accelerate development and reduce design debt.
*   **Scalability:** The system should be able to evolve and accommodate new features and platforms.

## 2. Foundational Elements

### 2.1 Typography Scale

The Haki Navigator employs a carefully selected typographic scale to ensure readability, hierarchy, and visual appeal across the application. The fonts are defined in `client/src/index.css` using CSS variables and applied via Tailwind CSS utility classes.

**Font Families:**

*   **`--font-sans` (Body Text):** `"Inter", system-ui, -apple-system, sans-serif;`
    *   **Purpose:** Used for general body text, paragraphs, and most UI elements, prioritizing legibility and neutrality.
*   **`--font-display` (Headings):** `"Playfair Display", Georgia, serif;`
    *   **Purpose:** Employed for prominent headings (H1-H6), adding a touch of elegance and distinctiveness to key textual elements.
*   **`--font-mono` (Code/Monospace):** `"JetBrains Mono", "Fira Code", monospace;`
    *   **Purpose:** Reserved for code snippets, technical information, and elements requiring fixed-width alignment.

**Implementation:**

*   The font families are set as CSS variables within the `@theme inline` block in `client/src/index.css`.
*   These variables are then applied in the `@layer base` section to `body` (for `--font-sans`) and `h1-h6` (for `--font-display`), and `code, kbd, pre, .font-mono` (for `--font-mono`).
*   Tailwind CSS utility classes like `font-sans`, `font-display`, and `font-mono` are available for explicit application in components.

**Recommendations for Cross-Platform:**

*   **Native Font Mapping:** For native mobile and desktop applications, these font families will need to be correctly bundled and mapped to ensure consistent rendering. Fallback fonts should be carefully considered.
*   **Dynamic Type:** Implement dynamic type sizing for native platforms to respect user accessibility preferences (e.g., larger text sizes).
*   **Font Loading Strategy:** Optimize font loading for web (e.g., font-display: swap) and ensure efficient bundling for native apps to prevent performance bottlenecks.

### 2.2 Color System

The Haki Navigator utilizes a robust and accessible color system defined primarily through CSS variables in `client/src/index.css`. This system supports both light and dark themes and is built using the OKLCH color format for perceptual uniformity and wide gamut support.

**Core Color Palette (Defined in `client/src/index.css` `@theme inline` block):**

*   **Base Colors:**
    *   `--color-background`: Main background color.
    *   `--color-foreground`: Main text color.
    *   `--color-card`: Background for card components.
    *   `--color-card-foreground`: Text color on card components.
    *   `--color-popover`: Background for popover elements.
    *   `--color-popover-foreground`: Text color on popover elements.
*   **Primary Colors:**
    *   `--color-primary`: Deep Forest Green (oklch(0.38 0.12 155)) - Represents trust, authority, and Kenya.
    *   `--color-primary-foreground`: Text color for primary elements.
*   **Secondary Colors:**
    *   `--color-secondary`: Neutral tone.
    *   `--color-secondary-foreground`: Text color for secondary elements.
*   **Muted Colors:**
    *   `--color-muted`: Muted background.
    *   `--color-muted-foreground`: Muted text color.
*   **Accent Colors:**
    *   `--color-accent`: Warm Amber (oklch(0.85 0.12 75)) - Represents opportunity and action.
    *   `--color-accent-foreground`: Text color for accent elements.
*   **Destructive Colors:**
    *   `--color-destructive`: Red tone for destructive actions.
    *   `--color-destructive-foreground`: Text color for destructive elements.
*   **Border/Input/Ring Colors:**
    *   `--color-border`, `--color-input`, `--color-ring`: Used for borders, input fields, and focus rings.
*   **Chart Colors:** A set of five distinct colors (`--color-chart-1` to `--color-chart-5`) for data visualization.
*   **Sidebar Colors:** Specific color variables for sidebar elements (`--color-sidebar`, `--color-sidebar-foreground`, etc.).

**Dark Theme Implementation:**

*   The `client/src/index.css` file also defines a `.dark` class that overrides the base color variables for a dark mode experience, ensuring visual consistency across themes.

**Tailwind CSS Integration:**

*   These CSS variables are consumed by Tailwind CSS, allowing developers to use semantic utility classes (e.g., `bg-primary`, `text-accent`) that automatically adapt to the active theme.

**Recommendations for Cross-Platform:**

*   **Design Tokens:** Formalize these CSS variables into a system of design tokens that can be consumed by different platforms (e.g., JSON, YAML). This allows native applications to use the same color values without relying on CSS.
*   **Semantic Naming:** Maintain the semantic naming convention (e.g., `primary`, `accent`, `destructive`) to ensure clarity and ease of use across all platforms.
*   **Accessibility Contrast:** Continuously verify color combinations against WCAG 2.2 AA contrast guidelines for both light and dark themes to ensure readability for all users.

### 2.3 Spacing

The Haki Navigator leverages Tailwind CSS for defining a consistent and responsive spacing scale. This utility-first approach ensures that margins, padding, and gaps between elements are applied uniformly across the application, contributing to a clean and predictable layout.

**Implementation:**

*   **Tailwind CSS Spacing Scale:** The project utilizes Tailwind CSS's default spacing scale, which is based on a 0.25rem (4px) increment. This scale provides a wide range of utility classes for applying spacing.
*   **Utility Classes:**
    *   **Margins (`m-`, `mx-`, `my-`, `mt-`, `mb-`, `ml-`, `mr-`):** Used to create space around elements.
        *   **Examples:** `mx-auto` for horizontal centering, `mt-8` for top margin.
    *   **Padding (`p-`, `px-`, `py-`, `pt-`, `pb-`, `pl-`, `pr-`):** Used to create space inside elements.
        *   **Examples:** `p-4` for all-around padding, `px-6` for horizontal padding.
    *   **Gaps (`gap-`):** Used with Flexbox and Grid layouts to define space between items.
        *   **Examples:** `gap-2`, `gap-4`, `gap-6` are frequently used in grid and flex containers.
    *   **Space Between (`space-x-`, `space-y-`):** Used to add space between child elements in a flex container.
        *   **Examples:** `space-y-4` for vertical spacing between children.

**Recommendations for Cross-Platform:**

*   **Design Tokens for Spacing:** While Tailwind CSS utilities are effective for web, for native applications, these spacing values should be formalized as design tokens. This allows native UI frameworks (e.g., React Native) to consume the same numerical values for consistent spacing without relying on CSS classes.
*   **Relative Units:** Continue to prioritize relative units (e.g., `rem`, `em`, `%`) over fixed pixel values where appropriate, to ensure scalability and adaptability across different screen densities and accessibility settings.
*   **Consistent Application:** Enforce consistent application of the spacing scale through linting rules or design system checks to prevent arbitrary spacing values from creeping into the codebase.

### 2.4 Icons

The Haki Navigator utilizes **Lucide React** as its primary icon library. Lucide provides a consistent, customizable, and tree-shakeable set of SVG icons, which are integrated as React components. This choice ensures visual consistency and performance across the application.

**Implementation:**

*   **Library:** `lucide-react` is imported directly into components where icons are needed.
    *   **Examples:** Numerous components and pages across `client/src/components/` and `client/src/pages/` import specific icons from `lucide-react` (e.g., `ArrowRight`, `Compass`, `Search`, `ShieldCheck`, `Sparkles`, `Bell`, `MessageSquare`, `Plus`, `Edit`, `Send`, `XCircle`, `AlertCircle`, `Users`, `MapPin`, `Phone`, `Globe`, `Save`, `Loader2`, `FileText`, `Clock`, `ExternalLink`, `Bookmark`, `Building2`, `AlertTriangle`, `FileWarning`, `Lightbulb`, `Info`, `Filter`).
*   **Usage:** Icons are rendered as React components, often styled with Tailwind CSS for size, color, and other visual properties.
    *   **Example:** `<ChevronRight className="w-4 h-4" />`.
*   **Custom Icon Component:** The project also uses a pattern where a generic `Icon` component is dynamically assigned based on context (e.g., `const Icon = cfg.icon;` or `const Icon = getIcon(category.icon);`). This abstraction allows for flexible icon rendering based on data.

**Recommendations for Cross-Platform:**

*   **Native Icon Integration:** For native mobile and desktop applications, Lucide icons can be directly integrated as SVG assets or converted to platform-specific icon formats (e.g., font icons, native UI icons). Libraries like `react-native-svg` can render SVGs in React Native.
*   **Semantic Icon Usage:** Ensure icons are used semantically to convey meaning, not just for decoration. Provide alternative text for accessibility where appropriate.
*   **Consistent Sizing:** Maintain a consistent sizing scale for icons, leveraging design tokens for dimensions to ensure uniformity across platforms.

### 2.5 Motion

The Haki Navigator incorporates subtle animations and transitions to enhance user experience, provide visual feedback, and guide user attention. The motion design is primarily implemented using Tailwind CSS transitions and custom CSS keyframe animations.

**Implementation:**

*   **Tailwind CSS Transitions:** Extensive use of `transition-all`, `transition-colors`, `transition-transform`, and `transition-opacity` utility classes to create smooth visual changes on hover, focus, and state changes.
    *   **Examples:** `transition-colors` for color changes on interactive elements (e.g., buttons, cards), `transition-all` for general property changes.
*   **Custom CSS Animations:** The `client/src/index.css` file defines custom keyframe animations for specific effects.
    *   **`animate-pulse`:** Used for skeleton loading states and to indicate active elements.
        *   **Examples:** `client/src/components/ui/skeleton.tsx`, `client/src/pages/PulseInbox.tsx`, `client/src/pages/UserArchetypeDirectory.tsx`.
    *   **`animate-pulse-ring`:** A specific pulse animation for emergency indicators.
        *   **Example:** Defined in `client/src/index.css`.
    *   **`animate-fade-in`:** Used for elements appearing with a subtle fade and slight upward translation.
        *   **Example:** Defined in `client/src/index.css`.
*   **`tw-animate-css`:** The `@import "tw-animate-css";` in `client/src/index.css` indicates the use of a Tailwind CSS plugin for additional animation utilities.

**Recommendations for Cross-Platform:**

*   **Performance Optimization:** Ensure animations are performant, especially on lower-end mobile devices. Prioritize CSS-based animations over JavaScript-driven ones where possible.
*   **Platform-Native Animations:** For native mobile and desktop applications, consider leveraging platform-native animation APIs (e.g., React Native Animated API, Lottie for complex animations) to ensure smooth performance and adherence to platform conventions.
*   **Reduced Motion Preference:** Implement support for `prefers-reduced-motion` media query to respect user preferences for reduced animations, enhancing accessibility.
*   **Consistent Easing & Duration:** Define a consistent set of easing curves and animation durations as design tokens to maintain a cohesive feel across all platforms.

## 3. Layout & Responsiveness

### 3.1 Responsive Grid & Breakpoints

The Haki Navigator employs a responsive grid system powered by Tailwind CSS, utilizing a mobile-first approach. This system ensures that layouts adapt gracefully across a wide range of screen sizes, from small mobile devices to large desktop monitors.

**Implementation:**

*   **Mobile-First Approach:** The default styling in Tailwind CSS is for mobile devices, with larger screen styles applied conditionally using breakpoint prefixes.
*   **Tailwind CSS Breakpoints:** The project leverages Tailwind CSS's default breakpoints, which are:
    *   `sm`: 640px
    *   `md`: 768px
    *   `lg`: 1024px
    *   `xl`: 1280px
    *   `2xl`: 1536px
*   **Grid Layouts:** CSS Grid (`grid-cols-`, `gap-`) and Flexbox (`flex`, `flex-col`, `flex-row`, `justify-between`, `items-center`) are extensively used in conjunction with responsive prefixes to create dynamic and adaptive layouts.
    *   **Examples:**
        *   `client/src/components/AppLayout.tsx`: Uses `md:flex`, `lg:hidden` for sidebar visibility, adapting the main layout.
        *   `client/src/pages/Home.tsx`: Employs `sm:grid-cols-2`, `lg:grid-cols-3` for dynamic card grid layouts on the homepage.
        *   `client/src/pages/BusinessDirectory.tsx`, `client/src/pages/BusinessDirectorySearch.tsx`: Uses `md:flex-row`, `lg:grid-cols-3` to adjust the arrangement of search filters and business listings.
        *   `client/src/pages/CipeHub.tsx`, `client/src/pages/PollsHub.tsx`, `client/src/pages/PreventiveGuidance.tsx`: Utilize various `md:` and `sm:` prefixes for column layouts, font sizes, and element visibility, ensuring content is presented optimally.
*   **Container Component:** The `container` utility class defined in `client/src/index.css` (`@layer utilities`) provides a centered, max-width container with responsive padding, ensuring content is well-aligned and readable.
    *   **Definition:**
        ```css
        .container {
          @apply mx-auto px-4 sm:px-6 lg:px-8;
          max-width: 1200px;
        }
        ```

**Recommendations for Cross-Platform:**

*   **Platform-Specific Breakpoints:** While the current breakpoints are effective for web, native mobile and desktop applications might benefit from breakpoints that align more closely with platform-specific device categories (e.g., specific tablet sizes, foldable devices). The design system should provide guidance on how to interpret or adapt these breakpoints for native contexts.
*   **Adaptive vs. Responsive:** Distinguish between purely responsive scaling and truly adaptive layouts where components might fundamentally change their structure or behavior based on the platform or screen size. The design system should provide patterns for both.
*   **Safe Areas:** For mobile platforms (iOS, Android), consider integrating safe area insets into layout calculations to avoid content overlapping with notches, status bars, and home indicators.
*   **Orientation Changes:** Provide clear guidelines for how layouts should respond to device orientation changes (portrait vs. landscape) on mobile and tablet devices.

## 4. Components

### 4.1 Cards

Cards are fundamental UI components used to group related content and actions, providing a clear and digestible presentation of information. The Haki Navigator extensively utilizes `shadcn/ui`'s Card components, which are built on Radix UI primitives and styled with Tailwind CSS.

**Implementation:**

*   **Components:** The primary card components used are `<Card>`, `<CardHeader>`, `<CardContent>`, and `<CardFooter>`.
    *   **`<Card>`:** The main container for a card, providing a consistent visual boundary and styling.
    *   **`<CardHeader>`:** Used for titles, descriptions, and leading actions within a card.
    *   **`<CardContent>`:** Contains the primary content of the card.
    *   **`<CardFooter>`:** Typically used for actions or supplementary information at the bottom of a card.
*   **Styling:** Cards are styled using Tailwind CSS classes, allowing for flexible customization of background, border, shadow, padding, and responsiveness.
    *   **Examples:**
        *   `client/src/components/BusinessCard.tsx`: A reusable card component for displaying business information.
        *   `client/src/pages/Home.tsx`: Uses cards to display various sections like 

### 4.2 Forms

Forms are critical for user interaction, data input, and decision-making within the Haki Navigator. The project utilizes `shadcn/ui` form components, which are built on Radix UI primitives and integrated with `react-hook-form` and `zod` for robust validation. This provides a consistent and accessible form experience.

**Implementation:**

*   **`shadcn/ui` Form Components:** The core building blocks for forms are:
    *   `<Form>`: The main wrapper for a form, often integrated with `react-hook-form`.
    *   `<FormField>`: Manages the state and validation for individual form fields.
    *   `<FormItem>`: A wrapper for a form field, providing layout and context.
    *   `<FormLabel>`: The label for a form field.
    *   `<FormControl>`: The actual input component (e.g., `<Input>`, `<Select>`).
    *   `<FormMessage>`: Displays validation errors.
    *   `<FormDescription>`: Provides additional context or help text for a field.
*   **Input Elements:**
    *   `<Input>`: Standard text input fields.
    *   `<Button>`: Used for form submissions and actions.
    *   `<Checkbox>`: For boolean selections.
    *   `<RadioGroup>` and `<RadioGroupItem>`: For single-choice selections from a list.
    *   `<Select>`: For dropdown selections.
*   **Validation:** `react-hook-form` is used for managing form state and validation, often paired with `zod` for schema-based validation.

**Examples of Usage:**

*   **General Form Structure:** `client/src/components/forms/AuthForm.tsx`, `client/src/components/forms/ProfileForm.tsx`.
*   **Input Fields:** `client/src/pages/CipeConsultationDetail.tsx`, `client/src/pages/PollsHub.tsx`, `client/src/pages/PreventiveGuidance.tsx`, `client/src/pages/PulseInbox.tsx`, `client/src/pages/UserArchetypeDirectory.tsx`.
*   **Buttons:** Widely used across the application for various actions and submissions.
*   **Checkboxes:** `client/src/pages/PulseDetail.tsx` for consent and multiple-choice questions.
*   **Radio Groups:** `client/src/pages/PulseDetail.tsx` for single-choice questions.

**Recommendations for Cross-Platform:**

*   **Native Form Components:** For native mobile and desktop applications, the `shadcn/ui` components will need to be replaced with platform-native equivalents (e.g., React Native `TextInput`, `Button`, `Switch`, `Picker`). The underlying `react-hook-form` and `zod` validation logic can be largely reused.
*   **Keyboard Management:** Implement platform-specific keyboard management for native apps (e.g., auto-scrolling to focused input, handling keyboard dismissal).
*   **Accessibility:** Ensure all form elements have proper labels, error messages, and focus management for accessibility across all platforms.

### 4.3 Tables

Data tables are essential for presenting structured information in a clear and organized manner. The Haki Navigator utilizes `shadcn/ui`'s Table components, built on Radix UI primitives and styled with Tailwind CSS, to ensure consistency and accessibility in data presentation.

**Implementation:**

*   **Components:** The core table components used are:
    *   `<Table>`: The main container for a table.
    *   `<TableHeader>`: Contains the table header row (`<TableRow>`) and header cells (`<TableHead>`).
    *   `<TableBody>`: Contains the table body rows (`<TableRow>`) and data cells (`<TableCell>`).
    *   `<TableFooter>`: (Optional) Contains a footer row for summaries or totals.
    *   `<TableRow>`: Represents a single row in the table.
    *   `<TableHead>`: Represents a header cell within a table row.
    *   `<TableCell>`: Represents a data cell within a table row.
    *   `<TableCaption>`: (Optional) Provides a descriptive caption for the table, enhancing accessibility.
*   **Styling:** Tables are styled using Tailwind CSS classes for borders, padding, text alignment, and responsive behavior.
    *   **Examples:**
        *   `client/src/pages/AdminArchitectureAudit.tsx`: Extensively uses `shadcn/ui` tables to display audit data, migration details, and compliance checks.
        *   `client/src/pages/AdminCKM.tsx`: Uses tables for managing Core Knowledge Model entries.
        *   `client/src/pages/AdminGovernance.tsx`: Displays governance-related data in tabular format.

**Recommendations for Cross-Platform:**

*   **Native Table Components:** For native mobile and desktop applications, `shadcn/ui` table components will need to be replaced with platform-native equivalents (e.g., React Native `FlatList` or custom table components). The underlying data structure and presentation logic should be reusable.
*   **Responsiveness:** While web tables can use CSS for responsiveness (e.g., horizontal scrolling, collapsing columns), native tables might require different strategies such as dedicated mobile table views or simplified data displays.
*   **Accessibility:** Ensure proper ARIA attributes for tables (e.g., `role="table"`, `aria-labelledby`) and provide clear headers and data relationships for screen reader users. Implement keyboard navigation for table interactions.

### 4.4 Navigation

Navigation is a critical aspect of user experience, enabling citizens to move seamlessly through the Haki Navigator platform. The current implementation uses a combination of `wouter` for routing, a centralized `AppLayout` for global navigation, and `shadcn/ui` components like `Tabs` for contextual navigation.

**Implementation:**

*   **Global Navigation (`AppLayout`):** The `client/src/components/AppLayout.tsx` component serves as the primary container for the application, defining the main navigation menu (`NAV_CONFIG`) and providing a consistent layout across most pages.
    *   **Examples:** Almost all pages are wrapped within `<AppLayout>`, ensuring a consistent header, sidebar (on larger screens), and footer.
*   **Client-Side Routing (`wouter`):** `wouter` is used for declarative routing, defining the URL structure and mapping it to specific React components.
    *   **Examples:** `client/src/App.tsx` contains the central `Switch` and `Route` definitions for the entire application.
*   **Link Components:** The `<Link>` component from `wouter` is used for internal navigation, providing a client-side routing experience.
    *   **Examples:** `client/src/pages/HumanIntentExplorer.tsx` uses `<Link>` to navigate to detailed intent pages.
*   **Tabbed Navigation (`shadcn/ui` Tabs):** The `shadcn/ui` `Tabs` component is used for organizing content within a page, allowing users to switch between different views or sections.
    *   **Examples:** `client/src/pages/CipeConsultationDetail.tsx`, `client/src/pages/PollsHub.tsx`, `client/src/pages/PreventiveGuidance.tsx` use `Tabs` for organizing content.
*   **Breadcrumbs (`shadcn/ui` Breadcrumb):** While not extensively used, the `shadcn/ui` `Breadcrumb` component is available for hierarchical navigation, providing context to the user's current location.
    *   **Examples:** `client/src/components/Breadcrumbs.tsx` (if implemented), `client/src/pages/TrustIntelligenceDashboardPage.tsx` uses a `nav` with `aria-label="Breadcrumb"`.

**Recommendations for Cross-Platform:**

*   **Unified Navigation API:** As identified in the Shared Core Architecture Design, a **Unified Navigation API** is crucial. This API should abstract `wouter` and provide a consistent interface for internal navigation, external links, and deep linking across all platforms.
*   **Platform-Native Navigation Patterns:** For mobile applications, adapt navigation to platform-native patterns (e.g., bottom tab navigators, stack navigators, drawer navigators in React Native). For desktop, consider native menu bars and window management.
*   **Global Navigation Consistency:** Ensure the `NAV_CONFIG` remains the single source of truth for global navigation, and its rendering adapts appropriately to different form factors (e.g., sidebar on desktop, bottom tabs on mobile).
*   **Accessibility:** Ensure all navigation elements are fully accessible via keyboard, screen readers, and other assistive technologies. Clearly define focus management and ARIA attributes for navigation components.

### 4.5 Dialogs & Modals

Dialogs, modals, and other overlay components are crucial for capturing user input, displaying important information, or confirming actions without navigating away from the current context. The Haki Navigator leverages `shadcn/ui` components, built on Radix UI primitives, for these interactions.

**Implementation:**

*   **Dialogs (`shadcn/ui` Dialog):** Used for general-purpose modals that require user interaction or display detailed information.
    *   **Components:** `<Dialog>`, `<DialogTrigger>`, `<DialogContent>`, `<DialogHeader>`, `<DialogTitle>`, `<DialogDescription>`, `<DialogFooter>`.
    *   **Examples:**
        *   `client/src/components/CommandMenu.tsx`: For search and command execution.
        *   `client/src/components/StructuredFeedbackModal.tsx`: For collecting structured feedback.
        *   `client/src/pages/AdminDashboard.tsx`: For managing requests and resolutions.
        *   `client/src/pages/AdminGovernance.tsx`: For registering new sources.
        *   `client/src/pages/Household.tsx`: For adding household members.
        *   `client/src/pages/JourneyView.tsx`: For displaying feedback, blocked status, or journey completion.
        *   `client/src/pages/KnowledgeBase.tsx`: For showing detailed knowledge articles.
        *   `client/src/pages/BusinessProfile.tsx`: For claiming workspaces and understanding trust scores.
        *   `client/src/pages/BusinessDirectorySearch.tsx`: For previewing organization details.
*   **Alert Dialogs (`shadcn/ui` AlertDialog):** Used for critical alerts that require user confirmation before proceeding with a potentially destructive or irreversible action.
    *   **Components:** `<AlertDialog>`, `<AlertDialogTrigger>`, `<AlertDialogContent>`, `<AlertDialogHeader>`, `<AlertDialogTitle>`, `<AlertDialogDescription>`, `<AlertDialogFooter>`, `<AlertDialogAction>`, `<AlertDialogCancel>`.
    *   **Examples:** `client/src/components/AlertDialog.tsx` (generic component), `client/src/components/DeleteConfirmationDialog.tsx`.
*   **Popovers (`shadcn/ui` Popover):** Used for displaying transient content (e.g., menus, filters, additional information) that appears on top of other content.
    *   **Components:** `<Popover>`, `<PopoverTrigger>`, `<PopoverContent>`.
    *   **Examples:** `client/src/components/UserAvatar.tsx` (for user menu), `client/src/components/DateRangePicker.tsx`.
*   **Sheets (`shadcn/ui` Sheet):** Used for side-panel drawers that slide in from the edge of the screen, often for filters or supplementary content.
    *   **Components:** `<Sheet>`, `<SheetTrigger>`, `<SheetContent>`, `<SheetHeader>`, `<SheetTitle>`, `<SheetDescription>`, `<SheetFooter>`.
    *   **Examples:** `client/src/components/SearchDialog.tsx` (for mobile search).
*   **Toasts (`sonner`):** Used for displaying non-intrusive, temporary notifications to the user.
    *   **Components:** `<Toaster>` and `toast()` function from `sonner`.
    *   **Examples:** `client/src/App.tsx` (global toaster), `client/src/components/forms/AuthForm.tsx` (for login feedback).

**Recommendations for Cross-Platform:**

*   **Native Overlay Equivalents:** For native mobile and desktop applications, these `shadcn/ui` components will need to be replaced with platform-native equivalents (e.g., React Native `Modal`, `Alert`, `ActionSheetIOS`, `ToastAndroid`). The underlying logic for managing their state and content should be reusable.
*   **Accessibility:** Ensure all dialogs and modals are fully accessible, including proper focus management (trapping focus within the modal), keyboard navigation, and ARIA attributes.
*   **Contextual Placement:** Guidelines for when to use a dialog versus a sheet versus a popover should be clearly defined to maintain a consistent user experience.
*   **Dismissal Patterns:** Standardize dismissal patterns (e.g., clicking outside, Escape key, explicit close button) across all platforms.

### 4.6 Charts

Data visualization is crucial for presenting complex information, trends, and metrics in an easily digestible format. The Haki Navigator utilizes **Recharts** as its primary charting library, integrated with `shadcn/ui` components for consistent styling.

**Implementation:**

*   **Library:** `recharts` is used for rendering various types of charts (e.g., line, bar, area, pie).
    *   **Examples:** `client/src/components/OrganizationAnalyticsDashboard.tsx` is a key consumer of charting components, displaying various organizational metrics.
*   **`shadcn/ui` Chart Component:** The project includes a custom `client/src/components/ui/chart.tsx` component that wraps `recharts` primitives, applying consistent styling and ensuring responsiveness.
    *   **Styling:** The `chart.tsx` component applies Tailwind CSS classes to `recharts` elements for consistent theming, including colors, axis labels, and grid lines, adapting to both light and dark modes.
*   **Data Integration:** Chart data is typically fetched via tRPC queries and then transformed into a format suitable for `recharts`.

**Recommendations for Cross-Platform:**

*   **Native Charting Libraries:** For native mobile and desktop applications, `recharts` (being a React-based library) can potentially be used with React Native Web or similar solutions. However, for optimal performance and native look-and-feel, platform-specific charting libraries (e.g., `react-native-chart-kit` for React Native, native charting libraries for Electron) might be considered.
*   **Performance:** Optimize chart rendering for large datasets, especially on mobile devices, by implementing data aggregation, virtualization, or lazy loading.
*   **Interactivity:** Ensure consistent interactive features (e.g., tooltips, zooming, panning) across all platforms.
*   **Accessibility:** Provide alternative text descriptions for charts and ensure data is accessible to screen readers. Consider providing tabular data alongside charts for users who cannot interpret visual representations.

## 5. Accessibility Standards

### 5.1 WCAG Compliance

The Haki Navigator is committed to providing an inclusive and accessible experience for all citizens. The Adaptive Design System will adhere to **Web Content Accessibility Guidelines (WCAG) 2.2 at AA level** as its primary accessibility standard. This commitment extends across all platforms (Web, PWA, Mobile, Desktop) to ensure usability for individuals with diverse abilities.

**Key Accessibility Considerations & Implementation:**

*   **ARIA Attributes:** The existing codebase already makes extensive use of ARIA attributes (`aria-label`, `aria-expanded`, `aria-hidden`, `aria-live`, `aria-pressed`) to enhance semantic meaning for assistive technologies. The Design System will provide clear guidelines for the correct and consistent application of these attributes.
*   **Keyboard Navigation & Focus Management:** All interactive components will be fully navigable via keyboard. Clear visual focus indicators will be implemented, and focus management will be carefully handled for complex components like dialogs and modals (e.g., trapping focus within overlays).
*   **Color Contrast:** The color system (Section 2.2) is designed with accessibility in mind, using OKLCH for perceptual uniformity. All color combinations for text and interactive elements will be rigorously tested to meet WCAG 2.2 AA contrast ratios for both light and dark themes.
*   **Scalable Text:** The typography scale (Section 2.1) will support scalable text, allowing users to adjust font sizes without breaking layouts or losing information. This will be implemented using relative units (e.g., `rem`, `em`) and respecting system-level text size preferences on native platforms.
*   **Semantic HTML & Roles:** Components will utilize semantic HTML elements where appropriate, and `role` attributes will be used to convey the purpose of non-semantic elements to assistive technologies.
*   **Alternative Text for Non-Text Content:** All images, icons, and other non-text content will have appropriate alternative text (`alt` attributes or `aria-label`) to convey their meaning to screen reader users.
*   **Motion & Animation:** Animations and transitions (Section 2.5) will be designed to be subtle and non-distracting. Support for `prefers-reduced-motion` will be implemented to respect user preferences for reduced animations.
*   **Form Accessibility:** All form elements (Section 4.2) will have clear labels, accessible error messages, and proper association between labels and inputs.

**Recommendations for Cross-Platform:**

*   **Platform-Specific Accessibility APIs:** For native mobile and desktop applications, the web-based ARIA attributes and HTML semantics will need to be mapped to platform-specific accessibility APIs (e.g., iOS Accessibility API, Android Accessibility Framework, Electron accessibility features). The Design System will provide guidance on this translation.
*   **Automated & Manual Testing:** Integrate automated accessibility testing tools (e.g., Axe-core, Lighthouse CI) into the CI/CD pipeline. Supplement automated tests with regular manual accessibility audits and user testing with assistive technologies.
*   **Accessibility Documentation:** Each component in the Design System will include a dedicated accessibility section detailing its keyboard interactions, ARIA attributes, and screen reader behavior.

## 6. Implementation Strategy

The implementation of the Adaptive Design System will follow a phased and iterative approach, integrating closely with the development of the Shared Core Architecture and Responsive Layouts. This strategy aims to build a robust and scalable system while minimizing disruption to ongoing development.

### 6.1 Phase 1: Design Tokenization & Core Component Library

*   **Action:** Extract all foundational elements (typography, color, spacing, motion) into platform-agnostic design tokens (e.g., JSON, YAML format). Begin developing a core set of cross-platform UI components (e.g., Button, Input, Card) that consume these design tokens. Prioritize components that are most frequently used and have the highest impact on visual consistency.
*   **Deliverable:** Design token specification, initial cross-platform component library, and updated `shadcn/ui` theme to consume design tokens.

### 6.2 Phase 2: Adaptive Layouts & Navigation Patterns

*   **Action:** Implement the responsive grid system and define adaptive layout patterns for key pages (e.g., Home, Business Directory, CIPE Hub). Develop platform-specific navigation components (e.g., web sidebar/top nav, mobile bottom tabs/drawer) that adhere to the unified navigation API from the Shared Core.
*   **Deliverable:** Responsive layout guidelines, platform-specific navigation components, and updated page templates.

### 6.3 Phase 3: Accessibility Integration & Testing

*   **Action:** Conduct a formal WCAG 2.2 AA audit of the implemented components and layouts. Integrate automated accessibility testing tools into the CI/CD pipeline. Develop guidelines for manual accessibility testing and user testing with assistive technologies. Ensure all components are fully keyboard navigable and screen reader compatible.
*   **Deliverable:** WCAG compliance report, automated accessibility test suite, and accessibility documentation for each component.

### 6.4 Phase 4: Documentation & Tooling

*   **Action:** Create comprehensive documentation for the Design System, including usage guidelines, code examples, and accessibility considerations for each component. Set up a dedicated Storybook or similar component playground for easy exploration and testing of components across different platforms and states. Integrate design linting tools into the development workflow.
*   **Deliverable:** Design System documentation portal, Storybook instance, and design linting configurations.

### 6.5 Phase 5: Continuous Iteration & Evolution

*   **Action:** Establish a process for continuous feedback, iteration, and evolution of the Design System. Regularly review new features and platform requirements to ensure the Design System remains current and effective. Encourage contributions from both design and development teams.
*   **Deliverable:** Established governance model for Design System evolution.

## 7. Deliverables

Upon completion of Phase 3, the following deliverables will be produced:

*   **Adaptive Design System Specification:** This comprehensive document, detailing the principles, foundational elements, component guidelines, accessibility standards, and implementation strategy for the Haki Navigator Adaptive Design System.
*   **Component Library Documentation:** Detailed documentation for each UI component, including usage guidelines, props, examples, and accessibility considerations, potentially hosted in a Storybook instance.
*   **Design Tokens:** A programmatic representation of all design decisions (colors, typography, spacing, motion) in a platform-agnostic format (e.g., JSON, YAML) for consumption by both web and native development environments.
*   **Accessibility Checklist & Report:** A comprehensive checklist and report detailing the WCAG 2.2 AA compliance status of the design system components and overall application, along with recommendations for remediation.
*   **Responsive Layout Guidelines:** Detailed guidelines and patterns for implementing responsive and adaptive layouts across various devices and screen sizes.
*   **Motion Design Guidelines:** Principles and specifications for animations and transitions, including easing curves, durations, and accessibility considerations.
