import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";

export interface ActiveJourneyContext {
  id: number | string;
  title: string;
  code?: string;
  currentStepIndex: number;
  totalSteps: number;
  progressPercentage: number;
  workflowSlug?: string;
  lastUpdated?: string;
}

export interface ActiveIntentContext {
  slug: string;
  title: string;
  category?: string;
}

export interface SavedItem {
  id: string;
  title: string;
  url: string;
  type: "search" | "workflow" | "organisation" | "law" | "article" | "opportunity" | "event";
  savedAt: string;
}

export interface RecentOrg {
  slug: string;
  name: string;
  orgType?: string;
  trustScore?: number;
  visitedAt: string;
}

export interface AccessibilitySettings {
  highContrast: boolean;
  reducedMotion: boolean;
  largeText: boolean;
  fontScale: "normal" | "large" | "xlarge";
  screenReaderOptimized: boolean;
}

export interface UserPlatformContextType {
  // Context state
  activeJourney: ActiveJourneyContext | null;
  setActiveJourney: (journey: ActiveJourneyContext | null) => void;
  activeIntent: ActiveIntentContext | null;
  setActiveIntent: (intent: ActiveIntentContext | null) => void;
  recentOrganisations: RecentOrg[];
  addRecentOrganisation: (org: Omit<RecentOrg, "visitedAt">) => void;
  searchHistory: string[];
  addSearchQuery: (query: string) => void;
  clearSearchHistory: () => void;
  savedItems: SavedItem[];
  toggleSaveItem: (item: Omit<SavedItem, "savedAt">) => void;
  isItemSaved: (id: string) => boolean;
  userCounty: string;
  setUserCounty: (county: string) => void;
  aiDockOpen: boolean;
  setAiDockOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  accessibilitySettings: AccessibilitySettings;
  updateAccessibilitySettings: (settings: Partial<AccessibilitySettings>) => void;
  unreadNoticesCount: number;
  setUnreadNoticesCount: (count: number) => void;
}

const STORAGE_KEYS = {
  JOURNEY: "haki_platform_active_journey",
  INTENT: "haki_platform_active_intent",
  RECENT_ORGS: "haki_platform_recent_orgs",
  SEARCH_HISTORY: "haki_platform_search_history",
  SAVED_ITEMS: "haki_platform_saved_items",
  COUNTY: "haki_platform_user_county",
  A11Y: "haki_platform_accessibility",
};

const defaultA11ySettings: AccessibilitySettings = {
  highContrast: false,
  reducedMotion: false,
  largeText: false,
  fontScale: "normal",
  screenReaderOptimized: false,
};

const UserPlatformContext = createContext<UserPlatformContextType | undefined>(undefined);

