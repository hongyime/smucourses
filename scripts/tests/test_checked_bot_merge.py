import importlib.util
import sys
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
SCRIPT = REPO_ROOT / ".github" / "scripts" / "checked-bot-merge.py"
_spec = importlib.util.spec_from_file_location("checked_bot_merge", SCRIPT)
checked = importlib.util.module_from_spec(_spec)
sys.modules[_spec.name] = checked
_spec.loader.exec_module(checked)


def make_pr(author="bryanseah234", branch="data-sync/2026-12-11", sha="abc123"):
    repo = {"full_name": "owner/repo"}
    return {
        "state": "open", "draft": False,
        "user": {"login": author},
        "head": {"ref": branch, "sha": sha, "repo": repo},
        "base": {"ref": "main", "repo": {**repo, "default_branch": "main"}},
        "mergeable": True, "mergeable_state": "clean",
    }


def check(name, workflow="Build Check", bucket="pass", state="SUCCESS"):
    return {"name": name, "workflow": workflow, "bucket": bucket, "state": state}


class DataSyncDecisionTests(unittest.TestCase):
    def decide(self, pr, required, checks, files):
        return checked.decision(pr, required, checks, "abc123", set(), group="data-sync", files=files)

    def test_eligible_data_only_pr(self):
        pr = make_pr()
        required = [check("Build"), check("Vercel", workflow="vercel")]
        checks = [check("Build"), check("Vercel", workflow="vercel")]
        self.assertIsNone(self.decide(pr, required, checks, ["web/src/data/courses.json"]))

    def test_non_data_path_refused(self):
        pr = make_pr()
        reason = self.decide(pr, [check("Build")], [check("Build")], ["scripts/transform_data.py"])
        self.assertIn("non-data", reason)

    def test_wrong_branch_refused(self):
        pr = make_pr(branch="feat/something")
        reason = self.decide(pr, [], [], ["web/src/data/courses.json"])
        self.assertIn("data-sync branch", reason)

    def test_missing_vercel_required_refused(self):
        pr = make_pr()
        reason = self.decide(pr, [check("Build")], [check("Build")], ["web/src/data/courses.json"])
        self.assertIn("missing", reason)


class OtherGroupRegressionTests(unittest.TestCase):
    def test_dependabot_still_eligible_with_build_only(self):
        pr = make_pr(author="dependabot[bot]", branch="dependabot/npm_and_yarn/web/x")
        reason = checked.decision(
            pr, [check("Build")], [check("Build")], "abc123", {"dependabot[bot]"},
        )
        self.assertIsNone(reason)

    def test_unlisted_author_refused(self):
        pr = make_pr(author="random-user", branch="feature")
        reason = checked.decision(pr, [], [], "abc123", {"dependabot[bot]"})
        self.assertEqual(reason, "not an eligible open bot PR")


class GhPagesTests(unittest.TestCase):
    def test_paginates_until_short_page(self):
        calls = []

        def fake_gh(*args):
            endpoint = args[1]
            calls.append(endpoint)
            page = int(endpoint.rsplit("page=", 1)[1])
            return list(range(100)) if page == 1 else [101, 102]

        original = checked.gh
        checked.gh = fake_gh
        try:
            items = checked.gh_pages("repos/o/r/pulls?state=open")
        finally:
            checked.gh = original
        self.assertEqual(len(items), 102)
        self.assertEqual(len(calls), 2)
        self.assertIn("per_page=100&page=1", calls[0])


class BucketMappingTests(unittest.TestCase):
    def test_run_bucket_mapping(self):
        self.assertEqual(checked.run_bucket({"status": "completed", "conclusion": "success"})["bucket"], "pass")
        self.assertEqual(checked.run_bucket({"status": "in_progress", "conclusion": None})["bucket"], "pending")
        self.assertEqual(checked.run_bucket({"status": "completed", "conclusion": "skipped"})["bucket"], "skipping")
        self.assertEqual(checked.status_bucket({"state": "error"})["bucket"], "fail")
        self.assertEqual(checked.status_bucket({"state": "success"})["state"], "SUCCESS")

    def test_build_name_alone_satisfies_required(self):
        pr = make_pr(author="dependabot[bot]", branch="dependabot/npm_and_yarn/web/x")
        buildish = check("Build", workflow="custom-workflow")
        reason = checked.decision(pr, [buildish], [buildish], "abc123", {"dependabot[bot]"})
        self.assertIsNone(reason)


if __name__ == "__main__":
    unittest.main()
