CREATE TABLE consultations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  creatorId INT NOT NULL,           -- FK users.id
  title VARCHAR(512) NOT NULL,
  slug VARCHAR(512) NOT NULL UNIQUE,
  description TEXT,
  mode ENUM('community_pulse','official_consultation') NOT NULL DEFAULT 'community_pulse',
  status ENUM('draft','open','closed','archived') NOT NULL DEFAULT 'draft',
  collectionWindowStart TIMESTAMP,
  collectionWindowEnd TIMESTAMP,
  minimumAggregationThreshold INT NOT NULL DEFAULT 10,  -- min responses before showing results
  isAnonymousAllowed BOOLEAN NOT NULL DEFAULT TRUE,
  privacyNoticeText TEXT,
  methodologyNotes TEXT,
  verifiedIssuerId INT,             -- FK users.id — only for official_consultation mode
  verifiedIssuerName VARCHAR(255),
  mandateSource VARCHAR(512),
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);

CREATE TABLE consultation_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultationId INT NOT NULL,
  questionNumber INT NOT NULL,
  questionText TEXT NOT NULL,
  questionType ENUM('text','single_choice','multiple_choice','rating_1_5','yes_no') NOT NULL DEFAULT 'text',
  optionsJson JSON,                 -- for choice types
  isRequired BOOLEAN NOT NULL DEFAULT TRUE,
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE participation_responses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultationId INT NOT NULL,
  respondentId INT,                 -- NULL if anonymous
  sessionToken VARCHAR(128),        -- for rate-limiting anonymous responses
  isAnonymous BOOLEAN NOT NULL DEFAULT FALSE,
  submittedAt TIMESTAMP DEFAULT NOW(),
  ipHash VARCHAR(64),               -- hashed, for dedup only
  consentGiven BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE response_answers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  responseId INT NOT NULL,          -- FK participation_responses.id
  questionId INT NOT NULL,
  answerText TEXT,
  answerChoicesJson JSON
);

CREATE TABLE response_receipts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  responseId INT NOT NULL UNIQUE,
  receiptCode VARCHAR(64) NOT NULL UNIQUE,
  issuedAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE moderation_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultationId INT NOT NULL,
  reportedBy INT,                   -- FK users.id
  reportType ENUM('spam','abusive','misinformation','other') NOT NULL DEFAULT 'other',
  description TEXT,
  status ENUM('open','reviewed','dismissed','actioned') NOT NULL DEFAULT 'open',
  reviewedBy INT,
  reviewedAt TIMESTAMP,
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE aggregate_publications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  consultationId INT NOT NULL,
  publishedAt TIMESTAMP DEFAULT NOW(),
  aggregateJson JSON NOT NULL,      -- pre-computed, privacy-safe aggregate
  responseCount INT NOT NULL,
  methodologyNotes TEXT,
  publishedBy INT                   -- FK users.id
);
