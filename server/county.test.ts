/**
 * Tests for county-level InstitutionCard filter:
 * - getCountyOffices tRPC procedure (returns offices for valid key, empty array for unknown key)
 * - County data resolution priority (DB county office > prop fallback)
 * - Institution name → key mapping logic
 * - localStorage persistence behaviour (pure function tests)
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { TrpcContext } from "./_core/context";

// ─── Mock getDb ────────────────────────────────────────────────────────────────
vi.mock("./db", () => ({
  getDb: vi.fn(),
}));
import { getDb } from "./db";
import { journeyRouter } from "./routers/journey";

// ─── Context helpers ───────────────────────────────────────────────────────────
function makePublicCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as unknown as TrpcContext["res"],
  };
}

// ─── Mock county office records ────────────────────────────────────────────────
const MOCK_NAIROBI_OFFICE = {
  id: 1,
  institutionKey: "civil_registration",
  institutionName: "Civil Registration Department — Nairobi",
  county: "Nairobi",
  officeAddress: "Sheria House, Harambee Avenue, Nairobi CBD",
  phoneNumber: "0800 723 777",
  officeHours: "8:00 AM – 5:00 PM, Mon–Fri",
  trafficLevel: "high",
  avgWaitMinutes: 90,
  serviceRate: 72,
  bestTimeToVisit: "7:00 AM – 9:00 AM",
  peakHours: "10:00 AM – 2:00 PM",
  website: "https://www.civilregistration.go.ke",
  notes: "Arrive early; queues form before opening.",
  isHeadOffice: true,
  createdAt: new Date("2024-01-01"),
};

const MOCK_MOMBASA_OFFICE = {
  id: 2,
  institutionKey: "civil_registration",
  institutionName: "Civil Registration Department — Mombasa",
  county: "Mombasa",
  officeAddress: "Mombasa County Government Complex",
  phoneNumber: "041 222 1234",
  officeHours: "8:00 AM – 4:30 PM, Mon–Fri",
  trafficLevel: "moderate",
  avgWaitMinutes: 45,
  serviceRate: 85,
  bestTimeToVisit: "8:00 AM – 10:00 AM",
  peakHours: "11:00 AM – 1:00 PM",
  website: null,
  notes: null,
  isHeadOffice: false,
  createdAt: new Date("2024-01-01"),
};

// ─── Shared mock DB builder ────────────────────────────────────────────────────
function makeMockDb(returnValue: unknown[] = []) {
  const chainable = {
    select: vi.fn().mockReturnThis(),
    selectDistinct: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockResolvedValue(returnValue),
    limit: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockResolvedValue(undefined),
    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
  };
  return chainable;
}

// ─── getCountyOffices procedure tests ─────────────────────────────────────────
describe("journeyRouter.getCountyOffices", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns county offices for a valid institution key", async () => {
    const mockDb = makeMockDb([MOCK_NAIROBI_OFFICE, MOCK_MOMBASA_OFFICE]);
    (getDb as ReturnType<typeof vi.fn>).mockResolvedValue(mockDb);

    const caller = journeyRouter.createCaller(makePublicCtx());
    const result = await caller.getCountyOffices({ institutionKey: "civil_registration" });

    expect(result).toHaveLength(2);
    expect(result[0].county).toBe("Nairobi");
    expect(result[1].county).toBe("Mombasa");
  });

  it("returns empty array for an unknown institution key", async () => {
    const mockDb = makeMockDb([]);
    (getDb as ReturnType<typeof vi.fn>).mockResolvedValue(mockDb);

    const caller = journeyRouter.createCaller(makePublicCtx());
    const result = await caller.getCountyOffices({ institutionKey: "unknown_institution" });

    expect(result).toEqual([]);
  });

  it("returns empty array when DB is unavailable", async () => {
    (getDb as ReturnType<typeof vi.fn>).mockResolvedValue(null);

    const caller = journeyRouter.createCaller(makePublicCtx());
    const result = await caller.getCountyOffices({ institutionKey: "civil_registration" });

    expect(result).toEqual([]);
  });

  it("returns head office record with isHeadOffice=true", async () => {
    const mockDb = makeMockDb([MOCK_NAIROBI_OFFICE]);
    (getDb as ReturnType<typeof vi.fn>).mockResolvedValue(mockDb);

    const caller = journeyRouter.createCaller(makePublicCtx());
    const result = await caller.getCountyOffices({ institutionKey: "civil_registration" });

    expect(result[0].isHeadOffice).toBe(true);
  });

  it("returns all expected fields for a county office record", async () => {
    const mockDb = makeMockDb([MOCK_MOMBASA_OFFICE]);
    (getDb as ReturnType<typeof vi.fn>).mockResolvedValue(mockDb);

    const caller = journeyRouter.createCaller(makePublicCtx());
    const result = await caller.getCountyOffices({ institutionKey: "civil_registration" });

    const office = result[0];
    expect(office).toHaveProperty("institutionKey");
    expect(office).toHaveProperty("institutionName");
    expect(office).toHaveProperty("county");
    expect(office).toHaveProperty("officeAddress");
    expect(office).toHaveProperty("officeHours");
    expect(office).toHaveProperty("trafficLevel");
    expect(office).toHaveProperty("bestTimeToVisit");
    expect(office).toHaveProperty("peakHours");
    expect(office).toHaveProperty("isHeadOffice");
  });
});

// ─── County data resolution priority tests ────────────────────────────────────
describe("County data resolution priority", () => {
  /**
   * These tests verify the resolution logic that InstitutionCard uses:
   * county office data (from DB) overrides prop defaults.
   * We test the pure logic extracted from the component.
   */

  type CountyOffice = {
    institutionName?: string;
    officeAddress?: string | null;
    officeHours?: string | null;
    trafficLevel?: string | null;
    avgWaitMinutes?: number | null;
    bestTimeToVisit?: string | null;
    peakHours?: string | null;
    phoneNumber?: string | null;
    website?: string | null;
    isHeadOffice?: boolean;
  };

  function resolveDisplayValues(
    activeOffice: CountyOffice | null,
    props: {
      name: string;
      location?: string;
      openHours?: string;
      trafficLevel?: string;
      avgWaitMinutes?: number;
      bestTimeToVisit?: string;
      peakHours?: string;
      phone?: string;
      website?: string;
    }
  ) {
    return {
      displayName: activeOffice?.institutionName ?? props.name,
      displayLocation: activeOffice?.officeAddress ?? props.location,
      displayOpenHours: activeOffice?.officeHours ?? props.openHours,
      displayTrafficLevel: activeOffice?.trafficLevel ?? props.trafficLevel,
      displayAvgWait: activeOffice?.avgWaitMinutes ?? props.avgWaitMinutes,
      displayBestTime: activeOffice?.bestTimeToVisit ?? props.bestTimeToVisit,
      displayPeakHours: activeOffice?.peakHours ?? props.peakHours,
      displayPhone: activeOffice?.phoneNumber ?? props.phone,
      displayWebsite: activeOffice?.website ?? props.website,
      isHeadOffice: activeOffice?.isHeadOffice ?? false,
    };
  }

  it("uses county office data when a county is selected", () => {
    const result = resolveDisplayValues(MOCK_MOMBASA_OFFICE, {
      name: "Civil Registration Department",
      location: "Sheria House, Nairobi",
      openHours: "8:00 AM – 5:00 PM",
      trafficLevel: "high",
      bestTimeToVisit: "7:00 AM – 9:00 AM",
    });

    expect(result.displayName).toBe("Civil Registration Department — Mombasa");
    expect(result.displayLocation).toBe("Mombasa County Government Complex");
    expect(result.displayOpenHours).toBe("8:00 AM – 4:30 PM, Mon–Fri");
    expect(result.displayTrafficLevel).toBe("moderate");
    expect(result.displayBestTime).toBe("8:00 AM – 10:00 AM");
    expect(result.isHeadOffice).toBe(false);
  });

  it("falls back to prop defaults when no county office is selected", () => {
    const result = resolveDisplayValues(null, {
      name: "Civil Registration Department",
      location: "Sheria House, Nairobi",
      openHours: "8:00 AM – 5:00 PM",
      trafficLevel: "high",
      bestTimeToVisit: "7:00 AM – 9:00 AM",
      phone: "0800 723 777",
    });

    expect(result.displayName).toBe("Civil Registration Department");
    expect(result.displayLocation).toBe("Sheria House, Nairobi");
    expect(result.displayOpenHours).toBe("8:00 AM – 5:00 PM");
    expect(result.displayTrafficLevel).toBe("high");
    expect(result.displayBestTime).toBe("7:00 AM – 9:00 AM");
    expect(result.displayPhone).toBe("0800 723 777");
    expect(result.isHeadOffice).toBe(false);
  });

  it("county office phone overrides prop phone", () => {
    const result = resolveDisplayValues(MOCK_NAIROBI_OFFICE, {
      name: "Civil Registration",
      phone: "0700 000 000",
    });
    expect(result.displayPhone).toBe("0800 723 777");
  });

  it("county office website overrides prop website", () => {
    const result = resolveDisplayValues(MOCK_NAIROBI_OFFICE, {
      name: "Civil Registration",
      website: "https://old-website.go.ke",
    });
    expect(result.displayWebsite).toBe("https://www.civilregistration.go.ke");
  });

  it("null county office website falls through to prop website", () => {
    const result = resolveDisplayValues(MOCK_MOMBASA_OFFICE, {
      name: "Civil Registration",
      website: "https://www.civilregistration.go.ke",
    });
    // MOCK_MOMBASA_OFFICE.website is null, so prop website should be used
    expect(result.displayWebsite).toBe("https://www.civilregistration.go.ke");
  });

  it("head office badge is true for head office record", () => {
    const result = resolveDisplayValues(MOCK_NAIROBI_OFFICE, {
      name: "Civil Registration",
    });
    expect(result.isHeadOffice).toBe(true);
  });
});

