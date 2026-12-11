// ck-oneshot mod: pure rules, no `$`. The cost guard below is ck-code-lite's
// (hooks/mod/logic.ts), copied word for word from its "the cost guard" banner down.

// A one-shot run is live while `.ck-oneshot/` sits at the top of the project: its commits get
// no AI attribution, like every ck-code and ck-code-lite commit.
export const RUN_DIR = ".ck-oneshot";

// The directory a path's parent walk stops at: the first that holds `.git`, else the start.
export function parentOf(dir: string): string {
  const i = dir.replace(/\/+$/, "").lastIndexOf("/");
  return i <= 0 ? "/" : dir.slice(0, i);
}

// ---- compaction after builders ------------------------------------------------------------

// The agents a run dispatches by the wave. Two or more since the last compaction, with none
// still live and a turn that answered, mean the per-wave replies are spent: the phase, the
// plan, the verdicts and the commits all live in `.ck-oneshot/` and git, which a resume reads.
// Unlike ck-code-lite, a unit left `doing` does not hold it back: nothing a one-shot needs to
// go on sits only in the transcript.
export const RUN_AGENTS: readonly string[] = ["ck-oneshot:unit-builder", "ck-oneshot:fixer"];

export function shouldCompact(run: {
  reason: string;
  builders: number;
  live: boolean;
}): boolean {
  return run.reason === "answer" && run.builders >= 2 && !run.live;
}

export const COMPACT_INSTRUCTIONS =
  "A ck-oneshot run just dispatched waves of builders. Keep the run's phase, the last wave " +
  "committed, the final report and every question for the user word for word, and the next " +
  "command. Drop per-wave agent replies, verdicts and verify output: .ck-oneshot/, the plan " +
  "and git hold them, and /ck-oneshot:shot or /ck-oneshot:issues resumes from them.";

// What any compaction during a run keeps, the engine's own included.
export const COMPACT_KEEP =
  "A ck-oneshot run is live. Keep word for word: the skill running (/ck-oneshot:shot or " +
  "/ck-oneshot:issues), its arguments and phase; the wave under way; every decision and " +
  "instruction the user gave; any question still waiting for the user; the last failing check, " +
  "with its command; and the next step. Drop document contents, agent replies and verify " +
  "output: .ck-oneshot/, the plan and git hold them. End with what to read again before going " +
  "on: the run's state in .ck-oneshot/, and the skill reference of the current phase.";

// ---- the cost guard ----------------------------------------------------------------------

// Kept word for word in both plugins' mods; with both enabled each rule applies twice and
// changes nothing the second time. No request and no dispatch thinks above `high`: `xhigh`
// and `max` cost far more for work `high` already does. A numeric budget is left alone.
export function cappedEffort<E>(effort: E): E | "high" {
  return effort === "xhigh" || effort === "max" ? "high" : effort;
}

// Built-in agent types that would otherwise inherit the session's model — the most
// expensive one in play — when a dispatch names none. A registered plugin agent pins its
// own model in its frontmatter and is left alone; a fork always inherits.
export const DEFAULT_SUBAGENT_MODEL: Readonly<Record<string, "haiku" | "sonnet">> = {
  Explore: "haiku",
  "claude-code-guide": "haiku",
  "general-purpose": "sonnet",
};

// Fable is never chosen by the model alone: the person approves it first. A workflow script
// may name it by its full id, which the Agent tool does not take.
export function isFable(model: string | undefined): boolean {
  return /(^|[-.])fable($|[-[])/i.test(model ?? "");
}
export const FABLE_APPROVED = "[fable-approved-by-user]";
export const FABLE_DENY =
  `Fable is reserved for tasks the user approves. Ask the user with AskUserQuestion whether this task needs Fable; only on a yes, re-dispatch with ${FABLE_APPROVED} as the prompt's first line. Otherwise dispatch with haiku or sonnet.`;

export type Dispatch = {
  subagent_type?: string;
  model?: string;
  effort?: string;
  prompt: string;
};
export type DispatchPatch = { model?: string; effort?: string };

// What the guard does to one dispatch, an Agent call or a workflow's agent: deny it, rewrite its model or effort, or
// nothing (undefined).
export function guardDispatch(
  d: Dispatch,
): { deny: string } | DispatchPatch | undefined {
  if (isFable(d.model) && !d.prompt.trimStart().startsWith(FABLE_APPROVED))
    return { deny: FABLE_DENY };
  const patch: DispatchPatch = {};
  const model = DEFAULT_SUBAGENT_MODEL[d.subagent_type ?? "general-purpose"];
  if (d.model === undefined && model) patch.model = model;
  if (d.effort !== undefined && cappedEffort(d.effort) !== d.effort)
    patch.effort = "high";
  return Object.keys(patch).length ? patch : undefined;
}
