import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

// Pi already preserves the full session on disk; compact only its model context.
export default function (pi: ExtensionAPI) {
  let compacting = false;

  pi.on("turn_end", (_event, ctx) => {
    const tokens = ctx.getContextUsage()?.tokens;
    if (tokens === undefined || tokens === null || tokens < 85_000 || compacting) return;

    compacting = true;
    ctx.compact({
      onComplete: () => { compacting = false; },
      onError: (error) => {
        compacting = false;
        if (ctx.hasUI) ctx.ui.notify(`Compaction failed: ${error.message}`, "error");
      },
    });
  });
}
