import sys
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS_DIR))

from course_updates import append_sync, compute_diff, latest_entry  # noqa: E402


def course(code, **overrides):
    record = {
        "id": code, "code": code, "name": "Intro", "longName": "Introduction",
        "description": "desc", "credits": {"units": 1, "contactHours": 0},
        "gradeMode": "Letter", "component": {"type": "Seminar"},
        "consent": "", "dropConsent": "", "requisites": {"prerequisites": []},
        "areas": [], "tracks": [], "enrollment": [],
        "school": {"id": "SOA", "name": "SOA"}, "schedules": [],
    }
    record.update(overrides)
    return record


class ComputeDiffTests(unittest.TestCase):
    def test_no_changes_returns_none(self):
        courses = [course("AAA101")]
        self.assertIsNone(compute_diff(courses, [course("AAA101")], "2026-12-11"))

    def test_added_removed_changed_with_field_diffs(self):
        prev = [course("AAA101"), course("BBB101", credits={"units": 1, "contactHours": 0})]
        new = [course("BBB101", credits={"units": 2, "contactHours": 0}), course("CCC101")]
        entry = compute_diff(prev, new, "2026-12-11")
        self.assertEqual(entry["totals"], {"added": 1, "removed": 1, "changed": 1})
        by_code = {c["code"]: c for c in entry["changes"]}
        self.assertEqual(by_code["AAA101"]["type"], "removed")
        self.assertEqual(by_code["CCC101"]["type"], "added")
        self.assertEqual(
            by_code["BBB101"]["fields"]["credits"],
            {"from": {"units": 1, "contactHours": 0}, "to": {"units": 2, "contactHours": 0}},
        )

    def test_list_order_alone_is_not_a_change(self):
        prev = [course("AAA101", areas=["A", "B"])]
        new = [course("AAA101", areas=["B", "A"])]
        self.assertIsNone(compute_diff(prev, new, "2026-12-11"))

    def test_schedule_change_counts_sections(self):
        sched = {"termCode": "2610", "section": "G1", "classNbr": "1",
                 "professor": "A B", "time": "Mon", "location": "R1"}
        entry = compute_diff([course("AAA101")], [course("AAA101", schedules=[sched])], "2026-12-11")
        self.assertEqual(entry["changes"][0]["fields"]["schedules"], {"from": 0, "to": 1})

    def test_long_description_is_truncated(self):
        entry = compute_diff(
            [course("AAA101", description="x" * 500)],
            [course("AAA101", description="y" * 500)],
            "2026-12-11",
        )
        desc = entry["changes"][0]["fields"]["description"]
        self.assertTrue(desc["from"].endswith("…"))
        self.assertLessEqual(len(desc["to"]), 282)

    def test_append_sync_replaces_same_date(self):
        history = {"generatedAt": "", "syncs": []}
        append_sync(history, {"date": "2026-12-10", "totals": {}, "changes": []})
        append_sync(history, {"date": "2026-12-10", "totals": {"added": 1}, "changes": []})
        append_sync(history, None)
        self.assertEqual(len(history["syncs"]), 1)
        self.assertEqual(history["syncs"][0]["totals"], {"added": 1})
        self.assertEqual(history["generatedAt"], "2026-12-10")

    def test_latest_entry_falls_back_to_empty_skeleton(self):
        self.assertEqual(latest_entry({"generatedAt": "2026-12-11", "syncs": []})["totals"],
                         {"added": 0, "removed": 0, "changed": 0})


if __name__ == "__main__":
    unittest.main()
