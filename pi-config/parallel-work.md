---
description: Delegate implementation and review in a new Git worktree
argument-hint: "<task>"
---

Task: ${@:-No task supplied. Ask the user what to build before starting.}

Act as the orchestrator. Delegate by default and keep ownership of the plan, integration, and delivery. Enable the subagent tools and check which models and roles are available.

1. Create a new branch in a separate Git worktree from the intended base. Leave the original checkout and its changes alone. Delegate scouting and use its findings to delegate a plan. If there is no planner role, give a suitable agent a read-only planning brief. Resolve open questions from the repository where possible. Ask the user about remaining ambiguities that affect the work, and wait for answers before implementation. Record the scope, acceptance criteria, and checks in the plan.
2. Pick the least expensive available model that can do each job reliably. Prefer Terra for narrow scouting or mechanical work and Luna for planning, implementation, and routine review when they fit. Use a stronger model for a difficult decision or high-risk review when you can name the risk that justifies it. Give each agent a precise brief: goal, worktree and base, files it owns, constraints, acceptance criteria, and checks to report.
3. Delegate implementation to workers. Run independent jobs in parallel and give concurrent writers separate worktrees. Wait for dependent results before proceeding. Integrate the changes, run the relevant checks, and send the complete diff and check results to a fresh reviewer. Resolve material findings and rerun affected checks before committing.
4. Commit the verified changes. Open a pull request unless the user or repository instructions call for a direct merge. If opening a pull request, push the branch and confirm the pull request exists before removing the worktree. If merging directly, confirm the changes landed on the target branch. Remove the clean worktrees you created only after delivery is confirmed. If delivery is blocked or a worktree still contains uncommitted or unintegrated work, preserve it and report its path. Report the commit, merge or pull request, checks, and cleanup status.