export function UserPlatformProvider({ children }: { children: React.ReactNode }) {
  // Active Journey state
  const [activeJourney, setActiveJourneyState] = useState<ActiveJourneyContext | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.JOURNEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Active Intent state
  const [activeIntent, setActiveIntentState] = useState<ActiveIntentContext | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.INTENT);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Recent Organisations
  const [recentOrganisations, setRecentOrganisations] = useState<RecentOrg[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.RECENT_ORGS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Search History
  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SEARCH_HISTORY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Saved Bookmarks
  const [savedItems, setSavedItems] = useState<SavedItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SAVED_ITEMS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // User County
  const [userCounty, setUserCountyState] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEYS.COUNTY) || "Nairobi";
  });

  // AI Dock State
  const [aiDockOpen, setAiDockOpen] = useState<boolean>(false);

  // Unread Notices Count
  const [unreadNoticesCount, setUnreadNoticesCount] = useState<number>(2);

  // Accessibility Settings
  const [accessibilitySettings, setAccessibilitySettings] = useState<AccessibilitySettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.A11Y);
      return saved ? { ...defaultA11ySettings, ...JSON.parse(saved) } : defaultA11ySettings;
    } catch {
      return defaultA11ySettings;
    }
  });

  // Effect: Sync active journey to localStorage
  const setActiveJourney = useCallback((journey: ActiveJourneyContext | null) => {
    setActiveJourneyState(journey);
    if (journey) {
      localStorage.setItem(STORAGE_KEYS.JOURNEY, JSON.stringify(journey));
    } else {
      localStorage.removeItem(STORAGE_KEYS.JOURNEY);
    }
  }, []);

  // Effect: Sync active intent
  const setActiveIntent = useCallback((intent: ActiveIntentContext | null) => {
    setActiveIntentState(intent);
    if (intent) {
      localStorage.setItem(STORAGE_KEYS.INTENT, JSON.stringify(intent));
    } else {
      localStorage.removeItem(STORAGE_KEYS.INTENT);
    }
  }, []);

  // Add Recent Organisation
  const addRecentOrganisation = useCallback((org: Omit<RecentOrg, "visitedAt">) => {
    setRecentOrganisations((prev) => {
      const filtered = prev.filter((o) => o.slug !== org.slug);
      const updated = [{ ...org, visitedAt: new Date().toISOString() }, ...filtered].slice(0, 10);
      localStorage.setItem(STORAGE_KEYS.RECENT_ORGS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Add Search Query
  const addSearchQuery = useCallback((query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchHistory((prev) => {
      if (prev[0] === trimmed) return prev;
      const filtered = prev.filter((q) => q.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 15);
      localStorage.setItem(STORAGE_KEYS.SEARCH_HISTORY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Clear Search History
  const clearSearchHistory = useCallback(() => {
    setSearchHistory([]);
    localStorage.removeItem(STORAGE_KEYS.SEARCH_HISTORY);
  }, []);

  // Toggle Save Item
  const toggleSaveItem = useCallback((item: Omit<SavedItem, "savedAt">) => {
    setSavedItems((prev) => {
      const exists = prev.some((i) => i.id === item.id);
      let updated: SavedItem[];
      if (exists) {
        updated = prev.filter((i) => i.id !== item.id);
      } else {
        updated = [{ ...item, savedAt: new Date().toISOString() }, ...prev];
      }
      localStorage.setItem(STORAGE_KEYS.SAVED_ITEMS, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const isItemSaved = useCallback((id: string) => {
    return savedItems.some((i) => i.id === id);
  }, [savedItems]);

  const setUserCounty = useCallback((county: string) => {
    setUserCountyState(county);
    localStorage.setItem(STORAGE_KEYS.COUNTY, county);
  }, []);

  const updateAccessibilitySettings = useCallback((partial: Partial<AccessibilitySettings>) => {
    setAccessibilitySettings((prev) => {
      const updated = { ...prev, ...partial };
      localStorage.setItem(STORAGE_KEYS.A11Y, JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Apply high contrast & font scaling to root HTML tag
  useEffect(() => {
    const root = document.documentElement;
    if (accessibilitySettings.highContrast) {
      root.classList.add("high-contrast");
    } else {
      root.classList.remove("high-contrast");
    }

    if (accessibilitySettings.reducedMotion) {
      root.classList.add("reduce-motion");
    } else {
      root.classList.remove("reduce-motion");
    }

    if (accessibilitySettings.fontScale === "large") {
      root.style.fontSize = "18px";
    } else if (accessibilitySettings.fontScale === "xlarge") {
      root.style.fontSize = "20px";
    } else {
      root.style.fontSize = "16px";
    }
  }, [accessibilitySettings]);

  const value = useMemo(() => ({
    activeJourney,
    setActiveJourney,
    activeIntent,
    setActiveIntent,
    recentOrganisations,
    addRecentOrganisation,
    searchHistory,
    addSearchQuery,
    clearSearchHistory,
    savedItems,
    toggleSaveItem,
    isItemSaved,
    userCounty,
    setUserCounty,
    aiDockOpen,
    setAiDockOpen,
    accessibilitySettings,
    updateAccessibilitySettings,
    unreadNoticesCount,
    setUnreadNoticesCount,
  }), [
    activeJourney,
    setActiveJourney,
    activeIntent,
    setActiveIntent,
    recentOrganisations,
    addRecentOrganisation,
    searchHistory,
    addSearchQuery,
    clearSearchHistory,
    savedItems,
    toggleSaveItem,
    isItemSaved,
    userCounty,
    setUserCounty,
    aiDockOpen,
    setAiDockOpen,
    accessibilitySettings,
    updateAccessibilitySettings,
    unreadNoticesCount,
    setUnreadNoticesCount,
  ]);

  return (
    <UserPlatformContext.Provider value={value}>
      {children}
    </UserPlatformContext.Provider>
  );
}

export function useUserPlatform() {
  const context = useContext(UserPlatformContext);
  if (!context) {
    throw new Error("useUserPlatform must be used within a UserPlatformProvider");
  }
  return context;
}
