-- Migration: 0051_citizen_navigation.sql
-- Additive navigation metadata to services for Citizen Navigation Intelligence

ALTER TABLE ckm_services
ADD COLUMN IF NOT EXISTS digital_channel_url TEXT,
ADD COLUMN IF NOT EXISTS is_fully_digital BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS base_fee_amount NUMERIC(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS fee_currency VARCHAR(3) DEFAULT 'KES',
ADD COLUMN IF NOT EXISTS est_processing_days INT DEFAULT 1,
ADD COLUMN IF NOT EXISTS required_documents JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS common_pitfalls JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS alternative_service_ids JSONB DEFAULT '[]'::jsonb;
