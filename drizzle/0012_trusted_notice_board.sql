CREATE TABLE notice_sources (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  shortName VARCHAR(64),
  authorityType ENUM('government','regulatory','judicial','county','other') NOT NULL DEFAULT 'government',
  websiteUrl VARCHAR(512),
  logoUrl VARCHAR(512),
  isVerified BOOLEAN NOT NULL DEFAULT FALSE,
  verifiedAt TIMESTAMP,
  verifiedBy INT,         -- FK users.id
  notes TEXT,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);

CREATE TABLE notices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sourceId INT NOT NULL,  -- FK notice_sources.id
  title VARCHAR(512) NOT NULL,
  slug VARCHAR(512) NOT NULL UNIQUE,
  category ENUM('levy','regulation','gazette','tender','policy','court_order','county','other') NOT NULL DEFAULT 'other',
  headline TEXT NOT NULL,
  plainLanguageSummary TEXT,
  bodyHtml TEXT,
  originalUrl VARCHAR(512),
  publicationDate DATE,
  effectiveDate DATE,
  deadlineDate DATE,
  affectedGroups TEXT,
  whatChanged TEXT,
  previousPosition TEXT,
  whatToDoNext TEXT,
  verificationStatus ENUM('unverified','editor_reviewed','source_confirmed','superseded','retracted') NOT NULL DEFAULT 'unverified',
  reviewedBy INT,         -- FK users.id
  reviewedAt TIMESTAMP,
  supersededById INT,     -- FK notices.id (self-ref)
  isPublished BOOLEAN NOT NULL DEFAULT FALSE,
  publishedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);

CREATE TABLE notice_versions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  noticeId INT NOT NULL,  -- FK notices.id
  versionNumber INT NOT NULL DEFAULT 1,
  changeDescription TEXT,
  snapshotJson JSON,
  createdBy INT,          -- FK users.id
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE notice_tags (
  id INT AUTO_INCREMENT PRIMARY KEY,
  noticeId INT NOT NULL,
  tag VARCHAR(128) NOT NULL
);

CREATE TABLE notice_reads (
  id INT AUTO_INCREMENT PRIMARY KEY,
  noticeId INT NOT NULL,
  userId INT NOT NULL,
  readAt TIMESTAMP DEFAULT NOW(),
  UNIQUE KEY uq_notice_user (noticeId, userId)
);

CREATE TABLE notice_saves (
  id INT AUTO_INCREMENT PRIMARY KEY,
  noticeId INT NOT NULL,
  userId INT NOT NULL,
  savedAt TIMESTAMP DEFAULT NOW(),
  UNIQUE KEY uq_notice_save_user (noticeId, userId)
);

CREATE TABLE notice_review_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  noticeId INT NOT NULL,
  reviewerId INT NOT NULL,
  action ENUM('submitted','approved','rejected','correction_requested','superseded','retracted') NOT NULL,
  notes TEXT,
  createdAt TIMESTAMP DEFAULT NOW()
);
