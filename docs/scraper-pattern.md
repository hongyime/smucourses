# Reusable Scraper Pattern: Daily Sync → PR → Checked Auto-Merge → Static Site

How `hongyime/smucourses` keeps a static site's data fresh with no database and no manual merges — and how to copy it into another project, including by handing this file to another agent.

## The pattern in one picture

```
source API/site ──► fetch script ──► data/*_raw.json
                                        │
                                        ▼
                              transform script ──► web/src/data/*.json (+ updates.json history)
                                        │
 GitHub Actions cron (daily) ──► commit ──► data-sync/<date> branch ──► PR to main
                                        │
 main protection requires Build + deploy check
                                        │
 checked auto-merge (exact head SHA, data-only paths) ──► squash merge ──► static deploy
```

Reference implementation in this repo: `.github/workflows/data_sync.yml`, `scripts/fetch_courses.py`, `scripts/fetch_schedules.py`, `scripts/transform_data.py`, `scripts/course_updates.py`, `.github/scripts/checked-bot-merge.py`, `.github/workflows/auto-merge-data-sync.yml`, `web/src/lib/updates.ts`.

## Steps

1. **Probe the source.** Find the machine-readable endpoint behind the human site (JSON API beats HTML scraping). Record auth, pagination, and the stable entity key (here: course `code`).
2. **Fetch to raw files.** One script per source. Write atomically (`scripts/json_io.py::write_json_atomic`) so a crashed run never leaves half-written JSON. Keep raw output under `data/` — it is the audit trail and lets you rebuild history later.
3. **Transform to static JSON.** Normalise/dedupe/filter into the exact shapes the webapp imports. No database, no runtime API calls from the browser — the site is a static export (`output: 'export'` in `web/next.config.ts`).
4. **Generate change history at transform time.** Diff the new snapshot against the previously generated one *before overwriting it*, and append the entry (added/removed/changed + field-level `from → to`) to `updates.json` committed alongside the data (`scripts/course_updates.py`, called from `transform_data.py`). Also emit a small `updates_latest.json` (last sync only) for cheap homepage use. Normalize list-valued fields by sorting before comparing — values built from sets churn order between runs and will flood your history with fake changes.
5. **Schedule with GitHub Actions cron.** Daily (or steadier) `schedule: cron:` + `workflow_dispatch`, run fetch → transform, commit only the generated JSON, push a dated branch `data-sync/<YYYY-MM-DD>`, open a PR to `main`. Exit cleanly when nothing changed. See `data_sync.yml`.
6. **Require checks on `main` first.** Branch protection or a ruleset requiring your build check and deploy check. Without required checks, checked auto-merge refuses everything and GitHub-native auto-merge is unsafe — configure this *before* enabling any auto-merge (checklist below).
7. **Auto-merge only checked data PRs.** A script run from the default branch (never PR code) merges a PR only when: head branch matches `data-sync/*`, every changed file is a data path, PR is non-draft and same-repo, mergeable/clean, all required checks pass, and the head SHA is re-verified immediately before merging (`checked-bot-merge.py --group data-sync`, triggered by `workflow_run`/`status`/`workflow_dispatch` in `auto-merge-data-sync.yml`). Any failure leaves the PR open for a human.

## Copy-paste prompt for another agent

Give the agent this file plus the filled parameters:

