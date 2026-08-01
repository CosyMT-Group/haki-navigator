CREATE TABLE institutions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  institutionType ENUM('ministry','state_agency','regulatory_body','county_government','judiciary','other') NOT NULL DEFAULT 'other',
  description TEXT,
  websiteUrl VARCHAR(512),
  logoUrl VARCHAR(512),
  adminUserId INT,                  -- FK users.id (the person who manages this profile)
  isVerified BOOLEAN NOT NULL DEFAULT FALSE,
  verifiedAt TIMESTAMP,
  verifiedBy INT,                   -- FK users.id (admin who verified)
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);

CREATE TABLE service_catalogue (
  id INT AUTO_INCREMENT PRIMARY KEY,
  institutionId INT NOT NULL,
  serviceName VARCHAR(255) NOT NULL,
  serviceDescription TEXT,
  serviceCategory VARCHAR(128),
  statedDeliveryTimeLabel VARCHAR(128),  -- e.g. "3–5 working days (stated)"
  operatingHours VARCHAR(255),
  serviceChannel ENUM('in_person','online','phone','hybrid','other') NOT NULL DEFAULT 'in_person',
  officialSourceUrl VARCHAR(512),
  lastVerifiedAt TIMESTAMP,
  isActive BOOLEAN NOT NULL DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);

CREATE TABLE service_metric_definitions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  institutionId INT NOT NULL,
  metricName VARCHAR(255) NOT NULL,
  metricDescription TEXT,
  unit VARCHAR(64),                 -- e.g. "minutes", "days", "count"
  collectionMethod ENUM('self_reported','citizen_reported','operational_data','survey','other') NOT NULL DEFAULT 'self_reported',
  methodology TEXT,
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE metric_observations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  metricDefinitionId INT NOT NULL,
  observedValue DECIMAL(12,4) NOT NULL,
  observationDate DATE NOT NULL,
  collectionPeriodStart DATE,
  collectionPeriodEnd DATE,
  sampleSize INT,
  dataQualityState ENUM('raw','reviewed','verified','disputed') NOT NULL DEFAULT 'raw',
  sourceNote TEXT,
  recordedBy INT,                   -- FK users.id
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE institution_responses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  institutionId INT NOT NULL,
  relatedEntityType ENUM('metric_observation','moderation_report','notice','other') NOT NULL DEFAULT 'other',
  relatedEntityId INT,
  responseText TEXT NOT NULL,
  respondedBy INT,                  -- FK users.id
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE correction_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  institutionId INT NOT NULL,
  relatedEntityType VARCHAR(64),
  relatedEntityId INT,
  requestDescription TEXT NOT NULL,
  status ENUM('open','under_review','resolved','dismissed') NOT NULL DEFAULT 'open',
  requestedBy INT,
  reviewedBy INT,
  reviewedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT NOW()
);
