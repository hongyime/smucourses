"""One-time: rebuild web/src/data/updates.json from data-sync/* snapshots.

Diffs consecutive branch snapshots in date order, seeded from the first
branch's parent snapshot on main. Run BEFORE closing/deleting any
data-sync branch — those branches are the only copy of the daily snapshots.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from course_updates import append_sync, compute_diff, latest_entry
from json_io import write_json_atomic

BRANCH_RE = re.compile(r"^data-sync/(\d{4}-\d{2}-\d{2})$")
SNAPSHOT_PATH = "web/src/data/courses.json"


def git_show(ref: str) -> list:
    result = subprocess.run(
        ["git", "show", f"{ref}:{SNAPSHOT_PATH}"],
        capture_output=True, text=True, check=True,
    )
    return json.loads(result.stdout)


def list_branches() -> list:
    result = subprocess.run(
        ["git", "for-each-ref", "--format=%(refname)", "refs/remotes/origin/data-sync/"],
        capture_output=True, text=True, check=True,
    )
    branches = []
    for line in result.stdout.splitlines():
        ref = line.strip().removeprefix("refs/remotes/origin/")
        match = BRANCH_RE.match(ref)
        if match:
            branches.append((match.group(1), f"origin/{ref}"))
    return sorted(branches)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--max-branches", type=int, default=0, help="stop after N branches (smoke test)")
    parser.add_argument("--out", default=None, help="output path (default web/src/data/updates.json)")
    args = parser.parse_args()

    repo_root = Path(__file__).parent.parent
    branches = list_branches()
    if args.max_branches:
        branches = branches[: args.max_branches]
    if not branches:
        print("No origin/data-sync/* branches found. Fetch first: "
              "git fetch origin 'refs/heads/data-sync/*'", file=sys.stderr)
        return 1

    first_ref = branches[0][1]
    try:
        prev = git_show(f"{first_ref}^")
        print(f"seed: {first_ref}^ ({len(prev)} courses)")
    except subprocess.CalledProcessError:
        prev = []
        print(f"seed: none (parent of {first_ref} unreadable), first entry = all added")

    history = {"generatedAt": branches[-1][0], "syncs": []}
    for date, ref in branches:
        snapshot = git_show(ref)
        entry = compute_diff(prev, snapshot, date)
        append_sync(history, entry)
        totals = entry["totals"] if entry else "no changes"
        print(f"{date}: {totals} ({len(snapshot)} courses)")
        prev = snapshot

    out = Path(args.out) if args.out else repo_root / "web/src/data/updates.json"
    write_json_atomic(out, history, ensure_ascii=False)
    write_json_atomic(out.parent / "updates_latest.json", latest_entry(history), ensure_ascii=False)
    print(f"wrote {out}: {len(history['syncs'])} syncs, {out.stat().st_size} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
