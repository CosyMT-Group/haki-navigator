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
