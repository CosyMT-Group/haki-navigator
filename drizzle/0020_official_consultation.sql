ALTER TABLE consultations ADD COLUMN officialMandateUrl VARCHAR(512);
ALTER TABLE consultations ADD COLUMN officialDeadlineTimezone VARCHAR(64);
ALTER TABLE consultations ADD COLUMN accessibilityPlan TEXT;
ALTER TABLE consultations ADD COLUMN offlineEntryAllowed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE consultations ADD COLUMN governanceApprovalRef VARCHAR(255);
ALTER TABLE consultations ADD COLUMN dataGovernanceApprovedAt TIMESTAMP;
ALTER TABLE consultations ADD COLUMN dataGovernanceApprovedBy INT;

CREATE TABLE consultation_audit_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultationId INT NOT NULL,
  actorId INT NOT NULL,
  eventType VARCHAR(128) NOT NULL,
  metadata JSON,
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE offline_response_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultationId INT NOT NULL,
  enteredByUserId INT NOT NULL,   -- the assistant/staff who entered it
  respondentReference VARCHAR(128), -- anonymised reference only
  provenanceNote TEXT,
  submittedAt TIMESTAMP DEFAULT NOW()
);
