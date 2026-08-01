CREATE TABLE accessibility_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT,
  targetType ENUM('physical_location','digital_service','journey_step','other') NOT NULL,
  targetId INT NOT NULL,
  accessibilityType ENUM('mobility','visual','hearing','cognitive','other') NOT NULL,
  issueDescription TEXT NOT NULL,
  suggestedImprovement TEXT,
  status ENUM('reported','under_review','action_taken','dismissed') NOT NULL DEFAULT 'reported',
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE inclusion_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL UNIQUE,
  preferredLanguage VARCHAR(10) DEFAULT 'sw', -- ISO 639-1
  readingLevel ENUM('basic','intermediate','advanced') DEFAULT 'intermediate',
  assistiveTechUsed TEXT,
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);

CREATE TABLE inclusive_content_variants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  originalContentType VARCHAR(64) NOT NULL, -- e.g. "journey_step"
  originalContentId INT NOT NULL,
  variantType ENUM('simplified_text','audio_transcript','braille_ready','sign_language_video') NOT NULL,
  variantContent TEXT NOT NULL,
  language VARCHAR(10) DEFAULT 'sw',
  createdAt TIMESTAMP DEFAULT NOW()
);
