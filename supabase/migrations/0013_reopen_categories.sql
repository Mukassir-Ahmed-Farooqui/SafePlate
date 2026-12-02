-- Two new signal categories for what happens after a licence suspension. Kept in their own migration because a
-- new enum value cannot be used in the transaction that adds it; 0014 uses them. Both have severity 0.
--   cleared   the authority lifted or revoked the suspension, or restored the licence (explicitly stated)
--   reopened  the outlet is reported open again with no stated authority action; never clears a suspension
alter type public.violation_category add value if not exists 'cleared';
alter type public.violation_category add value if not exists 'reopened';
