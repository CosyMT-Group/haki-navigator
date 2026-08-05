-- User Archetypes: Inclusive canonical layer for accessibility and user needs
-- Stores 30 mandated archetypes with needs, capabilities, constraints, and accessibility profiles
-- Non-identifying: no personal data collection or inference

CREATE TABLE IF NOT EXISTS user_archetypes (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(255) UNIQUE NOT NULL,
  label VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  icon VARCHAR(100),
  colorToken VARCHAR(50),
  
  -- Needs: what this archetype needs from the platform
  needs JSONB NOT NULL DEFAULT '[]'::jsonb, -- e.g. ["simple-language", "voice-navigation", "offline-access"]
  
  -- Capabilities: what this archetype can do
  capabilities JSONB NOT NULL DEFAULT '[]'::jsonb, -- e.g. ["read", "write", "voice-input", "touch"]
  
  -- Constraints: what this archetype cannot do or has difficulty with
  constraints JSONB NOT NULL DEFAULT '[]'::jsonb, -- e.g. ["small-text", "complex-forms", "real-time-sync"]
  
  -- Preferred interactions: how this archetype prefers to interact
  preferredInteractions JSONB NOT NULL DEFAULT '[]'::jsonb, -- e.g. ["voice", "touch", "keyboard", "simple-buttons"]
  
  -- Supported journeys: which journey domains this archetype typically uses
  supportedJourneys JSONB NOT NULL DEFAULT '[]'::jsonb, -- e.g. ["civil-registration", "healthcare", "business"]
  
  -- Trust considerations: what builds trust for this archetype
  trustConsiderations JSONB NOT NULL DEFAULT '[]'::jsonb, -- e.g. ["local-language", "offline-verification", "human-support"]
  
  -- Accessibility profile: detailed accessibility features needed
  accessibilityProfile JSONB NOT NULL DEFAULT '{}'::jsonb, -- e.g. {"screenReader": true, "highContrast": true, "largeText": true}
  
  isActive BOOLEAN DEFAULT true,
  createdAt TIMESTAMP DEFAULT NOW(),
  updatedAt TIMESTAMP DEFAULT NOW(),
  
  CONSTRAINT user_archetypes_slug_check CHECK (slug ~ '^[a-z0-9-]+$')
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_user_archetypes_slug ON user_archetypes(slug);
CREATE INDEX IF NOT EXISTS idx_user_archetypes_active ON user_archetypes(isActive);

-- Audit trigger
CREATE OR REPLACE FUNCTION update_user_archetypes_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_user_archetypes_updated_at ON user_archetypes;
CREATE TRIGGER trigger_user_archetypes_updated_at
BEFORE UPDATE ON user_archetypes
FOR EACH ROW
EXECUTE FUNCTION update_user_archetypes_updated_at();
