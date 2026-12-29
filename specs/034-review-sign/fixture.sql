-- Only run on a fresh disposable database.
\set ON_ERROR_STOP on
DO $$ BEGIN IF current_database()<>'vnmed24_test' OR EXISTS(SELECT 1 FROM rag.review) THEN RAISE EXCEPTION 'Expected empty test DB'; END IF; END $$;
BEGIN;
INSERT INTO users(username,display_name,email,role) VALUES ('pharmacist','Dược sĩ thử nghiệm','test34@example.invalid','PHARMACIST');
INSERT INTO rag.drafts(ref,version,volume,page_no,source_name,search_key,page_ref,original)
SELECT 'dtqg:test'||n,CASE WHEN n=950 THEN '2018' ELSE '2022' END,1,n,'Dược thư Quốc gia Việt Nam','meropenem','Test '||n,'Dữ liệu giả lập để kiểm tra thao tác đối chiếu, trang '||n FROM (VALUES(950),(206),(207)) t(n);
INSERT INTO rag.monographs(key,edition,volume,title,inn,first_page,last_page,search_key,flags,topics,sections)
SELECT 'test'||version,version,1,'MEROPENEM','MEROPENEM',min(page_no),max(page_no),'meropenem','{}','{warnings}',
jsonb_agg(jsonb_build_object('key','s'||page_no,'topic','warnings','spans',jsonb_build_array(jsonb_build_object('page',page_no,'id',id,'start',0,'end',length(original)))) ORDER BY page_no) FROM rag.drafts GROUP BY version;
INSERT INTO rag.review(ref,article,section,topic,part,original,content,comparison,candidates)
SELECT 'test'||n,'test2018','s950','warnings',n,'Đoạn thử nghiệm '||n,'Đoạn thử nghiệm '||n,'AMBIGUOUS',CASE n
WHEN 1 THEN '[{"article":"test2022","section":"s206"},{"article":"test2022","section":"s207"}]'::jsonb
WHEN 2 THEN '[{"article":"test2022","section":"s206"}]'::jsonb ELSE '[]'::jsonb END FROM generate_series(1,4) n;
INSERT INTO rag.ai_reviews(review_id,verdict,model,reasons,evidence,fingerprint) SELECT id,CASE WHEN part=4 THEN 'REFERENCE_ONLY' ELSE 'NEEDS_DECISION' END,'test','{Test}','{}','test'||id FROM rag.review;
COMMIT;
