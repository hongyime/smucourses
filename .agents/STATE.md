## Activation complete - 2026-12-11

- Bootstrap PR #136 merged (`cbc3c76`); fix PR #137 (`a5dc9d1`) replaced `--slurp`/`gh pr checks --json` with manual pagination + REST check fetching (gh 2.46 incompatibilities found by local dry-run).
- Main protection live: required contexts `Build` + `Vercel`, admins enforced, strict (up-to-date) off.
- Sweep run 48805390572 auto-merged PR #135 (“merged checked head”); backlog sweep closed 70 superseded data-sync PRs and deleted 71 `data-sync/*` branches (history was already backfilled). 18 non-data-sync PRs remain untouched (dependabot + config-sync).
- Next daily cron (2026-12-12 00:00 UTC) is the first fully automatic cycle: sync → PR → checks → checked merge.

## Course updates visualisation + data-sync auto-merge - 2026-12-11

- Spec/plan: `.omo/plans/course-updates-automerge.md` (local-only; `.omo` is gitignored).
- Added `scripts/course_updates.py` snapshot diff + `scripts/backfill_updates.py`; backfilled `web/src/data/updates.json` (72 syncs, 2026-09-27 to 2026-12-11) and `updates_latest.json` from `data-sync/*` branch snapshots, spot-checked against branch snapshots. `transform_data.py` now appends future syncs. 28 pipeline tests pass.
- Web: `/updates` timeline + weekly chart + filters, per-course Change History, homepage latest-sync strip, Navbar link. `npm test`, lint, and build pass (3,732 pages).
- Auto-merge: new `data-sync` group in `.github/scripts/checked-bot-merge.py` (branch prefix + data-only paths + required Build/Vercel + exact head SHA re-check) and `.github/workflows/auto-merge-data-sync.yml`. Activation still requires main branch protection requiring Build + Vercel, then the backlog sweep (merge newest data-sync PR via checked script, close superseded PRs, delete branches) — both follow this PR's merge.
- Docs: `docs/scraper-pattern.md` replication guide + fill-in agent prompt (force-added; `docs/` is gitignored by the fleet template).

## Portability maintenance - 2026-09-27

- Added Linux wrappers for shared PowerShell data commands and a native TypeScript check command; documented PowerShell 7 and optional Windows scheduling. Stub dispatch contracts passed; no provider, pipeline, commit or push operation ran.

# Agent State

2026-09-16 baseline review — first STATE.md for this repo (handoffs/ was the
only prior .agents artifact).

Repo synced to origin/main at 2d382f5 (chore(config): bound maintenance
checkout and preserve repo rules, PR #26). Working tree clean.

Stack (per AGENTS.md — the master plan file):
- Next.js 15 App Router (SSG) under `web/`
- Tailwind CSS v4, Framer Motion, Lucide React
- Fuse.js for in-memory search
- Data pipeline in Python → `web/src/data/courses.json` (single source of truth)
- Cloudflare R2 for syllabus PDFs
- Vercel static deployment
- Free-tier only: NO backend DB, NO Supabase, NO paid services

Recent release lineage: PR #26 (config sync, LFS guard hardening — recorded
in `.agents/handoffs/20260915-config-release.json`), PR #24 (build/heartbeat
guards), PR #23 (dev dep bump js-yaml). The referenced `campus-auth-release.json`
under audit_results/ is for `sgCampusCore2026`, NOT this repo — batch briefing
noted this in error. Auth release is not applicable to smucourses (flat-file,
no auth).

`web/` npm audit: 0 vulnerabilities (production tree).

Open PRs: #16 Dependabot labeler 6→7, #15 Dependabot setup-python 6→7 —
workflow-only. No open GitHub issues.

Vercel deploy hold in effect until 2026-09-16T07:14:05Z; no pushes to main
this session.

Next: after hold lifts, verify the next Vercel deploy for main HEAD 2d382f5;
merge Dependabot workflow PRs after their hosted checks pass; no application
code work required.

## Reviewed workspace maintenance - 2026-09-27

Publish the reviewed portability and privacy maintenance from the current default branch, preserving concurrent upstream work and original workspace changes. Validation is limited to the documented offline fixtures and hosted checks; no live data job or deployment command was executed locally.
