CREATE TABLE service_partners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  partnerType ENUM('legal_aid','medical','counseling','government_agency','ngo','other') NOT NULL DEFAULT 'other',
  description TEXT,
  websiteUrl VARCHAR(512),
  logoUrl VARCHAR(512),
  isVerified BOOLEAN NOT NULL DEFAULT FALSE,
  verificationDate TIMESTAMP,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);

CREATE TABLE partner_locations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  partnerId INT NOT NULL,           -- FK service_partners.id
  name VARCHAR(255),                -- e.g. "Main Office", "Kisumu Branch"
  address TEXT NOT NULL,
  county VARCHAR(100) NOT NULL,
  subCounty VARCHAR(100),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  phone VARCHAR(50),
  email VARCHAR(255),
  operatingHours JSON,              -- e.g. {"mon": "8:00-17:00", ...}
  isPrimary BOOLEAN NOT NULL DEFAULT FALSE,
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE partner_services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  partnerId INT NOT NULL,           -- FK service_partners.id
  serviceName VARCHAR(255) NOT NULL,
  serviceDescription TEXT,
  costType ENUM('free','sliding_scale','fixed_fee','variable') NOT NULL DEFAULT 'free',
  costAmount DECIMAL(15, 2),        -- stored in KSh
  costNotes TEXT,
  timelineEstimate VARCHAR(255),    -- e.g. "Planning estimate: 2-4 days"
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE partner_reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  partnerId INT NOT NULL,
  userId INT NOT NULL,
  rating INT NOT NULL,              -- 1 to 5
  comment TEXT,
  isVerifiedStay BOOLEAN NOT NULL DEFAULT FALSE,
  status ENUM('pending','published','flagged','removed') NOT NULL DEFAULT 'pending',
  createdAt TIMESTAMP DEFAULT NOW()
);
