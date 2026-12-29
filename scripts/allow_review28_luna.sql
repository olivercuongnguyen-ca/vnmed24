-- Run once on the local demo after approval of this specific batch only.
\set ON_ERROR_STOP on
BEGIN;
DO $$
BEGIN
    IF current_database() <> 'vnmed24' OR NOT EXISTS (
        SELECT 1 FROM rag.active WHERE chunk_id = 2286 AND active_ingredient = 'PARACETAMOL'
    ) THEN RAISE EXCEPTION 'Unexpected review database'; END IF;
END $$;
WITH permitted AS (
  SELECT chunk_id, document_id FROM rag.active
  WHERE chunk_id <= 2622 AND source_name = 'Dược thư Quốc gia Việt Nam'
    AND NOT (metadata ? 'external_allowed')
)
UPDATE public.knowledge_chunks AS c
SET metadata = c.metadata || jsonb_build_object('external_allowed',true,
      'external_batch','review28-luna-030','external_granted_at',now())
FROM permitted AS p
WHERE c.id=p.chunk_id AND c.document_id=p.document_id AND NOT (c.metadata ? 'external_allowed');
COMMIT;