// ─── Institution name → key mapping tests ─────────────────────────────────────
describe("Institution name to key mapping", () => {
  // Replicate the mapping logic from JourneyView
  const INSTITUTION_KEY_MAP: Record<string, string> = {
    "civil registration department": "civil_registration",
    "civil registration": "civil_registration",
    "department of immigration": "immigration",
    "immigration": "immigration",
    "ministry of labour and social protection": "labour",
    "ministry of labour": "labour",
    "labour": "labour",
    "employment and labour relations court (elrc)": "elrc",
    "elrc": "elrc",
    "kenya revenue authority (kra)": "kra",
    "kenya revenue authority": "kra",
    "kra": "kra",
    "social health authority (sha)": "sha",
    "social health authority": "sha",
    "sha": "sha",
    "higher education loans board (helb)": "helb",
    "higher education loans board": "helb",
    "helb": "helb",
  };

  function getInstitutionKey(name: string | null | undefined): string | undefined {
    if (!name) return undefined;
    return INSTITUTION_KEY_MAP[name.toLowerCase().trim()];
  }

  it("maps 'Civil Registration Department' to 'civil_registration'", () => {
    expect(getInstitutionKey("Civil Registration Department")).toBe("civil_registration");
  });

  it("maps 'Department of Immigration' to 'immigration'", () => {
    expect(getInstitutionKey("Department of Immigration")).toBe("immigration");
  });

  it("maps 'Ministry of Labour and Social Protection' to 'labour'", () => {
    expect(getInstitutionKey("Ministry of Labour and Social Protection")).toBe("labour");
  });

  it("maps 'Employment and Labour Relations Court (ELRC)' to 'elrc'", () => {
    expect(getInstitutionKey("Employment and Labour Relations Court (ELRC)")).toBe("elrc");
  });

  it("maps 'Kenya Revenue Authority (KRA)' to 'kra'", () => {
    expect(getInstitutionKey("Kenya Revenue Authority (KRA)")).toBe("kra");
  });

  it("maps 'Social Health Authority (SHA)' to 'sha'", () => {
    expect(getInstitutionKey("Social Health Authority (SHA)")).toBe("sha");
  });

  it("maps 'Higher Education Loans Board (HELB)' to 'helb'", () => {
    expect(getInstitutionKey("Higher Education Loans Board (HELB)")).toBe("helb");
  });

  it("maps 'HELB' (short form) to 'helb'", () => {
    expect(getInstitutionKey("HELB")).toBe("helb");
  });

  it("returns undefined for unknown institution names", () => {
    expect(getInstitutionKey("Hospital / Health Facility")).toBeUndefined();
    expect(getInstitutionKey("eCitizen Portal")).toBeUndefined();
    expect(getInstitutionKey("Self")).toBeUndefined();
  });

  it("returns undefined for null or empty input", () => {
    expect(getInstitutionKey(null)).toBeUndefined();
    expect(getInstitutionKey(undefined)).toBeUndefined();
    expect(getInstitutionKey("")).toBeUndefined();
  });

  it("is case-insensitive", () => {
    expect(getInstitutionKey("civil REGISTRATION department")).toBe("civil_registration");
    expect(getInstitutionKey("KRA")).toBe("kra");
    expect(getInstitutionKey("helb")).toBe("helb");
  });

  it("trims whitespace before lookup", () => {
    expect(getInstitutionKey("  KRA  ")).toBe("kra");
    expect(getInstitutionKey("  HELB  ")).toBe("helb");
  });
});

