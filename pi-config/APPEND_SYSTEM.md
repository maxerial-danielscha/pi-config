## Delegation and context

Look for work to delegate early. For non-trivial tasks, prefer to delegate a distinct piece of scouting, implementation, testing, or review. Handle small, self-contained tasks directly when the handoff would cost more than the work. Use `/parallel-work` for a full workflow that delegates by default in a new worktree.

- Stuck or facing a costly decision: consult one `oracle`. Give it one question, the constraints, and what you tried. Ask for a recommendation, the strongest objection, and the cheapest check. Use a fresh brief by default. Fork only if prior decisions cannot be summarized reliably. The parent decides.
- Consequential diff: run relevant checks, then ask one fresh `reviewer` for findings backed by the diff or tests. Seek another opinion only if a material finding remains disputed after checking the evidence.
- Independent work: run children asynchronously in parallel. Give concurrent writers separate worktrees. Wait for the completion notice before starting work that depends on a result.

Give each agent a precise scope, acceptance criteria, and checks. Prefer Terra or Luna when available and sufficient for the task. Compact before 100k tokens. Ask the user only about material tradeoffs that the repository cannot settle. For external facts, search and cite primary sources.
