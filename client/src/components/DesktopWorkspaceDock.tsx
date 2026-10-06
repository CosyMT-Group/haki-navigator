import React, { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useUserPlatform } from "@/contexts/UserPlatformContext";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Compass,
  Sparkles,
  ChevronRight,
  Bookmark,
  MapPin,
  Eye,
  PanelRightClose,
  Search,
  Send,
  Loader2,
  ExternalLink,
  MessageSquare,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { cn } from "@/lib/utils";

// Matches the exact width the desktop side-panel shell previously vanished
// at (`hidden lg:flex`, Tailwind's lg = 1024px) -- so the mobile bottom-sheet
// shell below picks up precisely where the desktop one used to leave a gap,
// rather than introducing a new threshold that could leave tablet widths
// with neither variant. Local to this component rather than a change to the
// shared `useIsMobile()` hook (768px, used elsewhere for unrelated layout
// decisions) -- this dock's own breakpoint shouldn't move that hook's
// meaning for everything else that depends on it.
function useIsDesktopDock() {
  const [isDesktop, setIsDesktop] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setIsDesktop(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
}

// Everything the dock actually shows -- shared verbatim between the desktop
// side-panel shell and the mobile bottom-sheet shell below, so the two
// variants can never quietly drift into different feature sets (exactly the
// class of bug this dock split was meant to fix, not reintroduce).
function AskHakiDockContent() {
  const [location] = useLocation();
  const {
    activeJourney,
    savedItems,
    userCounty,
    setUserCounty,
    accessibilitySettings,
    updateAccessibilitySettings,
  } = useUserPlatform();

  const [searchQuery, setSearchQuery] = useState("");
  const [showChatMode, setShowChatMode] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content: "Jambo! I am Ask Haki, your contextual guide inside HAKI. I help you discover journeys, required forms, and official procedures.",
    },
  ]);

  const [isPending, setIsPending] = useState(false);
  const trpcUtils = trpc.useUtils();

  // Instant Intent/Journey Search
  const { data: searchResults, isLoading: isSearchLoading } = trpc.humanIntent.suggestIntents.useQuery(
    { query: searchQuery },
    { enabled: searchQuery.trim().length > 1 }
  );

  // Contextual guidance suggestions based on active page route
  interface ContextAction {
    label: string;
    href: string;
    isExternal?: boolean;
  }

  const getContextualGuidance = (): { title: string; subtitle: string; actions: ContextAction[] } => {
    if (location.startsWith("/emergency")) {
      return {
        title: "Emergency Context Guide",
        subtitle: "Quick actions for urgent Kenya hotlines",
        actions: [
          { label: "Call Police (999/112)", href: "tel:999", isExternal: true },
          { label: "Red Cross Ambulance (1199)", href: "tel:1199", isExternal: true },
          { label: "Child Protection Hotline (116)", href: "tel:116", isExternal: true },
          { label: "Gender Violence Support (1195)", href: "tel:1195", isExternal: true },
          { label: "Free Legal Aid (0800 720 434)", href: "tel:0800720434", isExternal: true },
        ],
      };
    }
    if (location.startsWith("/cipe")) {
      return {
        title: "Civic Participation Guide",
        subtitle: "Have your say on current Kenyan policies",
        actions: [
          { label: "Browse Active Bills & Acts", href: "/cipe" },
          { label: "Submit Public Memorandum", href: "/cipe" },
          { label: "View County Consultations", href: "/cipe" },
          { label: "Track Citizen Petitions", href: "/cipe" },
        ],
      };
    }
    if (location.startsWith("/notices")) {
      return {
        title: "Public Notices Guide",
        subtitle: "Official gazette & government alerts",
        actions: [
          { label: "Business & Statutory Notices", href: "/notices" },
          { label: "Health & Public Safety", href: "/notices" },
          { label: "County Gazette Announcements", href: "/notices" },
        ],
      };
    }
    if (location.startsWith("/partners") || location.startsWith("/business")) {
      return {
        title: "Business & Partner Guide",
        subtitle: "Directory of verified service providers",
        actions: [
          { label: "Find Legal Practitioners", href: "/partners" },
          { label: "Search Accounting & Tax", href: "/directory/search" },
          { label: "Verified Service Providers", href: "/directory" },
        ],
      };
    }
    // Life Services (the /browse hub) and its guided journey pages
    // (/knowledge/services/:slug) are a deliberately self-contained
    // experience -- Public Participation (CIPE) must never surface here,
    // even as a passing suggestion, since it's a different system with a
    // different purpose (civic consultations/petitions, not personal
    // government services). This branch exists specifically so these
    // routes never fall through to the generic default below, which does
    // list CIPE.
    if (location.startsWith("/browse") || location.startsWith("/knowledge/services")) {
      return {
        title: "Life Services Guide",
        subtitle: "Find the real, step-by-step process for your situation",
        actions: [
          { label: "Browse Life Services", href: "/browse" },
          { label: "Replace a Lost ID Card", href: "/knowledge/services/ke-svc-national-id-replacement" },
          { label: "Apply for or Renew a Passport", href: "/knowledge/services/ke-svc-passport-application" },
          { label: "Report an Emergency", href: "/emergency" },
        ],
      };
    }
    return {
      title: "What would you like to do today?",
      subtitle: "Select a guided journey or search verified procedures",
      // These used to route straight into open-ended chat even though real,
      // verified workflows already exist for every one of them (ke-svc-national-id-
      // replacement, ke-svc-passport-application, ke-svc-business-name-registration)
      // -- the exact dead-end the Browse and Life Events fixes addressed elsewhere.
      // Linking directly here since this list is static, not data-driven.
      actions: [
        { label: "Replace a Lost ID Card", href: "/knowledge/services/ke-svc-national-id-replacement" },
        { label: "Apply for or Renew a Passport", href: "/knowledge/services/ke-svc-passport-application" },
        { label: "Register a Business Name", href: "/knowledge/services/ke-svc-business-name-registration" },
        { label: "Report an Emergency", href: "/emergency" },
        { label: "Public Participation (CIPE)", href: "/cipe" },
        { label: "Search Official Gazette Notices", href: "/notices" },
      ],
    };
  };

  const contextGuide = getContextualGuidance();

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || isPending) return;

    const userMsg = { role: "user" as const, content: text };
    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setIsPending(true);

    try {
      const suggestions = await trpcUtils.humanIntent.suggestIntents.fetch({ query: text });
      let responseText = "";
      if (suggestions && suggestions.length > 0) {
        const top = suggestions[0];
        responseText = `Found matching journey: "${top.label}" (${top.category}). ${top.description}`;
      } else {
        responseText = `I searched internal HAKI records for "${text}" in ${userCounty}. Try exploring "Services" or dialing emergency hotlines if urgent.`;
      }
      setChatMessages((prev) => [...prev, { role: "assistant", content: responseText }]);
    } catch {
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: `You can search public workflows or view verified guides for ${userCounty}.` },
      ]);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
      {/* Active Journey Continuity Panel */}
      {activeJourney && (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 text-[10px]">
              Active Journey
            </Badge>
            <span className="text-[10px] text-muted-foreground font-mono">
              {activeJourney.progressPercentage}%
            </span>
          </div>
          <div>
            <p className="font-semibold text-xs text-foreground line-clamp-1">{activeJourney.title}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Step {activeJourney.currentStepIndex + 1} of {activeJourney.totalSteps}
            </p>
          </div>
          <Progress value={activeJourney.progressPercentage} className="h-1.5" />
          <Button asChild size="sm" className="w-full h-7 text-xs bg-primary text-primary-foreground">
            <Link href={`/journey/${activeJourney.id}`}>
              Resume Journey <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Link>
          </Button>
        </div>
      )}

      {/* Search Before Chat — Instant Internal Intent Search */}
      <div className="space-y-2">
        <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
          Search Platform Journeys
        </label>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="e.g. ID replacement, business permit, HELB..."
            className="pl-8 h-8 text-xs bg-background"
          />
        </div>

        {/* Instant Search Results */}
        {searchQuery.trim().length > 1 && (
          <div className="rounded-xl border border-border bg-background p-2.5 space-y-2">
            <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
              Internal Search Results
            </span>
            {isSearchLoading ? (
              <div className="flex items-center gap-1.5 text-muted-foreground text-[11px] py-1">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Searching platform...
              </div>
            ) : searchResults && searchResults.length > 0 ? (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {searchResults.map((item: any) => (
                  <Link key={item.slug} href={`/intents/${item.slug}`}>
                    <div className="p-2 rounded-lg border border-border/60 hover:bg-muted/50 transition-colors cursor-pointer space-y-0.5">
                      <p className="font-semibold text-xs text-foreground">{item.label}</p>
                      <p className="text-[11px] text-muted-foreground line-clamp-2">{item.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">No direct journey match found. You can ask below or browse services.</p>
            )}
          </div>
        )}
      </div>

      {/* Guided Discovery Panel (Context-Aware) */}
      <div className="rounded-xl border border-border/70 bg-muted/20 p-3 space-y-2.5">
        <div>
          <h4 className="font-bold text-xs text-foreground flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            {contextGuide.title}
          </h4>
          <p className="text-[11px] text-muted-foreground mt-0.5">{contextGuide.subtitle}</p>
        </div>

        <div className="flex flex-col gap-1.5">
          {contextGuide.actions.map((act, idx) => (
            act.isExternal ? (
              <a
                key={idx}
                href={act.href}
                className="p-2 rounded-lg bg-background border border-border/60 hover:border-primary/50 text-[11px] font-medium text-foreground flex items-center justify-between transition-colors"
              >
                <span>{act.label}</span>
                <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0" />
              </a>
            ) : (
              <Link key={idx} href={act.href}>
                <div className="p-2 rounded-lg bg-background border border-border/60 hover:border-primary/50 text-[11px] font-medium text-foreground flex items-center justify-between transition-colors cursor-pointer">
                  <span>{act.label}</span>
                  <ChevronRight className="h-3 w-3 text-muted-foreground shrink-0" />
                </div>
              </Link>
            )
          ))}
        </div>
      </div>

      {/* Active County Context */}
      <div className="flex items-center justify-between p-2.5 rounded-lg border border-border/60 bg-background">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" />
          <span className="font-medium text-xs">County Workspace:</span>
        </div>
        <select
          value={userCounty}
          onChange={(e) => setUserCounty(e.target.value)}
          className="bg-transparent border border-border/60 rounded px-2 py-1 text-xs font-semibold cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary"
          aria-label="Select County Workspace"
        >
          <option value="Nairobi">Nairobi</option>
          <option value="Mombasa">Mombasa</option>
          <option value="Kisumu">Kisumu</option>
          <option value="Nakuru">Nakuru</option>
          <option value="Uasin Gishu">Uasin Gishu</option>
          <option value="Kiambu">Kiambu</option>
          <option value="Machakos">Machakos</option>
          <option value="All 47 Counties">All 47 Counties</option>
        </select>
      </div>

      {/* Expandable Conversational Chat (Fallback Option) */}
      <div className="border-t border-border/60 pt-3">
        <button
          onClick={() => setShowChatMode((v) => !v)}
          className="w-full flex items-center justify-between text-xs font-bold text-foreground py-1 hover:text-primary transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5 text-primary" />
            Custom Question (Fallback Chat)
          </span>
          <span className="text-[10px] text-muted-foreground">{showChatMode ? "Hide" : "Expand"}</span>
        </button>

        {showChatMode && (
          <div className="mt-2 rounded-xl border border-border/60 bg-muted/20 flex flex-col h-52 animate-in fade-in duration-200">
            <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
              {chatMessages.map((m, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "p-2 rounded-lg max-w-[90%] text-[11px] leading-relaxed",
                    m.role === "user"
                      ? "bg-primary text-primary-foreground ml-auto"
                      : "bg-background border border-border/60 text-foreground"
                  )}
                >
                  {m.content}
                </div>
              ))}
              {isPending && (
                <div className="flex items-center gap-1.5 text-muted-foreground text-[11px] p-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Searching platform context...</span>
                </div>
              )}
            </div>
            <form onSubmit={handleSendChat} className="p-2 border-t border-border/40 flex gap-1.5">
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask a specific question..."
                className="h-7 text-xs bg-background"
              />
              <Button type="submit" size="icon-sm" className="shrink-0" disabled={isPending} aria-label="Send message">
                <Send className="h-3.5 w-3.5" />
              </Button>
            </form>
          </div>
        )}
      </div>

      {/* Saved Bookmarks Preview */}
      <div className="pt-2 border-t border-border/60">
        <div className="flex items-center justify-between mb-1.5">
          <span className="font-bold text-xs text-foreground flex items-center gap-1.5">
            <Bookmark className="h-3.5 w-3.5 text-primary" />
            <span>Saved Bookmarks ({savedItems.length})</span>
          </span>
        </div>
        {savedItems.length > 0 ? (
          <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
            {savedItems.slice(0, 4).map((item) => (
              <Link key={item.id} href={item.url}>
                <div className="p-2 rounded-lg border border-border/60 bg-background hover:bg-muted transition-colors flex items-center justify-between cursor-pointer">
                  <span className="truncate font-medium text-[11px]">{item.title}</span>
                  <ExternalLink className="h-3 w-3 text-muted-foreground shrink-0 ml-1" />
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground italic">No saved items yet.</p>
        )}
      </div>

      {/* Accessibility Quick Toggle */}
      <div className="pt-2 border-t border-border/60 flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
          <Eye className="h-3.5 w-3.5 text-primary" />
          <span>High Contrast</span>
        </span>
        <Button
          variant="outline"
          size="sm"
          className="h-6 text-[10px] px-2"
          onClick={() => updateAccessibilitySettings({ highContrast: !accessibilitySettings.highContrast })}
        >
          {accessibilitySettings.highContrast ? "Enabled" : "Disabled"}
        </Button>
      </div>
    </div>
  );
}

export default function DesktopWorkspaceDock() {
  const { aiDockOpen, setAiDockOpen } = useUserPlatform();
  const isDesktop = useIsDesktopDock();

  if (!aiDockOpen) {
    // No breakpoint gate here (previously `hidden lg:flex`) -- this is the
    // only entry point into Ask HAKI that existed at all below 1024px, and
    // it was invisible there. bottom-20 clears the mobile bottom nav
    // (h-16 + border) with room to spare, same offset the desktop button
    // already used relative to nothing below it. Always rendered here with
    // no dismiss/hide affordance of its own -- this is the one way in on
    // mobile, so there's nothing to collapse or minimize away.
    return (
      <div className="fixed right-4 bottom-20 z-30">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              onClick={() => setAiDockOpen(true)}
              className="shadow-xl bg-primary text-primary-foreground hover:bg-primary/90 gap-2 rounded-full px-4 py-2 text-xs font-semibold"
              aria-label="Open Ask Haki Context Guide"
            >
              <Sparkles className="h-4 w-4 animate-pulse text-amber-300" />
              <span>Ask Haki</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">Here to help, whenever you need it.</TooltipContent>
        </Tooltip>
      </div>
    );
  }

  // Undetermined on first paint (matchMedia hasn't run yet) -- render
  // nothing for one frame rather than guessing a shell, since desktop and
  // mobile use genuinely different components (aside vs. Sheet portal), not
  // just different CSS on the same markup.
  if (isDesktop === undefined) return null;

  if (isDesktop) {
    return (
      <aside
        tabIndex={-1}
        aria-label="Ask Haki & Workspace Dock"
        className="flex flex-col fixed right-0 top-14 bottom-0 w-80 xl:w-96 bg-card border-l border-border/80 shadow-2xl z-30 transition-all duration-300 overflow-hidden"
      >
        <div className="flex items-center justify-between p-3.5 border-b border-border/60 bg-muted/40">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Compass className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold leading-none font-display">Ask Haki</h3>
              <p className="text-[11px] text-muted-foreground mt-0.5">Contextual Platform Guide</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setAiDockOpen(false)}
            aria-label="Close Workspace Dock"
          >
            <PanelRightClose className="h-4 w-4" />
          </Button>
        </div>
        <AskHakiDockContent />
      </aside>
    );
  }

  return (
    <Sheet open onOpenChange={(open) => setAiDockOpen(open)}>
      <SheetContent side="bottom" className="h-[85vh] max-h-[85vh] p-0 flex flex-col gap-0" aria-label="Ask Haki & Workspace Dock">
        <SheetHeader className="flex-row items-center gap-2 border-b border-border/60 bg-muted/40 p-3.5 space-y-0">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Compass className="h-4 w-4" />
          </div>
          <div className="text-left">
            <SheetTitle className="text-xs font-bold leading-none font-display">Ask Haki</SheetTitle>
            <p className="text-[11px] text-muted-foreground mt-0.5">Contextual Platform Guide</p>
          </div>
        </SheetHeader>
        <AskHakiDockContent />
      </SheetContent>
    </Sheet>
  );
}
