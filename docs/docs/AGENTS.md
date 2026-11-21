# Agent Instructions

## Source of truth and scope

- Follow [PROJECT_PLAN.md](PROJECT_PLAN.md), especially sections 12–14 and its execution contract. It is the approved source of truth; do not re-plan the product without a concrete blocker or requested scope change.
- Read [EXECUTION_STATUS.md](EXECUTION_STATUS.md) before work and keep its task status and handoff record current. It tracks execution; it does not authorize work or override the plan.
- Work on one explicitly requested task ID per request. Do not infer authorization for later tasks from the tracker. The design gate requires owner approval before main implementation. A1 has the specific boundaries in section 14 of the plan.
- Inspect the working tree and relevant files before editing; preserve owner and other agents' changes. Never create a Git commit unless explicitly requested.

## Coordination and handoff

- Before editing, record the assigned task, agent, scope and expected file ownership in the tracker's Active work table. Check existing claims and repository state first. Claims are advisory, not atomic locks.
- Use parallel agents only when explicitly authorized. Give each a clear non-overlapping scope and file ownership; agree on shared contracts before implementation. Coordinate access to shared files and do not overwrite concurrent work. If ownership or a stale claim is unclear, resolve it with the responsible agent or owner before editing the affected files.
- When multiple agents are working, the coordinating agent owns updates to `EXECUTION_STATUS.md`; other agents report their status, files, checks, blockers and handoff to the coordinator. In a single-agent session the working agent updates it. Keep the active table and task statuses accurate; record required review separately from completion.
- At handoff or completion record the outcome, actual changed files, tests and their results, omitted checks, blockers, decisions and next action. Never claim verification or owner approval that did not happen.

## Engineering and content

- Use the approved stack and scope in the plan. Read the actual instructions of applicable skills before using them; use the relevant frontend skills for their intended scope. Keep the project runnable and run checks appropriate to the change.
- Do not invent professional facts, metrics, endorsements or translations. Treat resume details as reviewable material and protect confidential and private information as required by the plan.
- Follow the plan's accessibility, multilingual, security, privacy and publication requirements. Record blockers or missing inputs rather than silently changing scope.
- Report results concisely in Persian: changed files, what works, checks performed, issues or blockers, and the suggested next task. For A1 also provide the proposed exact A2 prompt as required by the plan.
