"""Copy a single consistent, read-only selection to a new, isolated lab DB."""
import subprocess as sp

SOURCE = ["docker","exec","vnmed24-review28-db-1","psql","-X","-v","ON_ERROR_STOP=1","-U","vnmed24","-d","vnmed24"]
DEST = ["docker","compose","-f","compose.retrieval35.yaml","exec","-T","db","psql","-X","-v","ON_ERROR_STOP=1","-U","vnmed24","-d","retrieval35"]
# Do not copy user, order or draft tables. Never overwrite an existing snapshot.
SELECT = """COPY (SELECT chunk_id,document_id,document_title,active_ingredient,source_name,version,
 section_title,page_ref,content,metadata - 'reference' - 'review_id' - 'spans',names,topic
 FROM rag.active ORDER BY chunk_id) TO STDOUT WITH (FORMAT binary)"""
CREATE = """BEGIN;
CREATE SCHEMA rag;
CREATE TABLE rag.active(chunk_id bigint PRIMARY KEY, document_id bigint,document_title text,
 active_ingredient text,source_name text,version text,section_title text,page_ref text,
 content text,metadata jsonb,names text[],topic text);
CREATE INDEX ingredient_topic ON rag.active(active_ingredient,topic);
CREATE TABLE rag.snapshot AS SELECT now() AS captured_at;"""

if __name__ == "__main__":
    data = sp.check_output(SOURCE+["-c",SELECT])
    sp.run(DEST+["-c",CREATE,"-c","COPY rag.active FROM STDIN WITH (FORMAT binary)",
                 "-c","ANALYZE rag.active; COMMIT;"],input=data,check=True)
