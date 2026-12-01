# Engines — how a wave's builders are dispatched

Three ways to run the same wave. Everything around a wave — install, `ck-shot verify`, fixer
dispatch, plan writes, the commit — is the orchestrator's in every engine.

| Engine | When | What it adds |
|---|---|---|
| `agents` (default) | every run | one message of `Agent` calls per wave; nothing to set up |
| `workflow` | `--workflow`, or chosen at the gate; offered only at ≥ 20 units and only when the `Workflow` tool is in this session | schema-checked verdicts, the retry one tier up scripted, a resumable run per wave |
| `team` | `--team`, or chosen at the gate; offered only when `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` and the docs leave a cross-layer contract open | teammates negotiate the open contract before wave 0 writes it |

A plain `Agent` message already runs its agents at the same time, so `workflow` buys no speed;
pick it for scale and resume. Never pick an engine for the user: a missing signal is one hint
line, never an extra question.

## `agents`

One message, one `Agent` call per unit of the wave:

```
Agent({ subagent_type: "ck-oneshot:unit-builder", model: "<tier from .ck-oneshot/models>",
        description: "<T-NN> <title>", prompt: <the unit prompt> })
```

No `isolation`: units own disjoint files and builders cannot run git. A unit whose verdict is
`partial` is retried once, one tier up, in the next message (SKILL Phase 6 step 3).

## The unit prompt (every engine)

`ck-shot brief <IDs>` writes each unit's brief and prints `BRIEF T-NN <path>`. The prompt is
two lines, never more — everything else is in the brief:

```
Unit <T-NN> — <title>. Brief: <the BRIEF path>
Read the brief first; write your verdict to the file it names and reply with one line.
```

The brief carries the section, the requirement lines, the contracts and the contract changes
since wave 0, `## Stack`, `## Conventions`, the design lines, the issue path in an issue run,
and the builder-contract path. Extra lines for one unit (a retry, a blocked answer, an
approved design departure) go in with `ck-shot brief <ID> --note "<line>"`, never in the prompt.

## Fixers

One `ck-oneshot:fixer` per unit with `ERROR` lines, in one message, `model:` the unit's tier
(one tier up from round 2):

```
Unit <T-NN>. Brief: <the brief path>
Errors: grep '^ERROR <T-NN> ' <root>/.ck-oneshot/logs/errors (logs beside it)
Check: <one command narrowed to the unit's files>
Verdict file: <root>/.ck-oneshot/verdicts/<T-NN>.fix.md
<only spec-check, design-check or smoke lines for this unit, pasted — omit when none>
```

A unit-test failure is an `ERROR` line on the unit that owns the test file, like any other.

### E2E fixer

Phase 7 only, alone — no other fixer runs beside it, because it may edit the files of the units
its journeys cross (its brief's `## Journey files`):

```
Unit <T-NN> — e2e. Brief: <the brief path>
Errors: grep '^ERROR <T-NN> ' <root>/.ck-oneshot/logs/errors (logs beside it, test-e2e.log)
Check: <the test-e2e command narrowed to the failing spec files>
Verdict file: <root>/.ck-oneshot/verdicts/<T-NN>.fix.md
```

`UNOWNED` lines → one fixer with `Unit UNOWNED. Files: <the paths they name>` in place of the
brief line, and `UNOWNED.fix.md`. After the round, `ck-shot verdicts <IDs>` shows the fix
statuses, deps and contract requests — converge them as after a wave.

## `workflow` — `workflows/shot-wave.js`

One `Workflow` call per wave, by name, never as an inline script:

```
Workflow({ name: "shot-wave", args: { wave: <n>, units: [{ id: "T-04", model: "sonnet", prompt: "<the unit prompt>" }, …] } })
```

- **Args** — `wave`, and `units`: each `{id, model, prompt}` — the two-line unit prompt, whose
  brief path is absolute (`${CLAUDE_PLUGIN_ROOT}` is empty in a workflow's agents).
- **Returns** — `{wave, status: {T-NN: done|partial|blocked|null}, tiers: {T-NN: model},
  missing: [T-NN]}` — never the verdicts themselves: they are on disk, read with
  `ck-shot verdicts`. Partial units were already retried one tier up.
- **Fallback** — a unit under `missing`, or a run that fails, is dispatched inline with the
  `agents` engine. A resumed run replays cached results without re-writing files:
  `ck-shot verdicts` names a `MISSING` verdict file, and `ls` every path it lists before
  trusting one.
- Before the call, one line: units, tiers, agent count. After it: the run id.

## `team` — agent teams for an open cross-layer contract

Only for the contract, never for the waves. When the digest leaves an interface between two
layers undecided (the docs describe the web app and the API separately and never their
payloads), a short team settles it before wave 0:

1. Check `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` is `1` (`printenv`); otherwise this engine is
   not offered. The plugin never sets it. The session must be interactive.
2. Start 3 teammates by name, one per layer (`web`, `api`, plus `data` when there is a store)
   and a `contract-reviewer`. Each gets the digest, the stack and the draft contract list, and
   owns one draft file under `.ck-oneshot/contracts/<layer>.md`. They message each other to
   agree on every payload, then the reviewer checks both sides name the same fields and types.
3. The orchestrator reads the agreed drafts, folds them into the blueprint's contract list,
   ends the team, and continues with wave 0 and the `agents` engine.

Teams cost far more tokens than subagents and are experimental: say so at the gate, and keep
3–5 teammates.
