-- civic_polls.status (active/archived) is the primary filter on every
-- public poll listing query -- found missing during a production-
-- readiness performance audit. All other frequently-queried FK columns on
-- this table already got indexes in 0084; this one was overlooked because
-- it's not a foreign key.
CREATE INDEX IF NOT EXISTS idx_civic_polls_status ON public.civic_polls ("status");
