"""Read-only routes for the published DAV catalog."""
import os
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.db import engine
from app.dav import fold

router = APIRouter(prefix="/medicines", tags=["medicines"])
FIELDS = "id,code,name,strength,form,registration,ingredient,manufacturer,country,classification"
SIMULATED = os.getenv("DB_TARGET") == "dav_sim"
GROUPED = os.getenv("DAV_GROUPS") == "1" and (SIMULATED or engine.url.database == "dav_groups_test")
CATALOG = "vnmed24.dav_catalog" if SIMULATED else "dav.catalog"
PACKS = "vnmed24.dav_packages" if SIMULATED else "dav.packages"
GROUPS = "vnmed24.registration_groups_v1" if SIMULATED else "dav.registration_groups"
STATUS = "vnmed24.price_status_v1" if SIMULATED else "dav.price_status"


def query(sql, **params):
    try:
        with engine.connect() as db:
            return db.execute(text(sql), params).mappings().all()
    except SQLAlchemyError:
        raise HTTPException(503, "Không thể truy cập danh mục DAV.") from None


@router.get("/stats")
def stats():
    if GROUPED:
        return query(f"""SELECT count(*) AS groups, sum(products) AS medicines,
                        sum(skus) AS skus FROM {GROUPS}""")[0]
    return query(f"""SELECT (SELECT count(*) FROM {CATALOG}) AS medicines,
                           (SELECT count(*) FROM {PACKS}) AS skus""")[0]


def filters(q: str = Query("", max_length=150), ingredient: str = Query("", max_length=150),
           form: str = Query("", max_length=120), country: str = Query("", max_length=100),
           classification: Literal["OTC", "UNKNOWN"] | None = None):
    clauses, params = [], {}
    for key, value in (("search_key", q), ("ingredient_key", ingredient),
                       ("form_key", form), ("country_key", country)):
        if fold(value):
            clauses.append(f"strpos({key}, :{key}) > 0")
            params[key] = fold(value)
    if classification:
        clauses.append("classification = :classification")
        params["classification"] = classification
    return " AND ".join(clauses) or "TRUE", params


@router.get("")
def search(criteria=Depends(filters), page: int = Query(1, ge=1, le=1000000),
           limit: int = Query(20, ge=1, le=100)):
    where, params = criteria
    result = query(f"""WITH matches AS (SELECT {FIELDS} FROM {CATALOG} WHERE {where}),
        hits AS (SELECT * FROM matches ORDER BY name,id LIMIT :limit OFFSET :offset)
        SELECT (SELECT count(*) FROM matches) AS total,
               coalesce(json_agg(hits ORDER BY name,id),'[]') AS items FROM hits""",
                   **params, limit=limit, offset=(page-1)*limit)[0]
    return dict(result, page=page, limit=limit)


PACKAGES = f"""(SELECT json_agg(to_jsonb(p) || jsonb_build_object(
    'status',s.status,'wholesale',CASE WHEN s.status='selected' THEN p.wholesale END)
    ORDER BY p.sku_code) FROM {PACKS} p
    LEFT JOIN {STATUS} s USING(sku_code) WHERE p.medicine_id=m.id)"""


def groups(criteria=Depends(filters), page: int = Query(1, ge=1, le=1000000),
           limit: int = Query(20, ge=1, le=100)):
    where, params = criteria
    result = query(f"""WITH matches AS (
        SELECT registration, array_agg(DISTINCT name ORDER BY name) AS names,
               count(*) AS matched, min(id) AS first_id
        FROM {CATALOG} WHERE {where} GROUP BY registration),
        hits AS (SELECT g.*,m.names,m.matched,p.strength,p.form,p.manufacturer FROM matches m
            JOIN {GROUPS} g USING(registration)
            LEFT JOIN {CATALOG} p ON g.products=1 AND p.id=m.first_id
            ORDER BY m.names,g.registration LIMIT :limit OFFSET :offset)
        SELECT (SELECT count(*) FROM matches) AS total,
        coalesce(json_agg(hits ORDER BY names,registration),'[]') AS items FROM hits""",
        **params, limit=limit, offset=(page-1)*limit)[0]
    return dict(result, page=page, limit=limit)


def group_detail(registration: str, criteria=Depends(filters)):
    where, params = criteria
    rows = query(f"""SELECT g.*, (SELECT json_agg(variants ORDER BY matched DESC,name,id)
        FROM (SELECT {FIELDS}, ({where}) AS matched, {PACKAGES} AS packages
              FROM {CATALOG} m WHERE m.registration=:reg) variants) AS items
        FROM {GROUPS} g WHERE g.registration=:reg""", reg=registration, **params)
    if not rows:
        raise HTTPException(404, "Không tìm thấy số đăng ký.")
    return rows[0]


if GROUPED:
    router.add_api_route("/groups", groups, methods=["GET"])
    router.add_api_route("/groups/{registration}", group_detail, methods=["GET"])


@router.get("/{medicine_id}")
def detail(medicine_id: int):
    # Rolling back the grouped UI must not expose a disputed price.
    packages = PACKAGES if GROUPED or SIMULATED else """(SELECT json_agg(p ORDER BY sku_code)
                  FROM dav.packages p WHERE p.medicine_id=m.id)"""
    rows = query(f"""SELECT {FIELDS}, {packages} AS packages
                  FROM {CATALOG} m WHERE id=:id""", id=medicine_id)
    if not rows:
        raise HTTPException(404, "Không tìm thấy thuốc trong danh mục DAV.")
    return rows[0]
