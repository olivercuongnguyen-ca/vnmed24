"""Insert idempotent synthetic v2 demo records. Existing rows are never overwritten."""
import json
import os
from pathlib import Path

from sqlalchemy import text

from app.core.db import transaction

ROOT = Path(os.getenv("VNMED_ROOT", Path(__file__).resolve().parents[1]))

DEMO_MEDICINES = [
    {
        "code": "MED-001",
        "brand_name": "Hapacol 500",
        "active_ingredient": "Paracetamol 500mg",
        "dosage_form": "Viên nén",
        "unit": "viên",
        "listed_price": 1500,
        "cost_price": 1000,
        "stock_quantity": 200,
    },
    {
        "code": "MED-002",
        "brand_name": "Efferalgan 500",
        "active_ingredient": "Paracetamol 500mg",
        "dosage_form": "Viên sủi",
        "unit": "viên",
        "listed_price": 4500,
        "cost_price": 3200,
        "stock_quantity": 120,
    },
    {
        "code": "MED-003",
        "brand_name": "Augmentin 625",
        "active_ingredient": "Amoxicillin 500mg + Acid Clavulanic 125mg",
        "dosage_form": "Viên nén bao phim",
        "unit": "viên",
        "listed_price": 16000,
        "cost_price": 12500,
        "stock_quantity": 60,
    },
    {
        "code": "MED-004",
        "brand_name": "Ceelin 500",
        "active_ingredient": "Vitamin C 500mg",
        "dosage_form": "Viên nén",
        "unit": "viên",
        "listed_price": 2000,
        "cost_price": 1300,
        "stock_quantity": 180,
    },
    {
        "code": "MED-005",
        "brand_name": "Oresol Cam",
        "active_ingredient": "Natri clorid + Kali clorid + Natri citrat + Glucose",
        "dosage_form": "Bột pha uống",
        "unit": "gói",
        "listed_price": 3500,
        "cost_price": 2200,
        "stock_quantity": 150,
    },
    {
        "code": "MED-006",
        "brand_name": "Smecta",
        "active_ingredient": "Diosmectite 3g",
        "dosage_form": "Bột pha hỗn dịch uống",
        "unit": "gói",
        "listed_price": 6000,
        "cost_price": 4500,
        "stock_quantity": 90,
    },
    {
        "code": "MED-007",
        "brand_name": "Zyrtec 10mg",
        "active_ingredient": "Cetirizine 10mg",
        "dosage_form": "Viên nén bao phim",
        "unit": "viên",
        "listed_price": 7500,
        "cost_price": 5600,
        "stock_quantity": 80,
    },
    {
        "code": "MED-008",
        "brand_name": "Omeprazol DHG 20mg",
        "active_ingredient": "Omeprazole 20mg",
        "dosage_form": "Viên nang kháng dịch vị",
        "unit": "viên",
        "listed_price": 3000,
        "cost_price": 2000,
        "stock_quantity": 100,
    },
    {
        "code": "MED-009",
        "brand_name": "Panadol Extra",
        "active_ingredient": "Paracetamol 500mg + Caffeine 65mg",
        "dosage_form": "Viên nén",
        "unit": "viên",
        "listed_price": 2500,
        "cost_price": 1800,
        "stock_quantity": 250,
    },
    {
        "code": "MED-010",
        "brand_name": "Ibuprofen STADA 400mg",
        "active_ingredient": "Ibuprofen 400mg",
        "dosage_form": "Viên nén bao phim",
        "unit": "viên",
        "listed_price": 3200,
        "cost_price": 2300,
        "stock_quantity": 0,
    },
]

DEMO_PARTNERS = [
    {
        "name": "Nhà thuốc Đối tác Minh Châu",
        "phone": "028-3822-0001",
        "address": "12 Nguyễn Huệ",
        "district": "Quận 1",
        "lat": 10.7745,
        "lng": 106.7036,
    },
    {
        "name": "Nhà thuốc Đối tác An Khang Mẫu",
        "phone": "028-3822-0002",
        "address": "45 Lê Văn Sỹ",
        "district": "Quận 3",
        "lat": 10.7885,
        "lng": 106.6789,
    },
    {
        "name": "Nhà thuốc Đối tác Bình An",
        "phone": "028-3822-0003",
        "address": "88 Phan Xích Long",
        "district": "Phú Nhuận",
        "lat": 10.8007,
        "lng": 106.6871,
    },
    {
        "name": "Nhà thuốc Đối tác Nam Việt",
        "phone": "028-3822-0004",
        "address": "210 Điện Biên Phủ",
        "district": "Bình Thạnh",
        "lat": 10.8015,
        "lng": 106.7115,
    },
]


def seed() -> None:
    accounts = json.loads((ROOT / "fixtures/accounts.json").read_text(encoding="utf-8"))
    with transaction() as db:
        for account in accounts:
            db.execute(
                text("""
                    INSERT INTO users (username, display_name, role)
                    VALUES (:username, :display_name, :role)
                    ON CONFLICT (username) DO NOTHING
                """),
                account,
            )

        for medicine in DEMO_MEDICINES:
            db.execute(
                text("""
                    INSERT INTO medicines (
                        code, brand_name, active_ingredient, dosage_form, unit,
                        listed_price, cost_price, stock_quantity
                    )
                    VALUES (
                        :code, :brand_name, :active_ingredient, :dosage_form, :unit,
                        :listed_price, :cost_price, :stock_quantity
                    )
                    ON CONFLICT (code) DO NOTHING
                """),
                medicine,
            )

        for partner in DEMO_PARTNERS:
            db.execute(
                text("""
                    INSERT INTO partners (name, phone, address, district, lat, lng)
                    VALUES (:name, :phone, :address, :district, :lat, :lng)
                    ON CONFLICT (name) DO NOTHING
                """),
                partner,
            )


if __name__ == "__main__":
    seed()
