"""Record a fixed demo conversation for the offline browser smoke test."""
import json
from unittest.mock import patch
from sqlalchemy import create_engine,text
from app.api.v1.chat import ask_drug_qa
from app.schemas.chat import DrugQARequest,DrugQAResponse
from app.services.ai import rag

assert rag.engine.url.database=="retrieval35"
authority=create_engine(rag.engine.url.set(host="vnmed24-review28-db-1",database="vnmed24"),
                        connect_args={"options":"-c default_transaction_read_only=on","connect_timeout":4})
active=rag.active
def guard(rows,external=False):
    if not active(rows,external):
        return False
    with authority.connect() as db:
        verified=db.execute(text("""select chunk_id,document_id,content,version,active_ingredient,topic from rag.active
            where chunk_id=ANY(:ids) and metadata->'external_allowed'='true'::jsonb"""),
            dict(ids=[r["chunk_id"] for r in rows])).all()
    return set(map(tuple,verified))=={(r["chunk_id"],r["document_id"],r["content"],r["version"],drug,r["topic"]) for r in rows}

with patch.object(rag,"active",guard):
    for drug,request in [
        ("AMIKACIN",dict(query="giới thiệu amykacin")),
        ("AMIKACIN",dict(query="giới thiệu amykacin",confirmed_ingredient="AMIKACIN",pending_topic="definition")),
        ("ALBUMIN",dict(query="chống chỉ định")),
        ("ALBUMIN",dict(query="albimin",pending_topic="contra")),
        ("ALBUMIN",dict(query="albimin",pending_topic="contra",confirmed_ingredient="ALBUMIN")),
        ("ALBUMIN",dict(query="tác dụng không mong muốn",previous_subject="ALBUMIN",previous_topic="contra")),
        ("ALBUMIN",dict(query="albumin",pending_topic="contra")),
    ]:
        answer=DrugQAResponse.model_validate(ask_drug_qa(DrugQARequest(**request)))
        print(json.dumps(dict(request=request,result=answer.model_dump())),flush=True)
