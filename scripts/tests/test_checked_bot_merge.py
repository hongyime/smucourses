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


if __name__ == "__main__":
    unittest.main()
