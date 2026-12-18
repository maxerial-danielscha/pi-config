import { AssistantMessageComponent } from "@earendil-works/pi-coding-agent";
import { Container, visibleWidth } from "@earendil-works/pi-tui";

function phase(block) {
  // OpenAI Responses stores the phase in a versioned signature; other providers may omit it.
  if (!block.textSignature?.startsWith("{")) return undefined;
  try {
    const signature = JSON.parse(block.textSignature);
    return signature.v === 1 ? signature.phase : undefined;
  } catch {
    return undefined;
  }
}

class ReplyFrame extends Container {
  constructor(children, color) {
    super();
    this.children = children;
    this.color = color;
  }

  invalidate() {
    super.invalidate();
    this.frame = undefined;
  }

  render(width) {
    if (width < 8) return super.render(width);
    const inner = width - 2;
    const lines = super.render(inner);
    if (this.frame?.lines === lines && this.frame.width === width) return this.frame.output;
    // Inline image protocols position their own cells. Leave those replies unframed.
    const widths = lines.map(visibleWidth);
    if (lines.some((line, i) => widths[i] > inner || /\x1b(?:_G|\]1337;File=)/.test(line))) {
      return super.render(width);
    }
    const rule = "─".repeat(inner);
    const edge = this.color("│");
    const output = [
      this.color(`╭${rule}╮`),
      ...lines.map((line, i) => `${edge}${line}\x1b[0m\x1b]8;;\x07${" ".repeat(inner - widths[i])}${edge}`),
      this.color(`╰${rule}╯`),
    ];
    this.frame = { lines, width, output };
    return output;
  }
}

export default function (pi) {
  let uninstall;
  pi.on("session_start", (_event, ctx) => {
    const prototype = AssistantMessageComponent?.prototype;
    if (ctx.mode !== "tui" || typeof prototype?.updateContent !== "function" || uninstall) return;
    const original = prototype.updateContent;
    const color = (text) => ctx.ui.theme.fg("borderAccent", text);
    const update = function (message, streaming) {
      original.call(this, message, streaming);
      if (this.isStreaming !== false || message.stopReason !== "stop") return;
      if (message.content.some((block) => block.type === "toolCall")) return;

      // Pi's extension API can transform Markdown but cannot wrap built-in assistant output.
      // Reuse Pi 1.10's rendered Markdown children, and do nothing if their layout changes.
      const slots = this.markdownSlots?.filter((slot) => slot.kind === "text");
      const text = message.content.filter((block) => block.type === "text" && block.text.trim());
      const children = this.contentContainer?.children;
      if (!Array.isArray(children) || slots?.length !== text.length || !text.length) return;
      const phases = text.map(phase);
      const explicitFinal = phases.includes("final_answer");
      const indices = slots.map(({ markdown }) => children.indexOf(markdown));
      if (indices.some((index, i) => index < 0 || (i > 0 && index <= indices[i - 1]))) return;
      const framed = new Set(indices.filter((_, i) => explicitFinal
        ? phases[i] === "final_answer"
        : phases[i] !== "commentary"));
      // Combine adjacent final text blocks, but don't pull thinking or commentary inside.
      const decorated = [];
      for (let i = 0; i < children.length;) {
        if (!framed.has(i)) {
          decorated.push(children[i++]);
          continue;
        }
        const start = i++;
        while (framed.has(i)) i++;
        decorated.push(new ReplyFrame(children.slice(start, i), color));
      }
      if (framed.size) this.contentContainer.children = decorated;
    };
    prototype.updateContent = update;
    uninstall = () => {
      if (prototype.updateContent === update) prototype.updateContent = original;
    };
  });
  pi.on("session_shutdown", () => {
    uninstall?.();
    uninstall = undefined;
  });
}
