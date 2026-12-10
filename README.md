# pi-config

A personal, reproducible [Pi](https://pi.dev/) setup for Windows, WSL and Linux hosts. Installs the current Pi release, pinned subagents, web search and a question tool; configures Tokyo Night with transparent panels, fresh delegated contexts and an 85k-token early-compaction guard.

## Install

Run the script in an interactive terminal on the target OS. It runs [Pi’s official installer](https://docs.pi.dev/latest/quickstart) to install a copy that can update itself. If the installer finds Pi from an older version of this setup, choose **Migrate Pi to a managed installation**. If prompted, accept the offers to install Node.js and npm and to add Pi to PATH. On Linux, decline the offer to start Pi so this script can finish the setup first. The setup keeps your existing credentials and unrelated Pi settings.

```bash
# Linux, WSL, or SSH host
bash install.sh
```

```powershell
# Native Windows: run in Windows Terminal
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

Open a new terminal so `pi` is on PATH. Run `pi`, complete `/login` separately on each host, and choose a parent model with `/model`. Credentials and sessions stay on that host; they are **not** in this repository. The optional OpenAI Codex role mapping uses GPT-6 Luna for scouting, research, implementation and testing, and GPT-6 Sol for review/oracle; other providers inherit the parent model. Check access and mappings with `/subagents-models` after login.

`pi-subagents` supplies asynchronous background agent jobs and built-in scout, worker, reviewer, researcher and oracle roles; `pi-config/tester.md` adds focused test execution. `pi-web-access` adds search and page retrieval; `@probabl/pi-ask-user-question` adds interactive questions. Pi saves complete sessions; early compaction changes only what is sent to the model, not the stored transcript. A single large turn can still cross 100k before compaction runs.

## Parallel work

Run `/parallel-work <task>` in Pi to delegate work in a new Git worktree, a separate copy of the checkout. Pi asks about unresolved requirements before implementation. It reviews the changes before committing them. It removes the worktree after a merge or after it opens a pull request.

## Update

Clone this public repository once on each Linux host, then use the same command there for every update:

```bash
git clone https://github.com/maxerial-danielscha/pi-config.git ~/pi-config
bash ~/pi-config/install.sh
# Later:
bash ~/pi-config/update.sh
```

`update.sh` pulls the latest changes and runs the installer again. If local changes conflict with the update, the pull stops without overwriting them. On native Windows:

```powershell
git -C "$HOME\pi-config" pull --ff-only
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\pi-config\install.ps1"
```

Pi itself is not pinned. Run `pi update` if you only want to update Pi. The setup scripts still install fixed versions of the Pi packages. Review third-party extension code before you change those versions or grant project trust. Extensions run with your account’s permissions.
