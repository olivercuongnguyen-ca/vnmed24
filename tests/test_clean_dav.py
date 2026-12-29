import csv
import sys
import unittest
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import clean_dav as clean

OUT = ROOT / ".local/dav-clean"


def read(name):
    with (OUT / (name + ".csv")).open(encoding="utf-8-sig", newline="") as f:
        yield from csv.DictReader(f)


class Rules(unittest.TestCase):
    def test_numeric_meaning(self):
        self.assertEqual(clean.normalized(" 500 \u200bMG "), "500mg")
        self.assertNotEqual(clean.normalized("0,5 mg"), clean.normalized("05 mg"))
        self.assertNotEqual(clean.normalized("5mg/ml"), clean.normalized("5mg"))
        self.assertNotEqual(clean.normalized("250ml"), clean.normalized("500ml"))

    def test_registration(self):
        self.assertEqual(clean.registration("001410037423 (VD-123-10)"),
                         ("paired", "001410037423", "VD-123-10"))
        self.assertEqual(clean.registration("3913/QLD-KD")[0], "document")
        self.assertEqual(clean.registration("")[0], "empty")

    def test_roles(self):
        self.assertEqual(clean.maker_details("Cơ sở sản xuất: A (Địa chỉ: B); Cơ sở đóng gói: C"),
                         ("A", "B", "Cơ sở đóng gói: C"))

    def test_latest(self):
        values = [{clean.DATE: 1, clean.PRICE: "15"}, {clean.DATE: 2, clean.PRICE: "20.0"}]
        self.assertFalse(clean.latest_conflict(values))
        values.append({clean.DATE: 2, clean.PRICE: "20"})
        self.assertFalse(clean.latest_conflict(values))
        values.append({clean.DATE: 2, clean.PRICE: "21"})
        self.assertTrue(clean.latest_conflict(values))


@unittest.skipUnless(OUT.is_dir(), "Run scripts/clean_dav.py for snapshot verification")
class Snapshot(unittest.TestCase):
    def test_trace(self):
        meds = {r["medicine_code"] for r in read("medicines_clean")}
        sku = {r["sku_code"]: r["medicine_code"] for r in read("skus_clean")}
        self.assertEqual((len(meds), len(sku)), (19132, 20480))
        self.assertEqual(set(sku.values()), meds)
        seen = set()
        for n, (r, h) in enumerate(zip(read("source_mapping"), read("price_history"), strict=True), 1):
            self.assertEqual(int(r["source_row"]), n)
            self.assertTrue(all(h[k] == v for k, v in r.items()))
            if r["sku_code"]:
                self.assertEqual(sku[r["sku_code"]], r["medicine_code"])
                seen.add(r["sku_code"])
        self.assertEqual(n, 40389)
        self.assertEqual(seen, set(sku))
        self.assertEqual(sum(1 for _ in read("otc_evidence")), 5248)

    def test_groups(self):
        rows = list(read("registrations"))
        regs = {r["registration"]: r for r in rows}
        self.assertEqual((len(rows), len(regs)), (17859, 17859))
        self.assertEqual(Counter(r["category"] for r in rows if r["category"]),
                         {"G01": 107, "G02": 154, "G03": 859})
        self.assertEqual(sum(r["same_pack_different_price"] == "True" for r in rows), 260)
        self.assertEqual(regs["383110190000"]["category"], "G01")
        self.assertEqual(regs["300110029723"]["same_pack_different_price"], "True")
        self.assertEqual(regs["893710257225"]["products"], "8")
        self.assertEqual(regs["400110020323"]["category"], "G03")
        self.assertEqual(regs["001410037423"]["category"], "G02")
        self.assertEqual(regs["VN-19253-15"]["products"], "3")

    def test_queues(self):
        self.assertEqual(sum(1 for _ in read("missing_fields")), 11592)
        flags = [r for r in read("registration_review") if r["reason"] == "otc_flag"]
        self.assertEqual({r["registration"] for r in flags},
                         {"893100346623", "VD-24371-16", "VD-28767-18", "VD-32693-19"})
        held = [r for r in read("skus_clean") if not r["price"]]
        self.assertEqual([r["registration"] for r in held], ["VD-31429-19"])
        self.assertEqual({r["price"] for r in read("price_review") if r["status"] == "conflict"},
                         {"3000.0", "2850.0"})
