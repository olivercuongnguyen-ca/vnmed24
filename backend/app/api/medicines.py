"""Read-only routes for the published DAV catalog."""
from typing import Literal

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.db import engine
from app.dav import fold

router = APIRouter(prefix="/api/v1/medicines", tags=["medicines"])
FIELDS = "id,code,name,strength,form,registration,ingredient,manufacturer,country,classification"


def query(sql, **params):
    try:
        with engine.connect() as db:
            return db.execute(text(sql), params).mappings().all()
    except SQLAlchemyError:
        raise HTTPException(503, "Không thể truy cập danh mục DAV.") from None


@router.get("/stats")
def stats():
    return query("""SELECT (SELECT count(*) FROM dav_catalog) AS medicines,
                           (SELECT count(*) FROM dav_packages) AS skus""")[0]


@router.get("")
def search(q: str = Query("", max_length=150), ingredient: str = Query("", max_length=150),
           form: str = Query("", max_length=120), country: str = Query("", max_length=100),
           classification: Literal["OTC", "UNKNOWN"] | None = None,
           page: int = Query(1, ge=1, le=1000000), limit: int = Query(20, ge=1, le=100)):
    clauses, params = [], {}
    for key, value in (("search_key", q), ("ingredient_key", ingredient),
                       ("form_key", form), ("country_key", country)):
        if fold(value):
            clauses.append(f"strpos({key}, :{key}) > 0")
            params[key] = fold(value)
    if classification:
        clauses.append("classification = :classification")
        params["classification"] = classification
    where = " AND ".join(clauses) or "TRUE"
    result = query(f"""WITH matches AS (SELECT {FIELDS} FROM dav_catalog WHERE {where}),
        hits AS (SELECT * FROM matches ORDER BY name,id LIMIT :limit OFFSET :offset)
        SELECT (SELECT count(*) FROM matches) AS total,
               coalesce(json_agg(hits ORDER BY name,id),'[]') AS items FROM hits""",
                   **params, limit=limit, offset=(page-1)*limit)[0]
    return dict(result, page=page, limit=limit)


@router.get("/{medicine_id}")
def detail(medicine_id: int):
    rows = query(f"""SELECT {FIELDS}, (SELECT json_agg(p ORDER BY sku_code)
                  FROM dav_packages p WHERE p.medicine_id=m.id) AS packages
                  FROM dav_catalog m WHERE id=:id""", id=medicine_id)
    if not rows:
        raise HTTPException(404, "Không tìm thấy thuốc trong danh mục DAV.")
    return rows[0]
