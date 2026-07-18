CREATE TABLE business_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  tradingName VARCHAR(255),
  slug VARCHAR(255) NOT NULL UNIQUE,
  category VARCHAR(128) NOT NULL,
  area VARCHAR(128) NOT NULL,
  description TEXT,
  operatingHours VARCHAR(255),
  contactEmail VARCHAR(320),
  contactPhone VARCHAR(32),
  websiteUrl VARCHAR(512),
  accessibilityInfo TEXT,
  claimedByUserId INT,               -- FK users.id
  claimStatus ENUM('unclaimed','pending','claimed','verified') NOT NULL DEFAULT 'unclaimed',
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);

CREATE TABLE business_claims (
  id INT AUTO_INCREMENT PRIMARY KEY,
  businessProfileId INT NOT NULL,
  userId INT NOT NULL,
  claimDescription TEXT,
  evidenceUrl VARCHAR(512),
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  reviewedBy INT,
  reviewedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE business_service_offerings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  businessProfileId INT NOT NULL,
  offeringName VARCHAR(255) NOT NULL,
  description TEXT,
  priceRangeLabel VARCHAR(128),     -- e.g. "KSh 500–2,000 (estimate)"
  isActive BOOLEAN NOT NULL DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE business_feedback (
  id INT AUTO_INCREMENT PRIMARY KEY,
  businessProfileId INT NOT NULL,
  submittedByUserId INT,
  experienceType ENUM('positive','neutral','negative','question') NOT NULL DEFAULT 'neutral',
  feedbackText TEXT NOT NULL,
  isPrivateToBusinessOnly BOOLEAN NOT NULL DEFAULT TRUE,
  isAnonymous BOOLEAN NOT NULL DEFAULT FALSE,
  moderationStatus ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  submittedAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE business_responses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  feedbackId INT NOT NULL,
  respondedByUserId INT NOT NULL,
  responseText TEXT NOT NULL,
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE business_moderation_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  businessProfileId INT,
  feedbackId INT,
  moderatorId INT NOT NULL,
  action ENUM('approved','rejected','flagged','removed') NOT NULL,
  reason TEXT,
  createdAt TIMESTAMP DEFAULT NOW()
);
