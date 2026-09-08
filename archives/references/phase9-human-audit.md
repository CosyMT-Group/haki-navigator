# Phase 9: Human-Feel UX Audit & Action Plan

## Audit Findings (UX Gaps & Unfinished Trails)

As a human user navigating the Haki Navigator application, I noticed several workflows where the system feels rigid or drops the thread. A "human assistant" wouldn't just give you a checklist and walk away; they would nudge you, remind you where you left off, and make picking up an unfinished task seamless.

### 1. The "Dropped Thread" (Unfinished Task Notifications)
- **Current state:** If I start a journey (e.g., "Replace lost ID") and complete Step 1, then close the app and return to the Home page two days later, there is no immediate indication that I have an unfinished task waiting for me. I have to proactively navigate to "My Journeys" to find it.
- **Human gap:** A human assistant would say, "Hey, you were halfway through your ID replacement. Ready to do Step 2?"
- **Fix:** Add a prominent "Resume Unfinished Task" banner or notification card at the very top of the `Home.tsx` page for the most recently active, incomplete journey.

### 2. The "Dead End" (Journey Completion Handoff)
- **Current state:** When I click "Complete Step" on the final step of a journey, the journey state changes to `S5_JOURNEY_COMPLETE`, a celebration toast appears, and... I'm left staring at the completed journey page.
- **Human gap:** A human assistant would say, "Great job finishing that! What's next? Do you want to go back home, or check out some related opportunities?"
- **Fix:** Add a clear "What's Next?" call-to-action block at the bottom of a completed journey in `JourneyView.tsx`, offering quick links to Home, Opportunities, or My Journeys.

### 3. The "Silent Block" (Action Blocked State)
- **Current state:** The database schema supports `wasBlocked` and `blockReason` in `actionCompletions`, and the journey state machine has an `S3A_BLOCKED` state. However, the UI in `JourneyView.tsx` only has a "Mark Complete" button. There is no way for a user to say "I tried, but I got blocked" and record the reason.
- **Human gap:** If I go to the Civil Registry and they tell me the system is down, a human assistant would take note of that and pause the journey.
- **Fix:** Add a "Report Issue / Blocked" secondary button next to "Mark Complete" in the action node UI. This should open a modal to record the block reason and update the journey state to `S3A_BLOCKED`.

### 4. The "Lost Context" (Navigation Ease of Use)
- **Current state:** When viewing an Opportunity in `Opportunities.tsx`, if I want to apply, I click the external link. If I want to share it, I can't easily. 
- **Human gap:** Opportunities are often shared within households or communities. 
- **Fix:** Add a quick "Share" button (copy link to clipboard) on Opportunity cards.

## Phase 9 Build Plan

**Goal:** Make the application feel like a human assistant that tracks task trails, notifies the user of pending work, and never leaves them in a dead end.

1. **Home Page Nudge (The Trail System)**
   - Update `Home.tsx` to fetch the user's active journeys (`isActive = true`, `state != S5_JOURNEY_COMPLETE`).
   - If there is an active journey, display a prominent "Pick up where you left off" notification banner at the top of the dashboard.
   - The banner should show the journey title, current step, and a "Resume" button.

2. **JourneyView "What's Next?" (Dead End Fix)**
   - In `JourneyView.tsx`, when `journey.state === "S5_JOURNEY_COMPLETE"`, render a "Journey Complete" success block at the bottom.
   - Include buttons: "Return to Dashboard", "Browse Opportunities", "View My Journeys".

3. **JourneyView "Report Blocked" (Silent Block Fix)**
   - In `JourneyView.tsx`, add a "Report Issue" button to the active step card.
   - Add a dialog to capture the `blockReason`.
   - Add a new tRPC mutation `journey.reportBlocked` that updates the journey state to `S3A_BLOCKED` and records the reason.
   - Update `JourneyStateChip` to handle the `S3A_BLOCKED` state gracefully (e.g., orange/red color).

4. **Opportunity Sharing (Context Fix)**
   - In `Opportunities.tsx`, add a "Share" button to the `OpportunityCard` that copies a formatted text snippet to the clipboard (e.g., "Check out this grant: [Title] - [Link]").

5. **Update `todo.md`**
   - Append a "Phase 9: Human-Feel UX & Task Trails" section to `todo.md` tracking these items.
