import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const source = dirname(fileURLToPath(import.meta.url));
const agentDir = process.env.PI_CODING_AGENT_DIR || join(homedir(), ".pi", "agent");
const settingsPath = join(agentDir, "settings.json");
const readJson = (path) => existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : {};
const settings = readJson(settingsPath);
if (!settings || Array.isArray(settings) || typeof settings !== "object") {
  throw new Error(`Expected a settings object in ${settingsPath}`);
}

// Merge only this harness's settings. Keep other packages, providers and preferences.
settings.theme = "tokyo-night-border";
settings.compaction = { ...settings.compaction, enabled: true, keepRecentTokens: 16_000 };

const skills = new Set([
  "codebase-design",
  "improve-codebase-architecture",
  "diagnosing-bugs",
  "grill-me",
  "handoff",
  "hunk-review",
  "simple-english",
  "tdd",
  "writing-for-agents",
]);
// Pi applies these paths relative to both ~/.agents and the agent directory.
settings.skills = ["!*", ...Array.from(skills, (name) => `+skills/${name}/SKILL.md`)];
if (settings.packages) {
  settings.packages = settings.packages.map((entry) => {
    const source = typeof entry === "string" ? entry : entry.source;
    if (!/^npm:pi-subagents(?:@|$)/.test(source)) return entry;
    return { ...(typeof entry === "string" ? { source } : entry), skills: [] };
  });
}

settings.subagents = {
  ...settings.subagents,
  defaultThinking: "medium",
  agentOverrides: {
    ...settings.subagents?.agentOverrides,
    scout: { ...settings.subagents?.agentOverrides?.scout, thinking: "low" },
    researcher: { ...settings.subagents?.agentOverrides?.researcher, thinking: "low" },
    worker: { ...settings.subagents?.agentOverrides?.worker, thinking: "medium" },
    reviewer: { ...settings.subagents?.agentOverrides?.reviewer, thinking: "high" },
    tester: { ...settings.subagents?.agentOverrides?.tester, thinking: "medium" },
    oracle: { ...settings.subagents?.agentOverrides?.oracle, thinking: "high" },
  },
  agentOverridesByProvider: {
    ...settings.subagents?.agentOverridesByProvider,
    "openai-codex": {
      ...settings.subagents?.agentOverridesByProvider?.["openai-codex"],
      scout: { ...settings.subagents?.agentOverridesByProvider?.["openai-codex"]?.scout, model: "openai-codex/gpt-6-luna" },
      researcher: { ...settings.subagents?.agentOverridesByProvider?.["openai-codex"]?.researcher, model: "openai-codex/gpt-6-luna" },
      worker: { ...settings.subagents?.agentOverridesByProvider?.["openai-codex"]?.worker, model: "openai-codex/gpt-6-luna" },
      tester: { ...settings.subagents?.agentOverridesByProvider?.["openai-codex"]?.tester, model: "openai-codex/gpt-6-luna" },
      reviewer: { ...settings.subagents?.agentOverridesByProvider?.["openai-codex"]?.reviewer, model: "openai-codex/gpt-6-sol" },
      oracle: { ...settings.subagents?.agentOverridesByProvider?.["openai-codex"]?.oracle, model: "openai-codex/gpt-6-sol" },
    },
  },
};

const resources = [
  { dir: "themes", suffix: ".json", file: "tokyo-night-border.json" },
  { dir: "agents", suffix: ".md", file: "tester.md" },
  { dir: "prompts", suffix: ".md", file: "parallel-work.md" },
  { dir: "extensions", file: "final-reply-border.js" },
];

function entries(dir) {
  const stat = lstatSync(dir, { throwIfNoEntry: false });
  if (!stat) return [];
  if (!stat.isDirectory()) throw new Error(`Expected a real directory at ${dir}`);
  return readdirSync(dir, { withFileTypes: true });
}

const obsolete = [];
const diskName = (name) => process.platform === "win32" ? name.toLowerCase() : name;
const sharedAgentsDir = join(homedir(), ".agents");
// Do not traverse a symlink or junction at ~/.agents or at either skill root.
const sharedAgentsStat = lstatSync(sharedAgentsDir, { throwIfNoEntry: false });
if (sharedAgentsStat && !sharedAgentsStat.isDirectory()) {
  throw new Error(`Expected a real directory at ${sharedAgentsDir}`);
}
for (const dir of new Set([join(sharedAgentsDir, "skills"), join(agentDir, "skills")])) {
  for (const entry of entries(dir)) {
    if (entry.name.startsWith(".") || skills.has(diskName(entry.name))) continue;
    if (entry.isDirectory() || entry.isSymbolicLink() || entry.name.endsWith(".md")) {
      obsolete.push({ path: join(dir, entry.name), recursive: entry.isDirectory() });
    }
  }
}
for (const { dir, suffix, file } of resources) {
  const path = join(agentDir, dir);
  for (const entry of entries(path)) {
    const name = diskName(entry.name);
    if (name === file) {
      if (!entry.isFile()) throw new Error(`Expected a regular file at ${join(path, file)}`);
    } else if (suffix && name.endsWith(suffix) && (entry.isFile() || entry.isSymbolicLink())) {
      obsolete.push({ path: join(path, entry.name) });
    }
  }
}

const instructionsPath = join(agentDir, "APPEND_SYSTEM.md");
const begin = "<!-- pi-harness:start -->";
const end = "<!-- pi-harness:end -->";
const block = `${begin}\n${readFileSync(join(source, "APPEND_SYSTEM.md"), "utf8").trimEnd()}\n${end}`;
const original = existsSync(instructionsPath) ? readFileSync(instructionsPath, "utf8") : "";
const start = original.indexOf(begin);
const finish = original.indexOf(end);
if ((start >= 0) !== (finish >= 0) || (start >= 0 && finish < start)) {
  throw new Error(`Malformed pi-harness markers in ${instructionsPath}`);
}
const instructions = start < 0
  ? `${original}${original && !original.endsWith("\n") ? "\n" : ""}${original ? "\n" : ""}${block}\n`
  : `${original.slice(0, start)}${block}${original.slice(finish + end.length)}`;
mkdirSync(agentDir, { recursive: true });
for (const { dir, file } of resources) {
  const destination = join(agentDir, dir);
  mkdirSync(destination, { recursive: true });
  copyFileSync(join(source, file), join(destination, file));
}
if (original !== instructions) writeFileSync(instructionsPath, instructions);
writeFileSync(settingsPath, `${JSON.stringify(settings, null, 2)}\n`);

const subagentConfigPath = join(agentDir, "extensions", "subagent", "config.json");
const subagentConfig = readJson(subagentConfigPath);
mkdirSync(dirname(subagentConfigPath), { recursive: true });
writeFileSync(subagentConfigPath, `${JSON.stringify({ ...subagentConfig, defaultSubagentContext: "fresh" }, null, 2)}\n`);
// Remove the copy left by older installs. Pi's built-in compaction stays enabled.
rmSync(join(agentDir, "extensions", "compact-at-85k.ts"), { force: true });
for (const { path, recursive = false } of obsolete) {
  rmSync(path, { force: true, recursive });
  console.log(`Removed ${path}`);
}
console.log(`Configured Pi in ${agentDir}`);
