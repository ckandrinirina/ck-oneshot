// ck-oneshot mod: the plugin's in-process hooks (Claude Code ≥ 2.1.287).
//
// Nothing here is load-bearing: the `shot` skill does the whole job without it, under --bare,
// --safe-mode or an older Claude Code.
//
//   cost guard         caps effort at high, gates Fable on the user, cheap default subagent model
//   attribution.text   no AI attribution in a one-shot run's commits
//   update check       a row and one toast when the marketplace serves a newer version
//
// Pure rules live in logic.ts. `$` never leaves this file.

import type { EngineInterface, Register } from "claude-code";

import { registerUpdateCheck, startUpdateCheck } from "./update";
import { RUN_DIR, cappedEffort, guardDispatch, parentOf } from "./logic";

let costGuardOn = true;
let updateOn = true;

// A one-shot run is live in this project: `.ck-oneshot/` beside the nearest `.git` above the
// session's directory (or in the directory itself).
async function runIsLive($: EngineInterface): Promise<boolean> {
  for (let dir = await $.session.cwd(); ; ) {
    if (await $.fs.exists(`${dir}/${RUN_DIR}`)) return true;
    const up = parentOf(dir);
    if ((await $.fs.exists(`${dir}/.git`)) || up === dir) return false;
    dir = up;
  }
}

export const register: Register = (on, options) => {
  costGuardOn = options.cost_guard !== false;
  updateOn = options.update_check !== false;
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

  // ---- attribution ----

  on("attribution.text", async ($, e, next) => {
    if ((e.kind === "commit" || e.kind === "pr") && (await runIsLive($)))
      return { text: "" };
    return next(e);
  });
};
