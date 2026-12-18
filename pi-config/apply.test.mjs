import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const apply = fileURLToPath(new URL("apply.mjs", import.meta.url));

function fixture(t) {
  const home = mkdtempSync(join(tmpdir(), "pi-config-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const agentDir = join(home, "custom-agent");
  const env = { ...process.env, HOME: home, USERPROFILE: home, PI_CODING_AGENT_DIR: agentDir };
  const resolved = spawnSync(process.execPath, ["-p", "require('node:os').homedir()"], { env, encoding: "utf8" });
  assert.equal(resolved.stdout.trim(), home);
  return {
    path: (file) => join(home, file),
    write(file, text = "fixture\n") {
      const path = join(home, file);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text);
    },
    run: () => spawnSync(process.execPath, [apply], { env, encoding: "utf8" }),
  };
}

test("reconciles user resources and leaves projects and unrelated files alone", (t) => {
  const { path, write, run } = fixture(t);
  const removed = [
    ".agents/skills/extra/SKILL.md",
    "custom-agent/skills/extra.md",
    "custom-agent/agents/old.md",
    "custom-agent/prompts/old.md",
    "custom-agent/themes/old.json",
    "custom-agent/extensions/compact-at-85k.ts",
  ];
  const retained = [
    ".agents/skills/hunk-review/SKILL.md",
    "custom-agent/skills/tdd/SKILL.md",
    "custom-agent/agents/notes.txt",
    "custom-agent/extensions/other.js",
    "custom-agent/auth.json",
    "custom-agent/sessions/old.jsonl",
    "project/.agents/skills/extra/SKILL.md",
  ];
  for (const file of [...removed, ...retained]) write(file);
  write("custom-agent/settings.json", JSON.stringify({ packages: ["npm:other"], defaultModel: "custom" }));
  const link = path(".agents/skills/extra-link");
  symlinkSync(path("project/.agents/skills/extra"), link, "junction");

  for (let i = 0; i < 2; i++) {
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    if (i === 1) assert.doesNotMatch(result.stdout, /Removed /);
    for (const file of removed) assert.ok(!existsSync(path(file)), file);
    assert.ok(!existsSync(link));
    for (const file of retained) assert.equal(readFileSync(path(file), "utf8"), "fixture\n", file);
  }
  for (const file of ["themes/tokyo-night-border.json", "agents/tester.md", "prompts/parallel-work.md", "extensions/final-reply-border.js"]) {
    assert.ok(existsSync(path(`custom-agent/${file}`)), file);
  }
  assert.equal(
    readFileSync(path("custom-agent/extensions/final-reply-border.js"), "utf8"),
    readFileSync(new URL("final-reply-border.js", import.meta.url), "utf8"),
  );
  const settings = JSON.parse(readFileSync(path("custom-agent/settings.json"), "utf8"));
  assert.ok(settings.skills.includes("+skills/hunk-review/SKILL.md"));
  assert.equal(settings.defaultModel, "custom");
  assert.deepEqual(settings.packages, ["npm:other"]);
});

test("refuses to prune through a linked skill root", (t) => {
  const { path, write, run } = fixture(t);
  write("elsewhere/keep/SKILL.md");
  mkdirSync(path(".agents"));
  symlinkSync(path("elsewhere"), path(".agents/skills"), "junction");
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Expected a real directory/);
  assert.ok(existsSync(path("elsewhere/keep/SKILL.md")));
});
