CREATE TABLE IF NOT EXISTS organization_announcement_events (
  id SERIAL PRIMARY KEY,
  "announcementId" INT NOT NULL,
  "businessProfileId" INT,
  "eventType" VARCHAR(32) NOT NULL,
  "durationSeconds" INT,
  "userId" INT,
  "sessionToken" VARCHAR(128),
  "occurredAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS organization_announcement_events_announcement_idx
  ON organization_announcement_events ("announcementId", "occurredAt");

CREATE INDEX IF NOT EXISTS organization_announcement_events_business_idx
  ON organization_announcement_events ("businessProfileId", "occurredAt");
