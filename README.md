# pi-config

A personal [Pi](https://pi.dev/) setup for Windows, WSL, and Linux. It installs the current Pi release and fixed versions of four Pi packages. It also configures the Tokyo Night theme, fresh contexts for subagents, and a short list of user skills.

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

After migration or an update, exit any running Pi sessions and open a new terminal so `pi` is on PATH. Existing sessions keep their original Pi runtime, which can break background subagents if the old installation has been removed. Run `pi`, complete `/login` separately on each host, and choose a parent model with `/model`. Credentials and sessions stay on that host; they are **not** in this repository. The optional OpenAI Codex role mapping uses GPT-6 Luna for scouting, research, implementation and testing, and GPT-6 Sol for review/oracle; other providers inherit the parent model. Check access and mappings with `/subagents-models` after login.

`pi-subagents` supplies asynchronous background agent jobs and built-in scout, worker, reviewer, researcher and oracle roles; `pi-config/tester.md` adds focused test execution. `pi-web-access` adds search and page retrieval; `@probabl/pi-ask-user-question` adds interactive questions. Pi uses its built-in compaction to shorten what it sends to the model. It keeps the complete session on disk.

Both installers install [Hunk](https://www.hunk.dev/docs/agents/review-with-an-agent/) and its `hunk-review` skill for Pi. They keep the other skills listed in `pi-config/apply.mjs` if you already have them.

Install and update delete unlisted skills from `~/.agents/skills` and Pi’s user `skills` directory. Other agents can share `~/.agents/skills`, so back up any skills you want to keep before you run either script. The scripts also delete extra top-level agent and prompt Markdown files and theme JSON files from Pi’s user directory. They leave project files, other Pi packages, credentials, and sessions alone.

## Parallel work

Run `/parallel-work <task>` in Pi to delegate work in a new Git worktree, a separate copy of the checkout. Pi asks about unresolved requirements before implementation. It reviews the changes before committing them. It removes the worktree after a merge or after it opens a pull request.

## OpenAI Fast mode

With a supported OpenAI or OpenAI Codex model selected, run `/fast on` to request faster responses. Run `/fast off` to turn them off, or `/fast status` to see whether the selected model qualifies.

The [Fast mode extension](https://pi.dev/packages/@pi-plugins/fast-mode) starts off by default. Turn it on for a single session with `pi --fast`. It supports GPT-6 Luna, Sol, and Astra, as well as later GPT-6.1 and GPT-6.2 models. [OpenAI Fast mode](https://developers.openai.com/api/docs/guides/priority-processing) can cost more or use more of your plan’s allowance.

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
