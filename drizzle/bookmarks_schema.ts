import { pgTable, serial, text, timestamp, boolean, uniqueIndex } from "drizzle-orm/pg-core";

export const userBookmarks = pgTable(
  "user_bookmarks",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id").notNull(),
    businessId: serial("business_id").notNull(),
    businessName: text("business_name").notNull(),
    businessCategory: text("business_category"),
    businessImage: text("business_image"),
    notes: text("notes"),
    isActive: boolean("is_active").default(true),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => ({
    userBusinessIdx: uniqueIndex("idx_user_business_bookmark").on(
      table.userId,
      table.businessId
    ),
    userIdIdx: uniqueIndex("idx_user_bookmarks").on(table.userId),
  })
);

export type UserBookmark = typeof userBookmarks.$inferSelect;
export type NewUserBookmark = typeof userBookmarks.$inferInsert;
