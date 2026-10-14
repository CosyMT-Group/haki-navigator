-- Migration: 0052_entity_comparisons.sql
-- Create entity performance rankings table for Citizen Decision Support Intelligence

CREATE TABLE IF NOT EXISTS ckm_entity_performance_rankings (
    id SERIAL PRIMARY KEY,
    organisation_id INT REFERENCES ckm_organisations(id),
    category VARCHAR(100) NOT NULL, -- 'HOSPITAL', 'UNIVERSITY', 'BANK', 'LAW_FIRM', 'COUNTY_OFFICE'
    avg_processing_time_hours NUMERIC(8,2),
    satisfaction_rate NUMERIC(5,2),
    specializations JSONB DEFAULT '[]'::jsonb,
    speed_rank INT,
    trust_rank INT,
    updated_at TIMESTAMP DEFAULT NOW()
);
