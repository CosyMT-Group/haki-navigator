-- ─── Phase 10: Hierarchical Taxonomy ─────────────────────────────────────────
-- Replaces all hardcoded domain/category arrays in the frontend.
-- New categories, workflows, countries, and organisations can be added via
-- admin UI or seed scripts without touching application code.

CREATE TABLE `taxonomy_categories` (
  `id`            INT AUTO_INCREMENT PRIMARY KEY,
  `slug`          VARCHAR(128) NOT NULL UNIQUE,
  `parentSlug`    VARCHAR(128) NULL,          -- NULL = top-level
  `jurisdiction`  VARCHAR(8)   NOT NULL DEFAULT 'KE',
  `label`         TEXT         NOT NULL,      -- human-readable, user-facing
  `description`   TEXT         NULL,
  `icon`          VARCHAR(64)  NOT NULL DEFAULT 'compass',  -- lucide icon name
  `colorToken`    VARCHAR(64)  NOT NULL DEFAULT 'blue',     -- tailwind colour name
  `sortOrder`     INT          NOT NULL DEFAULT 0,
  `isPinned`      BOOLEAN      NOT NULL DEFAULT FALSE,
  `isActive`      BOOLEAN      NOT NULL DEFAULT TRUE,
  `exampleQuery`  TEXT         NULL,          -- example situation string for AI routing
  `journeyDomain` VARCHAR(64)  NULL,          -- maps to journey_templates.domain (nullable)
  `createdAt`     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt`     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_taxonomy_parent` (`parentSlug`),
  INDEX `idx_taxonomy_jurisdiction` (`jurisdiction`),
  INDEX `idx_taxonomy_active` (`isActive`),
  INDEX `idx_taxonomy_sort` (`sortOrder`)
);

-- ─── User interaction tracking (recently used, pinned) ────────────────────────
CREATE TABLE `taxonomy_user_recents` (
  `id`           INT AUTO_INCREMENT PRIMARY KEY,
  `userId`       INT          NOT NULL,
  `categorySlug` VARCHAR(128) NOT NULL,
  `accessedAt`   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_user_category` (`userId`, `categorySlug`),
  INDEX `idx_recents_user` (`userId`)
);

CREATE TABLE `taxonomy_user_pins` (
  `id`           INT AUTO_INCREMENT PRIMARY KEY,
  `userId`       INT          NOT NULL,
  `categorySlug` VARCHAR(128) NOT NULL,
  `pinnedAt`     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uq_user_pin` (`userId`, `categorySlug`),
  INDEX `idx_pins_user` (`userId`)
);
