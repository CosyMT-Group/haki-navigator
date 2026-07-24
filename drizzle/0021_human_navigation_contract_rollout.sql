-- Volume I Chapter 1: governed rollout for the Human Navigation Contract.
-- Additive seed only. It reuses the existing PCP feature-flag and audit tables.

INSERT OR IGNORE INTO `pcp_feature_flags` (
  `key`,
  `displayName`,
  `description`,
  `enabled`,
  `rolloutMode`,
  `rolloutPct`,
  `jurisdictionCode`,
  `environment`,
  `owner`,
  `tags`,
  `metadata`,
  `createdAt`,
  `updatedAt`
) VALUES (
  'human_navigation_contract',
  'Human Navigation Contract',
  'Shows the transparent trust, availability, and user-choice disclosure across governed Haki Navigator guidance surfaces.',
  1,
  'global',
  100,
  'KE',
  'production',
  'Product and Governance',
  '["volume-i","chapter-1","trust","accessibility","offline"]',
  '{"rollback":"Set enabled=0 through PCP administration and review OPS exposure events.","privacy":"No optional personal context is collected by disclosure telemetry.","approval":"Volume I Chapter 1 governed rollout."}',
  datetime('now'),
  datetime('now')
);

INSERT INTO `pcp_flag_history` (
  `flagKey`,
  `action`,
  `previousVal`,
  `newVal`,
  `changedBy`,
  `reason`,
  `createdAt`
)
SELECT
  'human_navigation_contract',
  'provision',
  NULL,
  '{"enabled":true,"rolloutMode":"global","rolloutPct":100}',
  'Volume I Chapter 1 migration',
  'Provision transparent, feature-controlled guidance disclosure with an explicit PCP rollback path.',
  datetime('now')
WHERE NOT EXISTS (
  SELECT 1 FROM `pcp_flag_history`
  WHERE `flagKey` = 'human_navigation_contract' AND `action` = 'provision'
);
