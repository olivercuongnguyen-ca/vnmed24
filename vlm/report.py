"""Aggregate only. Never print raw OCR or patient data."""
from collections import Counter,defaultdict
from .common import entries,read,FIELDS
from .evaluate import score
from .infer import RESULTS
from .synthetic import BASE,PRIVATE


def report(split):
    result=read(RESULTS/(split+".json"))
    parts=defaultdict(Counter)
    for row in entries(BASE):
        if row["split"]!=split:
            continue
        name=row["id"]+".json"
        part=parts[row["scenario"]]
        part["pages"]+=1
        pred=read(RESULTS/"raw"/name)
        part["errors"]+=bool(pred["errors"])
        part["retried"]+=(RESULTS/"transport_errors"/name).exists()
        part["blocked"]+=read(RESULTS/"decisions"/name)["decision"]=="BLOCK"
        hit=score(read(PRIVATE/"expected"/name)["medications"],read(RESULTS/"drafts"/name)["medications"])
        part.update(hit)
    totals=Counter()
    for counts in parts.values():
        totals.update(counts)
    if any(totals[k]!=result["counts"][k] for k in (*FIELDS,"pages","correct_lines","lines")):
        raise ValueError("Inconsistent results. Re-run evaluate first.")
    lines=["# VLM local · "+split, "",
           "Chỉ tính dự đoán local trên ảnh gốc giả lập, trước sửa. Một trang sai schema làm trượt mọi dòng của trang.",
           "", "| Tình huống | Trang | Đã thử lại | Bị chặn | Dòng đúng / tổng |",
           "|---|---:|---:|---:|---:|"]
    for group,part in [*parts.items(),("Tổng",totals)]:
        lines.append(f'| {group} | {part["pages"]} | {part["retried"]} | {part["blocked"]} | '
                     f'{part["correct_lines"]}/{part["lines"]} |')
    lines+=["","| Trường | Số đúng | Tỷ lệ |","|---|---:|---:|"]
    for k in FIELDS:
        lines.append(f'| {k} | {totals[k]} | {result["field_accuracy_pct"][k]}% |')
    lines+=["",f'Số đơn đúng toàn bộ {result["correct_documents"]}/{result["complete_documents"]}.',
            f'P95 {result["p95_seconds"]} giây/trang, tối đa {result["max_seconds"]} giây/trang.',
            "Thời gian tính trên lần xử lý cuối, không gồm khởi động model và thời gian thử lại.",
            "Báo cáo này không cấp quyền gửi ảnh. Xem số trang lỗi và các điều kiện chặn trong JSON đi kèm."]
    (RESULTS/(split+".md")).write_text("\n".join(lines)+"\n",encoding="utf8")
    print(dict(totals))


if __name__=="__main__":
    import argparse
    p=argparse.ArgumentParser()
    p.add_argument("--split",choices=["development","evaluation"],default="development")
    report(p.parse_args().split)
