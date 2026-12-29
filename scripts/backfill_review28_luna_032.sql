-- One-time catch-up after the API starts signing with CONSULT_SIGNED_DTQG_EXPORT=1.
\set ON_ERROR_STOP on
BEGIN;
DO $$
BEGIN
    IF current_database() <> 'vnmed24' OR NOT EXISTS (
        SELECT 1 FROM rag.active WHERE metadata->>'external_batch'='review28-luna-030'
    ) THEN RAISE EXCEPTION 'Unexpected review database'; END IF;
END $$;
UPDATE public.knowledge_chunks AS c
SET metadata = c.metadata || jsonb_build_object(
    'external_allowed',true,'external_batch','review28-luna-032','external_granted_at',now())
FROM rag.active a
JOIN rag.review r ON r.document_id=a.document_id AND r.state='published'
JOIN rag.publications p ON p.document_id=a.document_id
JOIN rag.drafts d ON d.id=p.draft_id
WHERE c.id=a.chunk_id AND c.document_id=a.document_id
  AND a.source_name='Dược thư Quốc gia Việt Nam' AND a.metadata->>'edition'='2018'
  AND d.ref LIKE 'dtqg:%' AND p.reviewer_id IS NOT NULL
  AND NOT (c.metadata ? 'external_batch')
  AND NOT (c.metadata ? 'external_granted_at')
  AND COALESCE(c.metadata->'external_allowed','false'::jsonb)='false'::jsonb;
COMMIT;
