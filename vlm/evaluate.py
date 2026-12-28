"""Strict line matching. Report raw development results separately from review decisions."""
import argparse
from collections import Counter, defaultdict
import json
from math import ceil
import time
import unicodedata

from pydantic import BaseModel, ConfigDict, Field, PositiveInt, model_validator

from .common import FIELDS, OPTIONAL, entries, read, save
from .gate import check
from .infer import RESULTS, VERSION
from .synthetic import BASE, PRIVATE


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, allow_inf_nan=False)


class Medication(Strict):
    line: PositiveInt
    drug_name: str | None
    strength: str | None
    form: str | None
    quantity: PositiveInt | None
    unit: str | None
    instructions: str | None
    unreadable_fields: list[str]
    active_ingredient: str | None = None
    dose_per_use: float | None = Field(default=None,gt=0)
    dose_unit: str | None = None
    frequency_per_day: float | None = Field(default=None,gt=0)
    duration_days: float | None = Field(default=None,gt=0)

    @model_validator(mode="after")
    def fields(self):
        for field in self.unreadable_fields:
            if field not in FIELDS+OPTIONAL or getattr(self,field) is not None:
                raise ValueError("Unreadable field must be null")
        return self


class Prescription(Strict):
    medications: list[Medication] = Field(min_length=1)

    @model_validator(mode="after")
    def sequential(self):
        if [m.line for m in self.medications] != list(range(1,len(self.medications)+1)):
            raise ValueError("Duplicate or skipped line number")
        return self


def validate(value):
    try:
        rx=Prescription.model_validate(value)
    except ValueError:
        return dict(medications=[],warnings=["INVALID_SCHEMA"],requires_pharmacist_review=True)
    warnings=[]
    for m in rx.medications:
        if not (m.drug_name or "").strip() or m.quantity is None or not (m.unit or "").strip():
            warnings.append(f"INCOMPLETE_LINE_{m.line}")
        if m.unreadable_fields:
            warnings.append(f"UNREADABLE_LINE_{m.line}")
    return dict(**rx.model_dump(),warnings=warnings,requires_pharmacist_review=True)


def norm(v):
    if isinstance(v,str):
        return " ".join(unicodedata.normalize("NFC",v).casefold().split())
    return v


def score(expected, actual):
    totals=Counter()

    for i,ref in enumerate(expected):
        pred=actual[i] if i<len(actual) else {}
        ok=True
        for key in FIELDS:
            equal=key in pred and norm(ref[key])==norm(pred[key])
            if equal:
                totals[key]+=1
            else:
                ok=False
            if ref[key] is None and pred.get(key) is not None:
                totals["invented"]+=1
        totals["invented"]+=sum(ref.get(k) is None and pred.get(k) is not None for k in OPTIONAL)
        totals["correct_lines"]+=ok
    totals["lines"]=len(expected)
    totals["extra_lines"]=max(0,len(actual)-len(expected))
    return totals


def evaluate(split="development"):
    samples=[r for r in entries(BASE) if r["split"]==split]
    totals=Counter()
    diagnostic=Counter()
    docs=defaultdict(list)
    durations=[]
    failures=[]
    for row in samples:
        key=row["id"]
        name=key+".json"
        path=RESULTS/"raw"/name
        if not path.exists():
            continue
        prediction=read(path)
        if prediction["version"]!=VERSION or prediction["sha256"]!=row["sha256"]:
            raise ValueError("Cached prediction mismatch")
        start=time.monotonic()
        gate=check(row,prediction)
        if "uncovered" in gate:
            # Diagnostics before applying any ground-truth veto.
            automatic=[reason for reason in gate["reasons"]
                       if reason not in ("SENSITIVE_OVERLAP","MEDICATION_LOSS","MANDATORY_BLOCK")]
            if not automatic and gate["uncovered"]:
                diagnostic["uncovered_after_ocr"]+=1
            if not automatic and "MEDICATION_LOSS" in gate["reasons"]:
                diagnostic["loss_after_ocr"]+=1
        expected=read(PRIVATE/"expected"/name)["medications"]
        truth=read(PRIVATE/"regions"/name)
        forbidden=read(PRIVATE/"decisions"/name)["decision"]=="BLOCK"
        draft=validate(prediction.get("extract"))
        save(RESULTS/"drafts"/name,draft)
        hit=score(expected,draft["medications"])
        totals.update(hit)
        totals["pages"]+=1
        totals["schema_valid"]+=bool(draft["medications"])
        totals["warnings"]+=bool(draft["warnings"])
        totals["intact"]+=gate["intact"]
        totals["sensitive_regions"]+=len(truth["mask_regions"])
        if "uncovered" in gate:
            totals["removed_regions"]+=len(truth["mask_regions"])-len(gate["uncovered"])
        totals[gate["decision"]]+=1
        totals["mandatory"]+=forbidden
        totals["mandatory_missed"]+=forbidden and gate["decision"]!="BLOCK"
        totals["false_block"]+=not forbidden and gate["decision"]=="BLOCK"
        totals["raw_locator_fail"]+="uncovered" not in gate
        totals["pre_audit_leak_pages"]+=bool(gate.get("uncovered"))
        totals["unsafe_approved"]+=gate["decision"]=="ALLOW" and bool(gate.get("uncovered"))
        exact=(hit["correct_lines"]==len(expected) and not hit["extra_lines"] and not hit["invented"])
        docs[row["document"]].append(exact)
        latency=sum(prediction["seconds"].values())+time.monotonic()-start
        durations.append(latency)
        if not exact or gate["reasons"] or draft["warnings"]:
            failures.append(dict(id=key,reasons=gate["reasons"],warnings=draft["warnings"],
                                 errors=prediction["errors"],correct_lines=hit["correct_lines"],
                                 lines=len(expected)))
    if not durations:
        raise ValueError("No local predictions found")
    doc_sizes=Counter(r["document"] for r in samples)
    complete=[v for k,v in docs.items() if len(v)==doc_sizes[k]]
    result=dict(split=split,version=VERSION,model_input="synthetic originals, local only",
        pages_expected=len(samples),complete_documents=len(complete),correct_documents=sum(map(all,complete)),
        counts=dict(totals),before_label_veto=dict(diagnostic),
        field_accuracy_pct={f:round(100*totals[f]/totals["lines"],2) for f in FIELDS},
        p95_seconds=round(sorted(durations)[ceil(.95*len(durations))-1],2),
        over_30s=sum(t>30 for t in durations),max_seconds=round(max(durations),2),
        approved_leak_rate=totals["unsafe_approved"]/totals["ALLOW"] if totals["ALLOW"] else None,
        cloud_allowed=False)
    save(RESULTS/(split+".json"),result)
    save(RESULTS/(split+"-issues.json"),failures)
    return result


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--split",choices=["development","evaluation"],default="development")
    print(json.dumps(evaluate(parser.parse_args().split),indent=2))