```
Implement the daily-scraper pattern from docs/scraper-pattern.md in this repo.

Parameters:
- PROJECT=<name>
- SOURCE_URL_OR_API=<endpoint(s) to fetch>
- AUTH=<none | header | cookie — how the fetch authenticates>
- ENTITY=<the thing being synced, and its stable key field>
- SCHEMA_FIELDS=<fields to keep per entity in the generated JSON>
- OUTPUT_FILES=<generated JSON paths the webapp will import>
- SCHEDULE_CRON=<e.g. "0 0 * * *" UTC>
- BRANCH_PREFIX=data-sync/
- REQUIRED_CHECKS=<build check name, deploy check name>
- AUTO_MERGE_POLICY=checked-group (branch prefix + data-only paths + required checks + exact head SHA)

Hard rules:
- No database and no runtime fetching in the webapp. Generated static JSON only.
- Fetch scripts write raw JSON atomically; transform derives webapp JSON from raw.
- Diff each new snapshot against the previous generated one and append to updates.json (added/removed/changed with field-level from/to); sort list fields before comparing.
- Create PRs with a PAT or GitHub App token, never the default GITHUB_TOKEN (see pitfalls).
- Auto-merge script must run from the default branch on workflow_run/status/dispatch triggers only — never on pull_request, never checking out PR code with merge credentials.
- Auto-merge gate for data PRs: head branch prefix + data-only path allowlist + required checks passed + exact head SHA re-checked right before squash merge. Any doubt = leave the PR open.
- Do not enable auto-merge until main protection/ruleset requires the checks in REQUIRED_CHECKS.
- Add unit tests for the diff and for the merge-eligibility decision (eligible, non-data path, wrong branch, missing required check).

Deliverables: fetch script(s), transform script, daily Actions workflow, checked merge script + workflow, protection settings commands for me to run/verify, and a short README section. Verify with the pipeline tests, the webapp build, and a dry-run of the merge script against a real data PR.
```

## Branch-protection settings checklist (run once, before enabling auto-merge)

1. Capture exact check-context strings from a green PR: `gh pr checks <n>`.
2. Require the build + deploy contexts on `main`, e.g.:

```bash
gh api --method PUT repos/<owner>/<repo>/branches/main/protection -f \
  'required_status_checks[strict]=false' \
  -f 'required_status_checks[contexts][]=Build' \
  -f 'required_status_checks[contexts][]=Vercel' \
  -F 'enforce_admins=true' -F 'required_pull_request_reviews=null' -F 'restrictions=null'
```

3. Verify: `gh api repos/<owner>/<repo>/branches/main/protection --jq '.required_status_checks.contexts'`.
4. Only then enable the checked auto-merge workflow and dispatch one sweep.

## Pitfalls learned the hard way (all happened in this repo)

- **No protection = no auto-merge, silently.** The checked-merge script sat installed-but-disabled for months because `main` was unprotected; 89 data PRs piled up while every check was green. If PRs aren't merging, check protection first.
- **`GITHUB_TOKEN`-authored PRs don't trigger workflows.** Events caused by `GITHUB_TOKEN` (except dispatch) don't create new workflow runs, so checks never run and auto-merge can never pass. Use a PAT or GitHub App for PR creation (here: `secrets.GH_PAT || secrets.GITHUB_TOKEN`).
- **Dated branches pile up when merges stall.** One branch+PR per day, forever. Alert on open data-sync PR count; recovery for this repo was: backfill history from the branch snapshots in date order, merge only the newest PR, close the rest as superseded, delete branches. Never delete the branches before the backfill is verified — they may be the only copy of past snapshots.
- **Literal sequential merges of dated snapshots conflict.** Each branch forks from `main` as of its date; after the first merge, the rest conflict in the big JSON files. Process them in order at the *data* level (diff snapshot → snapshot), merge only the newest.
- **Set-order churn fakes changes.** List fields built from Python sets reorder between runs. Sort before comparing, or your history is noise.
- **PAT expiry stalls everything silently-but-safely.** If the token dies, PRs stop getting checks and stay open. Rotate yearly or move to a GitHub App.
- **Merge credentials must never execute PR code.** No `pull_request` triggers for merge workflows; read the merge policy from the default branch only.

## Verification commands

```bash
python3 -m unittest discover -s scripts/tests
gh pr checks <data-pr>                                   # required checks green
gh api repos/<owner>/<repo>/branches/main/protection --jq '.required_status_checks.contexts'
gh pr list --state open --search data-sync               # expect 0-1 going forward
```
