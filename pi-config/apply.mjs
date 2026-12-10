import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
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

for (const [file, destination] of [
  ["tokyo-night-border.json", join(agentDir, "themes", "tokyo-night-border.json")],
  ["tester.md", join(agentDir, "agents", "tester.md")],
  ["parallel-work.md", join(agentDir, "prompts", "parallel-work.md")],
  ["compact-at-85k.ts", join(agentDir, "extensions", "compact-at-85k.ts")],
]) {
  mkdirSync(dirname(destination), { recursive: true });
  copyFileSync(join(source, file), destination);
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
if (original !== instructions) writeFileSync(instructionsPath, instructions);
writeFileSync(settingsPath, `${JSON.stringify(settings, null, 2)}\n`);

const subagentConfigPath = join(agentDir, "extensions", "subagent", "config.json");
const subagentConfig = readJson(subagentConfigPath);
mkdirSync(dirname(subagentConfigPath), { recursive: true });
writeFileSync(subagentConfigPath, `${JSON.stringify({ ...subagentConfig, defaultSubagentContext: "fresh" }, null, 2)}\n`);
console.log(`Configured Pi in ${agentDir}`);
