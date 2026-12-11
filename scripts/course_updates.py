"""Diff two course snapshots into one updates.json sync entry.

Shared by transform_data.py (daily sync) and backfill_updates.py (one-time
history rebuild from data-sync/* branch snapshots). Pure functions, no I/O.
"""
import json
from typing import Any

DIFF_FIELDS = [
    "name", "longName", "description", "credits", "gradeMode", "component",
    "consent", "dropConsent", "requisites", "areas", "tracks", "enrollment",
    "school",
]
DESCRIPTION_LIMIT = 280


def _norm(value: Any) -> Any:
    # transform_data.py builds list fields from sets, so order churns between
    # runs; compare (and store) lists sorted so only real changes register.
    if isinstance(value, list):
        return sorted(value, key=lambda v: json.dumps(v, sort_keys=True, default=str))
    return value


def _trunc(field: str, value: Any) -> Any:
    if field == "description" and isinstance(value, str) and len(value) > DESCRIPTION_LIMIT:
        return value[:DESCRIPTION_LIMIT] + "…"
    return value


def _label(record: dict) -> dict:
    school = record.get("school") or {}
    return {
        "code": record.get("code") or record.get("id"),
        "name": record.get("longName") or record.get("name") or "",
        "school": school.get("id") or school.get("name") or "",
    }


def _schedule_signature(record: dict) -> tuple:
    rows = []
    for s in record.get("schedules") or []:
        rows.append((
            str(s.get("termCode", "")), str(s.get("section", "")),
            str(s.get("classNbr", "")), str(s.get("professor", "")),
            str(s.get("time", "")), str(s.get("location", "")),
        ))
    return tuple(sorted(rows))


def compute_diff(prev_courses: list, new_courses: list, date: str):
    """Return one sync entry {date, totals, changes}, or None if unchanged."""
    prev_by = {c.get("code") or c.get("id"): c for c in prev_courses}
    new_by = {c.get("code") or c.get("id"): c for c in new_courses}
    changes = []

    for code in sorted(new_by.keys() - prev_by.keys()):
        changes.append({**_label(new_by[code]), "type": "added"})
    for code in sorted(prev_by.keys() - new_by.keys()):
        changes.append({**_label(prev_by[code]), "type": "removed"})
    for code in sorted(prev_by.keys() & new_by.keys()):
        old, new = prev_by[code], new_by[code]
        fields = {}
        for field in DIFF_FIELDS:
            if _norm(old.get(field)) != _norm(new.get(field)):
                fields[field] = {"from": _trunc(field, _norm(old.get(field))),
                                 "to": _trunc(field, _norm(new.get(field)))}
        if _schedule_signature(old) != _schedule_signature(new):
            fields["schedules"] = {
                "from": len(old.get("schedules") or []),
                "to": len(new.get("schedules") or []),
            }
        if fields:
            changes.append({**_label(new), "type": "changed", "fields": fields})

    if not changes:
        return None
    totals = {"added": 0, "removed": 0, "changed": 0}
    for change in changes:
        totals[change["type"]] += 1
    # Stable order for readers: by type then code is already grouped; keep code order within file overall.
    changes.sort(key=lambda c: c["code"])
    return {"date": date, "totals": totals, "changes": changes}


def append_sync(history: dict, entry) -> dict:
    """Append entry to history['syncs'], replacing any entry with the same date."""
    if entry is None:
        return history
    syncs = [s for s in history.get("syncs", []) if s.get("date") != entry["date"]]
    syncs.append(entry)
    syncs.sort(key=lambda s: s["date"])
    history["syncs"] = syncs
    history["generatedAt"] = syncs[-1]["date"]
    return history


def latest_entry(history: dict) -> dict:
    syncs = history.get("syncs") or []
    if syncs:
        return syncs[-1]
    return {"date": history.get("generatedAt", ""), "totals": {"added": 0, "removed": 0, "changed": 0}, "changes": []}