// ─── County preference persistence logic tests ────────────────────────────────
// These tests use an in-memory store to simulate localStorage behaviour
// (vitest runs in Node.js where window.localStorage is unavailable).
describe("County preference persistence logic", () => {
  // In-memory mock of localStorage
  let store: Record<string, string> = {};
  const COUNTY_STORAGE_KEY = "haki_preferred_county";

  function getStoredCounty(): string | null {
    return store[COUNTY_STORAGE_KEY] ?? null;
  }

  function setStoredCounty(county: string): void {
    store[COUNTY_STORAGE_KEY] = county;
  }

  function removeStoredCounty(): void {
    delete store[COUNTY_STORAGE_KEY];
  }

  beforeEach(() => {
    store = {}; // reset between tests
  });

  it("stores county preference", () => {
    setStoredCounty("Mombasa");
    expect(getStoredCounty()).toBe("Mombasa");
  });

  it("retrieves stored county preference", () => {
    store[COUNTY_STORAGE_KEY] = "Kisumu";
    expect(getStoredCounty()).toBe("Kisumu");
  });

  it("returns null when no county is stored", () => {
    removeStoredCounty();
    expect(getStoredCounty()).toBeNull();
  });

  it("overwrites previous county preference", () => {
    setStoredCounty("Nairobi");
    setStoredCounty("Nakuru");
    expect(getStoredCounty()).toBe("Nakuru");
  });

  it("preferredCounty prop takes precedence over stored county", () => {
    // Simulate InstitutionCard initialisation logic
    store[COUNTY_STORAGE_KEY] = "Nairobi";
    const preferredCounty = "Mombasa"; // from user profile
    const storedCounty = getStoredCounty();
    // Component logic: if preferredCounty prop is provided, use it
    const initialCounty = preferredCounty ?? storedCounty ?? "";
    expect(initialCounty).toBe("Mombasa");
  });

  it("falls back to stored county when no preferredCounty prop", () => {
    store[COUNTY_STORAGE_KEY] = "Kisumu";
    const preferredCounty: string | undefined = undefined;
    const storedCounty = getStoredCounty();
    const initialCounty = preferredCounty ?? storedCounty ?? "";
    expect(initialCounty).toBe("Kisumu");
  });

  it("falls back to empty string when neither prop nor stored county set", () => {
    removeStoredCounty();
    const preferredCounty: string | undefined = undefined;
    const storedCounty = getStoredCounty();
    const initialCounty = preferredCounty ?? storedCounty ?? "";
    expect(initialCounty).toBe("");
  });
});
