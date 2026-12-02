// ck-oneshot mod: the plugin's in-process hooks (Claude Code ≥ 2.1.287).
//
// Nothing here is load-bearing: the `shot` skill does the whole job without it, under --bare,
// --safe-mode or an older Claude Code.
//
//   cost guard         caps effort at high, gates Fable on the user, cheap default subagent model
//   attribution.text   no AI attribution in a one-shot run's commits
//   update check       a row and one toast when the marketplace serves a newer version
//   session.compact    compacts the session once a run's builders have finished
//
// Pure rules live in logic.ts. `$` never leaves this file.

import type { EngineInterface, Register } from "claude-code";

import { registerUpdateCheck, startUpdateCheck } from "./update";
import {
  COMPACT_INSTRUCTIONS,
  RUN_AGENTS,
  RUN_DIR,
  cappedEffort,
  guardDispatch,
  parentOf,
  shouldCompact,
} from "./logic";

let costGuardOn = true;
let updateOn = true;
let compactOn = true;
// Builders and fixers dispatched from the main loop since the last compaction. Not reset per
// turn: background agents end in later notification turns, which dispatch none themselves.
let builders = 0;

// A one-shot run is live in this project: `.ck-oneshot/` beside the nearest `.git` above the
// session's directory (or in the directory itself). After the hand-over it holds only
// `handed-over` until `ck-shot handover --done`, so the hand-over commit is still a run's.
async function runIsLive($: EngineInterface): Promise<boolean> {
  for (let dir = await $.session.cwd(); ; ) {
    if (await $.fs.exists(`${dir}/${RUN_DIR}`)) return true;
    const up = parentOf(dir);
    if ((await $.fs.exists(`${dir}/.git`)) || up === dir) return false;
    dir = up;
  }
}

// Runs between turns: $.session.compact rejects while one runs, and a person who has already
// typed the next prompt keeps the session as it is. An interrupt or an error keeps the count
// for a later turn.
async function afterBuilders($: EngineInterface, reason: string): Promise<void> {
  try {
    const live = (await $.agent.list()).some(
      (a) =>
        RUN_AGENTS.includes(a.type) &&
        ["pending", "running", "waiting"].includes(a.status),
    );
    if (!shouldCompact({ reason, builders, live })) return;
    const out = await $.session.compact({ instructions: COMPACT_INSTRUCTIONS });
    // Compacted, or skipped (the next prompt is typed): either way these waves are spent.
    builders = 0;
    $.ui.toast(
      out.skip
        ? `ck-oneshot: not compacted, ${out.skip}`
        : "ck-oneshot: waves finished, session compacted",
    );
  } catch {
    // A turn already running, or a failed probe: the session stays as it is.
  }
}

export const register: Register = (on, options) => {
  costGuardOn = options.cost_guard !== false;
  updateOn = options.update_check !== false;
  compactOn = options.compact_after_waves !== false;
  registerUpdateCheck(on);

  on("session.start", async ($, e, next) => {
    await startUpdateCheck($, updateOn);
    return next(e);
  });

  // ---- the cost guard (ck-code-lite's, word for word) ----
  // Runs in every project: it is a spending rule, not a workflow rule. Off with cost_guard.

  on("tool.call", { tool: "Agent" }, async ($, e, next) => {
    const g = costGuardOn ? guardDispatch(e) : undefined;
    if (g && "deny" in g) return { deny: g.deny };
    return next(g ? ({ ...e, ...g } as typeof e) : e);
  }).catch(($, e, next) => next(e));

  on("turn.step", async function* ($, e, next) {
    const effort = costGuardOn ? cappedEffort(e.effort) : e.effort;
    return yield* next(effort === e.effort ? e : { ...e, effort });
  });

  // ---- compaction after builders ----

  on("tool.call", { tool: "Agent" }, async ($, e, next) => {
    if (e.agentId === undefined && RUN_AGENTS.includes(e.subagent_type ?? "")) builders += 1;
    return next(e);
  }).catch(($, e, next) => next(e));

  on("turn.complete", async ($, e, next) => {
    const out = await next(e);
    if (e.agentId === undefined && compactOn && builders >= 2 && e.reason !== "aborted")
      $.clock.after(500, () => void afterBuilders($, e.reason));
    return out;
  });

  on("session.end", async ($, e, next) => {
    if (e.reason === "clear") builders = 0;
    return next(e);
  });

  // ---- attribution ----

  on("attribution.text", async ($, e, next) => {
    if ((e.kind === "commit" || e.kind === "pr") && (await runIsLive($)))
      return { text: "" };
    return next(e);
  });
};
