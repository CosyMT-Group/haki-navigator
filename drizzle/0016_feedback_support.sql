CREATE TABLE support_tickets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT NOT NULL,
  subject VARCHAR(255) NOT NULL,
  category ENUM('technical','legal_content','roadmap_help','partnership','other') NOT NULL DEFAULT 'other',
  priority ENUM('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
  status ENUM('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW() ON UPDATE NOW()
);

CREATE TABLE ticket_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ticketId INT NOT NULL,            -- FK support_tickets.id
  senderId INT NOT NULL,            -- FK users.id
  message TEXT NOT NULL,
  isAdminMessage BOOLEAN NOT NULL DEFAULT FALSE,
  createdAt TIMESTAMP DEFAULT NOW()
);

CREATE TABLE platform_feedback (
  id INT AUTO_INCREMENT PRIMARY KEY,
  userId INT,
  rating INT NOT NULL,              -- 1 to 5
  category VARCHAR(100),            -- e.g. "Navigation", "Content Accuracy"
  comment TEXT,
  isPublic BOOLEAN NOT NULL DEFAULT FALSE,
  createdAt TIMESTAMP DEFAULT NOW()
);
