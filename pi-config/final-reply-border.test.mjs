import assert from "node:assert/strict";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

// Set PI_TEST_RUNTIME to the managed release directory (the parent of node_modules).
const runtime = process.env.PI_TEST_RUNTIME;

test("Pi frames only completed final replies and keeps them within the terminal width", { skip: !runtime }, async () => {
  const packages = resolve(runtime, "node_modules", "@earendil-works");
  const load = (file) => import(pathToFileURL(join(packages, file)).href);
  const { AssistantMessageComponent, initTheme } = await load("pi-coding-agent/dist/index.js");
  const { theme } = await load("pi-coding-agent/dist/modes/interactive/theme/theme.js");
  const { loadExtensions } = await load("pi-coding-agent/dist/core/extensions/loader.js");
  const { stripTerminalSequences, visibleWidth } = await load("pi-tui/dist/index.js");
  initTheme("dark");
  const source = fileURLToPath(new URL("final-reply-border.js", import.meta.url));
  const { errors, extensions: [extension] } = await loadExtensions([source], process.cwd());
  assert.deepEqual(errors, []);

  const original = AssistantMessageComponent.prototype.updateContent;
  const start = async (mode) => {
    for (const handler of extension.handlers.get("session_start")) await handler({}, { mode, ui: { theme } });
  };
  await start("rpc");
  assert.equal(AssistantMessageComponent.prototype.updateContent, original);
  await start("tui");
  assert.notEqual(AssistantMessageComponent.prototype.updateContent, original);

  const text = (text, phase) => ({ type: "text", text, textSignature: phase && JSON.stringify({ v: 1, id: "message", phase }) });
  const message = (content, stopReason = "stop") => ({ role: "assistant", content, stopReason });
  const reply = message([
    { type: "thinking", thinking: "thinking only" },
    text("progress only", "commentary"),
    text("**Done** 界 😃 with a [link](https://example.org)", "final_answer"),
    text("```js\nconst a = 1;\n```", "final_answer"),
  ]);
  const component = new AssistantMessageComponent();
  const render = (width) => component.render(width).map(stripTerminalSequences);
  component.updateContent(reply, true);
  assert.ok(!render(30).join("\n").includes("╭"));
  component.updateContent(reply, false);
  for (const width of [30, 12, 6, 60]) {
    const lines = render(width);
    assert.ok(lines.every((line) => visibleWidth(line) <= width));
    const opening = lines.findIndex((line) => line.startsWith("╭"));
    if (width < 8) {
      assert.equal(opening, -1);
      continue;
    }
    assert.equal(lines.filter((line) => line.startsWith("╭")).length, 1);
    assert.match(lines.slice(0, opening).join("\n"), /thinking\s+only[\s\S]*progress\s+only/);
    assert.match(lines.slice(opening).join("\n"), /Done/);
    assert.match(lines.at(-1), /^╰─+╯$/);
  }
  component.setHideThinkingBlock(true);
  assert.match(render(45).join("\n"), /Thinking\.\.\.[\s\S]*╭/);
  for (const input of [
    message([text("Progress", "commentary")]),
    message([text("Partial")], "length"),
    message([text("Before tool"), { type: "toolCall" }], "toolUse"),
  ]) {
    component.updateContent(input);
    assert.ok(!render(30).join("\n").includes("╭"));
  }
  assert.ok(new AssistantMessageComponent(message([text("No phase")])).render(30).some((line) => line.includes("╭")));
  for (const handler of extension.handlers.get("session_shutdown")) await handler({}, { mode: "tui" });
  assert.equal(AssistantMessageComponent.prototype.updateContent, original);
});
