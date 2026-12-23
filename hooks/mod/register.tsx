// ck-oneshot mod: the plugin's in-process hooks (Claude Code ≥ 2.1.334).
//
// Nothing here is load-bearing: the `shot` skill does the whole job without it, under --bare,
// --safe-mode or an older Claude Code.
//
//   cost guard         caps effort at high, gates Fable on the user, cheap default subagent model
//   attribution.text   no AI attribution in a one-shot run's commits
//   update check       a row and one toast when the marketplace serves a newer version
//   chat title         names the chat after its run (title.ts, chat.ts)
//   session.compact    compacts at a good moment, and says what any compaction keeps (compact.ts)
//
// Pure rules live in logic.ts. `$` never leaves this file.

import type { EngineInterface, Register } from "claude-code";

import {
  armIdle,
  compactIfDue,
  compactFloor,
  contextTokens,
  endsWithQuestion,
  forgetCompaction,
  parseCompactAt,
  spent,
  stopIdle,
  withKeep,
} from "./compact";
import type { CompactConfig } from "./compact";
import { registerTitle } from "./title";
import { registerUpdateCheck, startUpdateCheck } from "./update";
import {
  COMPACT_INSTRUCTIONS,
  COMPACT_KEEP,
  RUN_AGENTS,
  RUN_DIR,
  cappedEffort,
  guardDispatch,
  parentOf,
  shouldCompact,
} from "./logic";

let costGuardOn = true;
let updateOn = true;
let titlesOn = true;
let compactOn = true;
let compactAt = parseCompactAt(undefined);
// Builders and fixers dispatched from the main loop since the last compaction. Not reset per
// turn: background agents end in later notification turns, which dispatch none themselves.
let builders = 0;

// What compact.ts asks of this plugin.
const compaction: CompactConfig = {
  plugin: "ck-oneshot",
  isOn: () => compactOn,
  at: () => compactAt,
  keep: COMPACT_KEEP,
  onSpent: () => {
    builders = 0;
  },
};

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

// Once a main turn has ended: compact if this is a good moment for it (compact.ts). An interrupt
// or an error keeps the builder count for a later turn.
async function afterTurn(
  $: EngineInterface,
  reason: string,
  answer: string,
  cacheClosing = false,
): Promise<void> {
  try {
    const tokens = await contextTokens($);
    const isBig = (tokens ?? 0) >= compactFloor(compactAt);
    if (builders < 2 && !(isBig && (await runIsLive($)))) return;
    const all = await $.agent.list();
    const live = all.some(
      (a) => RUN_AGENTS.includes(a.type) && ["pending", "running", "waiting"].includes(a.status),
    );
    const runOver = shouldCompact({ reason, builders, live });
    const isCompacted = await compactIfDue(
      $,
      compaction,
      {
        reason,
        live: live || all.some((a) => a.status === "pending" || a.status === "running"),
        tokens,
        runOver,
        // A run's whole state is in .ck-oneshot/: no step is held only by the transcript.
        inProgress: false,
        asks: endsWithQuestion(answer),
        cacheClosing,
      },
      COMPACT_INSTRUCTIONS,
    );
    if (isCompacted) return;
    // Waves too small to be worth compacting are over all the same.
    if (runOver && !isBig) builders = 0;
    if (isBig && reason === "answer" && !cacheClosing)
      await armIdle($, () => void afterTurn($, reason, answer, true));
  } catch {
    // A turn already running, or a failed probe: the session stays as it is.
  }
}

export const register: Register = (on, options) => {
  costGuardOn = options.cost_guard !== false;
  updateOn = options.update_check !== false;
  titlesOn = options.chat_titles !== false;
  compactOn = options.compact_after_waves !== false;
  compactAt = parseCompactAt(options.compact_at);
  registerUpdateCheck(on);
  registerTitle(on, { plugin: "ck-oneshot", isOn: () => titlesOn });

  on("session.start", async ($, e, next) => {
    await startUpdateCheck($, updateOn);
    return next(e);
  });

  // ---- what every compaction keeps, the engine's own and the person's /compact included ----

  on("session.compact", async ($, e, next) => {
    // A subagent's transcript is its own.
    if (e.agentId !== undefined || !(await runIsLive($))) return next(e);
    const out = await next({ ...e, instructions: withKeep(compaction, e.trigger, e.instructions) });
    if (out.skip === undefined && e.trigger !== "precompute") {
      const said = spent(compaction, out.tokensBefore, out.tokensAfter);
      if (said) $.ui.toast(said);
    }
    return out;
  }).catch(($, e, next) => next(e));

  // ---- the cost guard (ck-code-lite's, word for word) ----
  // Runs in every project: it is a spending rule, not a workflow rule. Off with cost_guard.

  on("tool.call", { tool: "Agent" }, async ($, e, next) => {
    const g = costGuardOn ? guardDispatch(e) : undefined;
    if (g && "deny" in g) return { deny: g.deny };
    return next(g ? ({ ...e, ...g } as typeof e) : e);
  }).catch(($, e, next) => next(e));

  // A workflow script's agents never pass through the Agent tool: the same rules at their spawn.
  // Their effort is capped at turn.step, like every request.
  on("agent.spawn", async ($, e, next) => {
    if (!costGuardOn || e.workflow === undefined || e.resume !== undefined) return next(e);
    const g = guardDispatch({ subagent_type: e.subagentType, model: e.model, prompt: e.prompt });
    if (g && "deny" in g) return { deny: g.deny };
    return next(g?.model ? { ...e, model: g.model } : e);
  }).catch(($, e, next) => next(e));

  on("turn.step", async function* ($, e, next) {
    const effort = costGuardOn ? cappedEffort(e.effort) : e.effort;
    return yield* next(effort === e.effort ? e : { ...e, effort });
  });

  // ---- compaction ----

  on("tool.call", { tool: "Agent" }, async ($, e, next) => {
    if (e.agentId === undefined && RUN_AGENTS.includes(e.subagent_type ?? "")) builders += 1;
    return next(e);
  }).catch(($, e, next) => next(e));

  on("turn.start", async ($, e, next) => {
    if (e.agentId === undefined) stopIdle();
    return next(e);
  });

  on("turn.complete", async ($, e, next) => {
    const out = await next(e);
    if (e.agentId === undefined && compactOn && e.reason !== "aborted")
      $.clock.after(500, () => void afterTurn($, e.reason, e.answer));
    return out;
  });

  on("session.end", async ($, e, next) => {
    stopIdle();
    if (e.reason === "clear") {
      builders = 0;
      forgetCompaction();
    }
    return next(e);
  });

  // ---- attribution ----

  on("attribution.text", async ($, e, next) => {
    if ((e.kind === "commit" || e.kind === "pr") && (await runIsLive($)))
      return { text: "" };
    return next(e);
  });
};
