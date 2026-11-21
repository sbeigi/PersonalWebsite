# Applying the revised Personal Branding documents

These are updated **copies**, not direct edits to the original Git repository. Copy or selectively merge after checking `git status` and any running Codex agents.

Files in this package:

- `AGENTS.md` — place at **repository root** so Codex reads project-wide instructions.
- `docs/PROJECT_PLAN.md` — revised scope, security, source-of-truth and owner decisions.
- `docs/DESIGN.md` — preserves historical design evidence, adds current approved design and new UX constraints.
- `docs/EXECUTION_STATUS.md` — preserves logs, marks A3.3 as **in progress in uploaded snapshot**, and updates authorization and backlog; **merge live status**, do not overwrite any newer Codex progress.
- `docs/AUTONOMOUS_EXECUTION.md` — task-by-task autonomous delivery contract and integration acceptance criteria.

**Critical:** If Codex is currently editing A3.3 or tracking files, finish that operation or use a Git diff/merge before replacing the uploaded status/design files. This package was created from the four files uploaded on 2026-11-21; it has no access to newer live repository edits. If an older `docs/AGENTS.md` still says 'one task per request', reconcile or remove its obsolete rules after preserving any other project-specific instructions, otherwise it may conflict with the new root `AGENTS.md`.

Suggested safe process:
1. Preserve all existing uncommitted changes and take a local backup/branch of current docs (do not stage secrets).
2. Review the differences between current documents and this package; merge concurrent A3.3 notes rather than blindly overwriting them.
3. Place root `AGENTS.md` and new `docs/AUTONOMOUS_EXECUTION.md`; replace or merge other documents to reflect the owner decisions.
4. Start Codex from repo root using the supplied compact starter prompt in the response. Test locally; do not authorize public deployment implicitly.

No source code, services, real credentials or builds are included in this archive.
