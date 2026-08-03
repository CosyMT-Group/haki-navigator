CREATE TABLE resource_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  iconName VARCHAR(50),
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE resources (
  id INT AUTO_INCREMENT PRIMARY KEY,
  categoryId INT NOT NULL,          -- FK resource_categories.id
  title VARCHAR(512) NOT NULL,
  slug VARCHAR(512) NOT NULL UNIQUE,
  description TEXT,
  resourceType ENUM('guide','template','form','checklist','law_summary') NOT NULL DEFAULT 'guide',
  content TEXT,                     -- Markdown content
  fileUrl VARCHAR(512),             -- For downloadable templates/forms
  fileSize INT,                     -- in bytes
  fileFormat VARCHAR(10),           -- e.g. "pdf", "docx"
  isFeatured BOOLEAN NOT NULL DEFAULT FALSE,
  viewCount INT NOT NULL DEFAULT 0,
  downloadCount INT NOT NULL DEFAULT 0,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);

CREATE TABLE resource_tags (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE resources_to_tags (
  resourceId INT NOT NULL,
  tagId INT NOT NULL,
  PRIMARY KEY (resourceId, tagId)
);
