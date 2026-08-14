import { z } from "zod";
import { publicProcedure, protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { platformNotifications, businessProfiles, organizationAnnouncementEvents } from "../../drizzle/schema";
import { eq, desc, and, sql } from "drizzle-orm";
import { SAMPLE_BUSINESSES } from "../seeds/businesses";
import { dispatchRealtimeNotification } from "../_core/realtimeNotifications";

export interface NotificationItem {
  id: number;
  userId: number;
  category: "general" | "business";
  notificationType: string;
  title: string;
  body: string;
  isRead: boolean;
  isArchived?: boolean;
  entityType?: string | null;
  entityId?: string | null;
  actionUrl?: string | null;
  priority: "low" | "normal" | "high" | "urgent";
  createdAt: string;
  updatedAt: string;
}

export interface BusinessAnnouncementDetail {
  id: number;
  businessProfileId: number;
  businessName: string;
  businessLogoUrl: string;
  isVerified: boolean;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  coverImageUrl?: string;
  industry?: string;
  profileSlug?: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  imageUrl?: string;
  attachments?: { name: string; url: string; size: string }[];
  websiteUrl: string;
  contactEmail: string;
  contactPhone: string;
  county: string;
  physicalAddress: string;
  
  // Analytics Metrics
  deliveryCount: number;
  viewsCount: number;
  uniqueViewersCount: number;
  readCompletionCount: number;
  clickThroughCount: number;
  totalTimeSpentSeconds: number;
  returningViewsCount: number;
  publishedAt: string;
}

const ANNOUNCEMENT_EVENT_LOG: Array<{
  announcementId: number;
  eventType: "view" | "read_completion" | "click_through" | "time_spent";
  durationSeconds?: number;
  sessionToken?: string;
  recordedAt: Date;
}> = [];

async function resolveAnnouncementBranding(announcement: BusinessAnnouncementDetail): Promise<BusinessAnnouncementDetail> {
  const profileId = announcement.businessProfileId;
  let companyData: any = null;

  try {
    const db = await getDb();
    if (db) {
      const rows = await db.select().from(businessProfiles).where(eq(businessProfiles.id, profileId));
      if (rows && rows.length > 0) {
        companyData = rows[0];
      }
    }
  } catch (err) {
    console.warn("[resolveAnnouncementBranding] DB query fallback used:", (err as Error).message);
  }

  if (!companyData) {
    const sampleIndex = (profileId && profileId > 0) ? profileId - 1 : 0;
    companyData = SAMPLE_BUSINESSES[sampleIndex] || SAMPLE_BUSINESSES[0];
  }

  const defaultColorsBySlug: Record<string, { primary: string; secondary: string; accent: string }> = {
    "safbuild-construction": { primary: "#d97706", secondary: "#78350f", accent: "#b45309" },
    "muthokinjo-hardware": { primary: "#16a34a", secondary: "#14532d", accent: "#22c55e" },
    "safaricom-plc": { primary: "#15803d", secondary: "#14532d", accent: "#16a34a" },
    "kcb-bank-kenya": { primary: "#0284c7", secondary: "#0c4a6e", accent: "#38bdf8" },
    "nairobi-agri-logistics": { primary: "#059669", secondary: "#064e3b", accent: "#10b981" },
  };

  const slug = companyData?.slug || "safbuild-construction";
  const preset = defaultColorsBySlug[slug] || { primary: "#0f172a", secondary: "#1e293b", accent: "#f59e0b" };

  const primaryColor = companyData?.primaryColor || preset.primary;
  const secondaryColor = companyData?.secondaryColor || preset.secondary;
  const accentColor = companyData?.accentColor || preset.accent;
  const isVerified = companyData?.verificationStatus === "verified" || companyData?.claimStatus === "verified" || companyData?.isVerified || true;

  return {
    ...announcement,
    businessName: companyData?.name || announcement.businessName,
    businessLogoUrl: companyData?.logoUrl || announcement.businessLogoUrl,
    isVerified,
    primaryColor,
    secondaryColor,
    accentColor,
    coverImageUrl: companyData?.coverImageUrl || announcement.imageUrl,
    industry: companyData?.industry || companyData?.category || "General Business",
    profileSlug: slug,
    websiteUrl: companyData?.websiteUrl || announcement.websiteUrl,
    contactEmail: companyData?.contactEmail || announcement.contactEmail,
    contactPhone: companyData?.contactPhone || announcement.contactPhone,
    county: companyData?.county || announcement.county,
    physicalAddress: companyData?.physicalAddress || announcement.physicalAddress,
  };
}

const SAMPLE_ANNOUNCEMENTS: BusinessAnnouncementDetail[] = [
  {
    id: 201,
    businessProfileId: 1,
    businessName: "SafBuild Construction & Supplies",
    businessLogoUrl: "https://images.unsplash.com/photo-1541888946425-d0fbb186a5b3?auto=format&fit=crop&w=200&q=80",
    isVerified: true,
    title: "SafBuild Construction & Supplies Verified (Level 3 NCA Accreditation)",
    category: "Company Verification & Compliance",
    summary: "SafBuild Construction has successfully passed Level 3 NCA Accreditation & Verified Business Badge evaluation by the Ministry of Public Works.",
    content: `SafBuild Construction & Supplies is proud to announce the formal award of National Construction Authority (NCA) Level 3 Building & Infrastructure Accreditation. 

This verification certifies our compliance with national safety standards, transparent local contractor pre-qualification frameworks, occupational health guidelines, and community grievance mechanisms.

### Key Verification Metrics:
- **NCA Contractor Class**: Building Works Class 3 (Unlimited commercial & residential height)
- **KRA Tax Compliance**: Valid Tax Compliance Certificate (TCC 2026/2027)
- **Safety Rating**: Zero lost-time incidents across 14 active site projects in Nairobi and Kiambu counties
- **Community Grievance Resolution**: 100% public consultation response rate on local tender notices

We invite local subcontractors, suppliers, and government agencies to review our open pre-qualification list for Q3/Q4 2026 upcoming infrastructure developments.`,
    imageUrl: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=1200&q=80",
    attachments: [
      { name: "NCA_Class3_Certificate_2026.pdf", url: "#", size: "1.4 MB" },
      { name: "SafBuild_Tender_Prequalification_Guide.pdf", url: "#", size: "2.8 MB" }
    ],
    websiteUrl: "https://safbuild.co.ke",
    contactEmail: "tenders@safbuild.co.ke",
    contactPhone: "+254 700 123 456",
    county: "Nairobi",
    physicalAddress: "SafBuild Towers, Commercial Street, Industrial Area, Nairobi",
    deliveryCount: 1850,
    viewsCount: 780,
    uniqueViewersCount: 690,
    readCompletionCount: 610,
    clickThroughCount: 312,
    totalTimeSpentSeconds: 31200,
    returningViewsCount: 140,
    publishedAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    id: 202,
    businessProfileId: 2,
    businessName: "Nairobi Agri-Logistics Hub",
    businessLogoUrl: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=200&q=80",
    isVerified: true,
    title: "New Directory Listing: Nairobi Agri-Logistics Hub (Embakasi Facility)",
    category: "Directory & Facility Launch",
    summary: "Nairobi Agri-Logistics Hub has opened state-of-the-art cold storage and export processing facilities in Embakasi, Nairobi.",
    content: `The Nairobi Agri-Logistics Hub has officially joined the Kenya Trade & Logistics Directory following the commissioning of our 15,000 sq meter cold-chain storage facility near JKA Airport, Embakasi.

Our facility provides temperature-controlled storage, phytosanitary inspection bays, and automated dispatch management for horticultural and fresh produce exporters.

### Core Capabilities:
- **Cold Chain Temperature Range**: -20°C to +8°C dual-zone chambers
- **Customs & KEPHIS On-site Clearance**: Expedited export documentation processing
- **Solar-powered Zero-Carbon Operation**: 1.2MW solar rooftop installation

Suppliers, logistics managers, and smallholder farmer cooperatives can reserve storage allocations directly via our portal.`,
    imageUrl: "https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=1200&q=80",
    attachments: [
      { name: "Agri_Logistics_Fee_Schedule_2026.pdf", url: "#", size: "980 KB" }
    ],
    websiteUrl: "https://nairobagrilogistics.co.ke",
    contactEmail: "info@nairobagrilogistics.co.ke",
    contactPhone: "+254 711 987 654",
    county: "Nairobi",
    physicalAddress: "North Airport Road, Embakasi Industrial Zone, Nairobi",
    deliveryCount: 2400,
    viewsCount: 940,
    uniqueViewersCount: 820,
    readCompletionCount: 710,
    clickThroughCount: 395,
    totalTimeSpentSeconds: 39400,
    returningViewsCount: 185,
    publishedAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
  },
  {
    id: 203,
    businessProfileId: 3,
    businessName: "Kenya Revenue Authority (eTIMS Notice)",
    businessLogoUrl: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=200&q=80",
    isVerified: true,
    title: "KRA eTIMS Tax Compliance Requirement Update for Contractors",
    category: "Tax & Statutory Notice",
    summary: "All registered construction & supply contractors must update eTIMS system API integration keys before the end of current month.",
    content: `Attention all registered contractors, suppliers, and service providers listed on Haki Navigator:

The Kenya Revenue Authority (KRA) reminds all taxpayers operating under mandatory eTIMS electronic invoicing to update their system API keys to version 2.4.

Failure to upgrade API credentials before the deadline may result in invoice validation delays for public sector tender claims.

### Action Required:
1. Log into your KRA iTax portal or eTIMS client application.
2. Navigate to System Settings -> API Integration Keys.
3. Download and register the 2026 Security Certificate.
4. Test eTIMS signature generation on sample transactions.`,
    imageUrl: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=1200&q=80",
    attachments: [
      { name: "KRA_eTIMS_v2.4_Integration_Guide.pdf", url: "#", size: "3.1 MB" }
    ],
    websiteUrl: "https://etims.kra.go.ke",
    contactEmail: "etimshelp@kra.go.ke",
    contactPhone: "+254 20 281 0000",
    county: "Nairobi",
    physicalAddress: "Times Tower, Haile Selassie Avenue, Nairobi",
    deliveryCount: 5200,
    viewsCount: 2890,
    uniqueViewersCount: 2410,
    readCompletionCount: 2310,
    clickThroughCount: 1240,
    totalTimeSpentSeconds: 115600,
    returningViewsCount: 480,
    publishedAt: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
  },
  {
    id: 204,
    businessProfileId: 4,
    businessName: "East Africa Infrastructure Summit Committee",
    businessLogoUrl: "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=200&q=80",
    isVerified: true,
    title: "East Africa Infrastructure Summit 2026 Registration Open",
    category: "Trade & Business Event",
    summary: "Join over 500 verified businesses, contractors, and public leaders at KICC Nairobi for the annual infrastructure and trade expo.",
    content: `Registration is officially open for the East Africa Infrastructure & Trade Summit 2026, taking place at the Kenyatta International Convention Centre (KICC) Nairobi.

### Event Highlights:
- **Over 500 Verified Exhibitors**: Construction, logistics, energy, legal tech, and financial services
- **B2B Matchmaking Sessions**: Direct meetings with county procurement officers and development finance partners
- **Policy Roundtables**: Public-Private Partnership (PPP) regulation updates and AFCFTA trade facilitation

Early bird delegate registration is available until August 15, 2026.`,
    imageUrl: "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1200&q=80",
    attachments: [
      { name: "EA_Infra_Summit_Brochure_2026.pdf", url: "#", size: "4.5 MB" }
    ],
    websiteUrl: "https://eainfrasummit.org",
    contactEmail: "register@eainfrasummit.org",
    contactPhone: "+254 722 000 111",
    county: "Nairobi",
    physicalAddress: "KICC, Harambee Avenue, Nairobi",
    deliveryCount: 3100,
    viewsCount: 1420,
    uniqueViewersCount: 1250,
    readCompletionCount: 1120,
    clickThroughCount: 580,
    totalTimeSpentSeconds: 56800,
    returningViewsCount: 210,
    publishedAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  }
];

// Memory fallback store initialized with rich realistic notifications
const MEMORY_NOTIFICATIONS: NotificationItem[] = [
  // General Notifications
  {
    id: 101,
    userId: 0,
    category: "general",
    notificationType: "journey_update",
    title: "National ID Replacement - Step Completed",
    body: "Your fingerprint verification step at Huduma Centre GPO Nairobi has been verified successfully.",
    isRead: false,
    entityType: "journey",
    entityId: "1",
    actionUrl: "/my-journeys",
    priority: "high",
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: 102,
    userId: 0,
    category: "general",
    notificationType: "request",
    title: "Public Consultation Invited: Nairobi Land Policy 2026",
    body: "The Ministry of Lands invites public feedback on the revised Sectional Properties framework.",
    isRead: false,
    entityType: "cipe",
    entityId: "nairobi-land-policy-2026",
    actionUrl: "/cipe",
    priority: "normal",
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
  },
  {
    id: 103,
    userId: 0,
    category: "general",
    notificationType: "message",
    title: "Support Ticket Response #1042",
    body: "Legal Aid Advisor Officer Kamau provided feedback on your birth certificate registration inquiry.",
    isRead: true,
    entityType: "support",
    entityId: "1042",
    actionUrl: "/support",
    priority: "normal",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: 104,
    userId: 0,
    category: "general",
    notificationType: "system",
    title: "System Maintenance Notice: eCitizen Sync",
    body: "Scheduled API maintenance will occur on Saturday from 2:00 AM to 4:00 AM EAT. Services will resume immediately after.",
    isRead: true,
    entityType: "notice",
    entityId: "sys-01",
    actionUrl: "/notices",
    priority: "low",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },

  // Business Notifications & Announcements
  {
    id: 201,
    userId: 0,
    category: "business",
    notificationType: "company_verification",
    title: "SafBuild Construction & Supplies Verified",
    body: "SafBuild Construction has successfully verified Level 3 NCA Accreditation & Verified Business Badge.",
    isRead: false,
    entityType: "business",
    entityId: "safbuild-construction",
    actionUrl: "/directory/safbuild-construction",
    priority: "urgent",
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    id: 202,
    userId: 0,
    category: "business",
    notificationType: "directory_change",
    title: "New Directory Listing: Nairobi Agri-Logistics Hub",
    body: "Nairobi Agri-Logistics Hub has been added to the Kenya Trade & Logistics Directory in Embakasi.",
    isRead: false,
    entityType: "business",
    entityId: "nairobi-agri-logistics",
    actionUrl: "/directory",
    priority: "normal",
    createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
  },
  {
    id: 203,
    userId: 0,
    category: "business",
    notificationType: "business_announcement",
    title: "KRA eTIMS Tax Compliance Requirement Update",
    body: "All registered construction & supply contractors must update eTIMS system keys before end of month.",
    isRead: false,
    entityType: "notice",
    entityId: "kra-etims-update",
    actionUrl: "/directory",
    priority: "high",
    createdAt: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 360).toISOString(),
  },
  {
    id: 204,
    userId: 0,
    category: "business",
    notificationType: "business_event",
    title: "East Africa Infrastructure Summit 2026 Registration Open",
    body: "Join over 500 verified businesses at KICC Nairobi for the annual infrastructure and trade expo.",
    isRead: true,
    entityType: "business",
    entityId: "infra-summit-2026",
    actionUrl: "/directory",
    priority: "normal",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
];

let nextId = 300;

let notificationsTableInitialized = false;

async function ensureNotificationsTable(db: any) {
  if (notificationsTableInitialized || !db) return;
  try {
    await db.execute(sql.raw(`
      CREATE TABLE IF NOT EXISTS platform_notifications (
        id SERIAL PRIMARY KEY,
        "userId" INTEGER NOT NULL DEFAULT 1,
        category VARCHAR(32) NOT NULL DEFAULT 'general',
        "notificationType" VARCHAR(64) NOT NULL DEFAULT 'system',
        title VARCHAR(255) NOT NULL,
        body TEXT NOT NULL,
        "isRead" BOOLEAN NOT NULL DEFAULT FALSE,
        "isArchived" BOOLEAN NOT NULL DEFAULT FALSE,
        "entityType" VARCHAR(64),
        "entityId" VARCHAR(64),
        "actionUrl" VARCHAR(512),
        priority VARCHAR(16) NOT NULL DEFAULT 'normal',
        "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `));
    notificationsTableInitialized = true;
  } catch {
    // table creation silent fallback
  }
}

export const notificationsRouter = router({
  getUnreadCounts: publicProcedure.query(async ({ ctx }) => {
    const userId = ctx.user?.id;
    if (!userId) return { general: 0, business: 0, total: 0 };

    try {
      const db = await getDb();
      if (db) {
        await ensureNotificationsTable(db);
        const rows = await db.select().from(platformNotifications).where(eq(platformNotifications.userId, userId));
        if (rows.length > 0) {
          const general = rows.filter(r => r.category === "general" && !r.isRead).length;
          const business = rows.filter(r => r.category === "business" && !r.isRead).length;
          return {
            general,
            business,
            total: general + business,
          };
        }
      }
    } catch {
      // Memory fallback if DB query fails
    }

    // Memory fallback
    const general = MEMORY_NOTIFICATIONS.filter(r => r.userId === userId && r.category === "general" && !r.isRead).length;
    const business = MEMORY_NOTIFICATIONS.filter(r => r.userId === userId && r.category === "business" && !r.isRead).length;
    return {
      general,
      business,
      total: general + business,
    };
  }),

  listNotifications: publicProcedure
    .input(
      z.object({
        category: z.enum(["all", "general", "business"]).default("all"),
        isRead: z.boolean().optional(),
        limit: z.number().default(50),
      }).optional()
    )
    .query(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) return [];
      const cat = input?.category ?? "all";
      const isReadFilter = input?.isRead;

      try {
        const db = await getDb();
        if (db) {
          await ensureNotificationsTable(db);
          const rows = await db.select().from(platformNotifications).where(eq(platformNotifications.userId, userId)).orderBy(desc(platformNotifications.createdAt));
          if (rows.length > 0) {
            let filtered = rows;
            if (cat !== "all") {
              filtered = filtered.filter(r => r.category === cat);
            }
            if (isReadFilter !== undefined) {
              filtered = filtered.filter(r => r.isRead === isReadFilter);
            }
            return filtered;
          }
        }
      } catch {
        // Memory fallback if DB query fails
      }

      // Memory fallback
      let filtered = MEMORY_NOTIFICATIONS.filter((notification) => notification.userId === userId);
      if (cat !== "all") {
        filtered = filtered.filter(r => r.category === cat);
      }
      if (isReadFilter !== undefined) {
        filtered = filtered.filter(r => r.isRead === isReadFilter);
      }
      return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }),

  markRead: publicProcedure
    .input(
      z.object({
        id: z.number().optional(),
        category: z.enum(["all", "general", "business"]).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) return { success: true };
      try {
        const db = await getDb();
        if (db) {
          if (input.id) {
            await db
              .update(platformNotifications)
              .set({ isRead: true, updatedAt: new Date() })
              .where(and(eq(platformNotifications.id, input.id), eq(platformNotifications.userId, userId)));
          } else if (input.category && input.category !== "all") {
            await db
              .update(platformNotifications)
              .set({ isRead: true, updatedAt: new Date() })
              .where(and(eq(platformNotifications.category, input.category), eq(platformNotifications.userId, userId)));
          } else {
            await db
              .update(platformNotifications)
              .set({ isRead: true, updatedAt: new Date() })
              .where(eq(platformNotifications.userId, userId));
          }
        }
      } catch (err) {
        console.warn("[notifications.markRead] DB write fallback used:", (err as Error).message);
      }

      // Update memory store as well
      if (input.id) {
        const item = MEMORY_NOTIFICATIONS.find(n => n.id === input.id && n.userId === userId);
        if (item) item.isRead = true;
      } else if (input.category && input.category !== "all") {
        MEMORY_NOTIFICATIONS.forEach(n => {
          if (n.userId === userId && n.category === input.category) n.isRead = true;
        });
      } else {
        MEMORY_NOTIFICATIONS.forEach(n => { if (n.userId === userId) n.isRead = true; });
      }

      return { success: true };
    }),

  markUnread: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) return { success: true };
      try {
        const db = await getDb();
        if (db) {
          await db
            .update(platformNotifications)
            .set({ isRead: false, updatedAt: new Date() })
            .where(and(eq(platformNotifications.id, input.id), eq(platformNotifications.userId, userId)));
        }
      } catch (err) {
        console.warn("[notifications.markUnread] DB write fallback used:", (err as Error).message);
      }

      const item = MEMORY_NOTIFICATIONS.find(n => n.id === input.id && n.userId === userId);
      if (item) item.isRead = false;

      return { success: true };
    }),

  delete: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) return { success: true };
      // Prevent deletion for business category notifications
      const memItem = MEMORY_NOTIFICATIONS.find(n => n.id === input.id && n.userId === userId);
      if (memItem && memItem.category === "business") {
        throw new Error("Business notifications are official communications and cannot be deleted. You may mark them as read or archive them.");
      }

      try {
        const db = await getDb();
        if (db) {
          const [dbItem] = await db.select().from(platformNotifications).where(and(eq(platformNotifications.id, input.id), eq(platformNotifications.userId, userId))).limit(1);
          if (dbItem && dbItem.category === "business") {
            throw new Error("Business notifications are official communications and cannot be deleted.");
          }
          await db
            .delete(platformNotifications)
            .where(and(eq(platformNotifications.id, input.id), eq(platformNotifications.userId, userId)));
        }
      } catch (err) {
        if ((err as Error).message.includes("official communications")) {
          throw err;
        }
        console.warn("[notifications.delete] DB write fallback used:", (err as Error).message);
      }

      const idx = MEMORY_NOTIFICATIONS.findIndex(n => n.id === input.id && n.userId === userId);
      if (idx !== -1) MEMORY_NOTIFICATIONS.splice(idx, 1);

      return { success: true };
    }),

  archive: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      const userId = ctx.user?.id;
      if (!userId) return { success: true };
      try {
        const db = await getDb();
        if (db) {
          await db
            .update(platformNotifications)
            .set({ isArchived: true, updatedAt: new Date() })
            .where(and(eq(platformNotifications.id, input.id), eq(platformNotifications.userId, userId)));
        }
      } catch (err) {
        console.warn("[notifications.archive] DB write fallback used:", (err as Error).message);
      }

      const item = MEMORY_NOTIFICATIONS.find(n => n.id === input.id && n.userId === userId);
      if (item) (item as any).isArchived = true;

      return { success: true };
    }),

  // ─── Business Announcements & Analytics API ─────────────────────────────

  getAnnouncementDetails: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const base = SAMPLE_ANNOUNCEMENTS.find(a => a.id === input.id) || SAMPLE_ANNOUNCEMENTS[0];
      return await resolveAnnouncementBranding(base);
    }),

  trackAnnouncementEvent: publicProcedure
    .input(
      z.object({
        announcementId: z.number(),
        eventType: z.enum(["view", "read_completion", "click_through", "time_spent"]),
        durationSeconds: z.number().optional(),
        sessionToken: z.string().max(128).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const item = SAMPLE_ANNOUNCEMENTS.find(a => a.id === input.announcementId);
      ANNOUNCEMENT_EVENT_LOG.push({ ...input, recordedAt: new Date() });
      let persisted = false;

      try {
        const db = await getDb();
        if (db) {
          await db.insert(organizationAnnouncementEvents).values({
            announcementId: input.announcementId,
            businessProfileId: item?.businessProfileId ?? null,
            eventType: input.eventType,
            durationSeconds: input.durationSeconds ?? null,
            userId: ctx.user?.id ?? null,
            sessionToken: input.sessionToken ?? null,
          });
          persisted = true;
        }
      } catch (error) {
        console.warn("[notifications.trackAnnouncementEvent] durable persistence unavailable; using process-local fallback:", (error as Error).message);
      }

      if (item) {
        if (input.eventType === "view") {
          item.viewsCount += 1;
        } else if (input.eventType === "read_completion") {
          item.readCompletionCount += 1;
        } else if (input.eventType === "click_through") {
          item.clickThroughCount += 1;
        } else if (input.eventType === "time_spent" && input.durationSeconds) {
          item.totalTimeSpentSeconds += input.durationSeconds;
        }
      }
      return { success: true, item, persistence: persisted ? "durable" : "process_local" };
    }),

  getOrganizationAnalytics: publicProcedure
    .input(z.object({ businessProfileId: z.number().optional() }).optional())
    .query(async ({ input }) => {
      const announcements = input?.businessProfileId
        ? SAMPLE_ANNOUNCEMENTS.filter((item) => item.businessProfileId === input.businessProfileId)
        : SAMPLE_ANNOUNCEMENTS;
      const announcementIds = new Set(announcements.map((item) => item.id));
      let recordedEvents: Array<{ announcementId: number; eventType: string; durationSeconds: number | null; userId: number | null; sessionToken: string | null }> = [];
      let analyticsPersistence: "durable" | "process_local" = "process_local";

      try {
        const db = await getDb();
        if (db) {
          const durableEvents = input?.businessProfileId
            ? await db.select({
              announcementId: organizationAnnouncementEvents.announcementId,
              eventType: organizationAnnouncementEvents.eventType,
              durationSeconds: organizationAnnouncementEvents.durationSeconds,
              userId: organizationAnnouncementEvents.userId,
              sessionToken: organizationAnnouncementEvents.sessionToken,
            }).from(organizationAnnouncementEvents).where(eq(organizationAnnouncementEvents.businessProfileId, input.businessProfileId))
            : await db.select({
              announcementId: organizationAnnouncementEvents.announcementId,
              eventType: organizationAnnouncementEvents.eventType,
              durationSeconds: organizationAnnouncementEvents.durationSeconds,
              userId: organizationAnnouncementEvents.userId,
              sessionToken: organizationAnnouncementEvents.sessionToken,
            }).from(organizationAnnouncementEvents);
          recordedEvents = durableEvents.filter((event) => announcementIds.has(event.announcementId));
          analyticsPersistence = "durable";
        }
      } catch (error) {
        console.warn("[notifications.getOrganizationAnalytics] durable event read unavailable; using process-local fallback:", (error as Error).message);
      }

      if (analyticsPersistence === "process_local") {
        recordedEvents = ANNOUNCEMENT_EVENT_LOG
          .filter((event) => announcementIds.has(event.announcementId))
          .map((event) => ({
            announcementId: event.announcementId,
            eventType: event.eventType,
            durationSeconds: event.durationSeconds ?? null,
            userId: null,
            sessionToken: event.sessionToken ?? null,
          }));
      }

      const totalAnnouncements = announcements.length;
      const totalRecipients = 0;
      const totalViews = recordedEvents.filter((event) => event.eventType === "view").length;
      const totalReadCompletions = recordedEvents.filter((event) => event.eventType === "read_completion").length;
      const totalClickThroughs = recordedEvents.filter((event) => event.eventType === "click_through").length;
      const totalTimeSpentSeconds = recordedEvents.reduce((sum, event) => sum + (event.eventType === "time_spent" ? event.durationSeconds ?? 0 : 0), 0);
      const viewerEventCounts = new Map<string, number>();
      for (const event of recordedEvents.filter((item) => item.eventType === "view")) {
        const identity = event.userId ? `user:${event.userId}` : event.sessionToken ? `session:${event.sessionToken}` : null;
        if (identity) viewerEventCounts.set(identity, (viewerEventCounts.get(identity) ?? 0) + 1);
      }
      const uniqueViewers = viewerEventCounts.size;
      const totalReturningViews = [...viewerEventCounts.values()].filter((count) => count > 1).length;

      const engagementRate = recordedEvents.length > 0 ? ((totalViews / recordedEvents.length) * 100).toFixed(1) : "0.0";
      const readCompletionRate = totalViews > 0 ? ((totalReadCompletions / totalViews) * 100).toFixed(1) : "0.0";
      const websiteConversionRate = totalViews > 0 ? ((totalClickThroughs / totalViews) * 100).toFixed(1) : "0.0";
      const ctr = websiteConversionRate;
      const avgTimeSpentSeconds = totalViews > 0 ? Math.round(totalTimeSpentSeconds / totalViews) : 0;

      const derivedAnnouncements = announcements.map((announcement) => {
        const events = recordedEvents.filter((event) => event.announcementId === announcement.id);
        const viewsCount = events.filter((event) => event.eventType === "view").length;
        const readCompletionCount = events.filter((event) => event.eventType === "read_completion").length;
        const clickThroughCount = events.filter((event) => event.eventType === "click_through").length;
        const knownViewers = new Set(events.filter((event) => event.eventType === "view").map((event) => event.userId ? `user:${event.userId}` : event.sessionToken ? `session:${event.sessionToken}` : null).filter(Boolean));
        return {
          ...announcement,
          deliveryCount: 0,
          viewsCount,
          uniqueViewersCount: knownViewers.size,
          readCompletionCount,
          clickThroughCount,
          totalTimeSpentSeconds: events.reduce((sum, event) => sum + (event.eventType === "time_spent" ? event.durationSeconds ?? 0 : 0), 0),
          returningViewsCount: 0,
          ctr: viewsCount > 0 ? ((clickThroughCount / viewsCount) * 100).toFixed(1) : "0.0",
          readRate: viewsCount > 0 ? ((readCompletionCount / viewsCount) * 100).toFixed(1) : "0.0",
          engagementRate: events.length > 0 ? ((viewsCount / events.length) * 100).toFixed(1) : "0.0",
        };
      });
      const sortedByCtr = [...derivedAnnouncements].sort((a, b) => Number(b.ctr) - Number(a.ctr));
      const mostSuccessful = sortedByCtr.slice(0, 3);
      const leastEngaged = sortedByCtr.slice(-2).reverse();

      // Engagement Trends
      const engagementTrends = [{
        month: "Current",
        recipients: totalRecipients,
        views: totalViews,
        clickThroughs: totalClickThroughs,
        ctr,
      }];

      return {
        analyticsDataStatus: recordedEvents.length > 0 ? "recorded" : "no_recorded_events",
        analyticsDataSource: "organization_announcement_events",
        recordedEventCount: recordedEvents.length,
        analyticsPersistence,
        totalAnnouncements,
        totalRecipients,
        totalViews,
        uniqueViewers,
        totalReadCompletions,
        totalClickThroughs,
        engagementRate,
        readCompletionRate,
        websiteConversionRate,
        ctr,
        avgTimeSpentSeconds,
        totalReturningViews,
        mostSuccessful,
        leastEngaged,
        engagementTrends,
        announcements: derivedAnnouncements,
      };
    }),

  addNotification: protectedProcedure
    .input(
      z.object({
        category: z.enum(["general", "business"]).default("general"),
        notificationType: z.string().default("alert"),
        title: z.string().min(1),
        body: z.string().min(1),
        actionUrl: z.string().optional(),
        entityType: z.string().optional(),
        entityId: z.string().optional(),
        priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const newItem: NotificationItem = {
        id: ++nextId,
        userId: ctx.user.id,
        category: input.category,
        notificationType: input.notificationType,
        title: input.title,
        body: input.body,
        isRead: false,
        isArchived: false,
        actionUrl: input.actionUrl || null,
        entityType: input.entityType || null,
        entityId: input.entityId || null,
        priority: input.priority,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      try {
        const db = await getDb();
        if (db) {
          await db.insert(platformNotifications).values({
            userId: newItem.userId,
            category: newItem.category,
            notificationType: newItem.notificationType,
            title: newItem.title,
            body: newItem.body,
            isRead: false,
            actionUrl: newItem.actionUrl,
            entityType: newItem.entityType,
            entityId: newItem.entityId,
            priority: newItem.priority,
          });
        }
      } catch (err) {
        console.warn("[notifications.addNotification] DB write fallback used:", (err as Error).message);
      }

      MEMORY_NOTIFICATIONS.unshift(newItem);
      dispatchRealtimeNotification({
        ...newItem,
        isArchived: newItem.isArchived ?? false,
        createdAt: new Date(newItem.createdAt),
        updatedAt: new Date(newItem.updatedAt),
      });
      return newItem;
    }),
});
