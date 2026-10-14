-- Migration: 0000_extensions.sql
-- Source: DSS Part I, Chapter B (Identifier Standards), ¶24
-- Purpose: Enable gen_random_uuid() for the mandatory surrogate primary key
--          contract (DSS Part VI, ¶756 / UERS §3.1, §60).
-- ============================================================================

-- pgcrypto provides gen_random_uuid() on PostgreSQL < 13; native on 13+.
-- Declared explicitly rather than assumed, per DSS's determinism principle
-- (DSS ¶10: "no table... lacks a citation to its UERS source chapter").
CREATE EXTENSION IF NOT EXISTS pgcrypto;
-- ============================================================================

0001 master data foundation · SQL
