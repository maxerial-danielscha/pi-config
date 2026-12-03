# pi-config

A personal, reproducible [Pi](https://pi.dev/) setup for Windows, WSL and Linux hosts. Installs Pi 1.7.0, pinned subagents, web search and a question tool; configures Tokyo Night with transparent panels, fresh delegated contexts and an 85k-token early-compaction guard.

## Install

Requires Node.js 22.19+ and npm **in the target OS**. The scripts install to the current user's `~/.local` and modify only the named settings/resources under `~/.pi/agent/`; other settings and credentials are retained.

```bash
# Linux, WSL, or SSH host
bash install.sh
```

```powershell
# Native Windows: run in Windows Terminal with Git for Windows installed
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

Open a new terminal so `pi` is on PATH. Run `pi`, complete `/login` separately on each host, and choose a parent model with `/model`. Credentials and sessions stay on that host; they are **not** in this repository. The optional OpenAI Codex role mapping uses GPT-6 Luna for scouting, research, implementation and testing, and GPT-6 Sol for review/oracle; other providers inherit the parent model. Check access and mappings with `/subagents-models` after login.

`pi-subagents` supplies asynchronous background agent jobs and built-in scout, worker, reviewer, researcher and oracle roles; `pi-config/tester.md` adds focused test execution. `pi-web-access` adds search and page retrieval; `@probabl/pi-ask-user-question` adds interactive questions. Pi saves complete sessions; early compaction changes only what is sent to the model, not the stored transcript. A single large turn can still cross 100k before compaction runs.

## Update

Clone this public repository once on each Linux host, then use the same command there for every update:

```bash
git clone https://github.com/maxerial-danielscha/pi-config.git ~/pi-config
bash ~/pi-config/install.sh
# Later:
bash ~/pi-config/update.sh
```

`update.sh` fast-forwards the checkout and runs the pinned installer; local changes that conflict with the update stop the pull rather than being overwritten. On native Windows:

```powershell
git -C "$HOME\pi-config" pull --ff-only
powershell -NoProfile -ExecutionPolicy Bypass -File "$HOME\pi-config\install.ps1"
```

These scripts are idempotent, pin package versions, and do not install Node.js. For remote Linux, install Node.js 22.19+ in the user's environment first, then clone this repository and run `bash install.sh`. Review third-party extension source before upgrading pins or granting project trust; Pi extensions run with your account's permissions.
