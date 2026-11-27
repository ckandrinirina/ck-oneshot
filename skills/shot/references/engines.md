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

No `isolation`: units own disjoint files and builders cannot run git. A verdict with
`status: partial` is retried once, one tier up, in the next message, with its first verdict
appended to the prompt.

## The unit prompt (every engine)

```
Unit: <T-NN> — <title>
Section:
<ck-shot plan show T-NN, verbatim>
Requirements: <the digest lines of the IDs its criteria cite>
Contracts: <absolute paths of T-01's contract files and the app entry>
Stack:
<## Stack lines with idiom bullets>
Conventions:
<## Conventions lines>
<UI units with a design only — Design: <absolute docs/design-system path> · tokens: <tokensPath>
Cards: <the unit's line from .ck-oneshot/design-map>>
Builder rules: <absolute path of builder-contract.md>
Root: <absolute repository path>
<Contract changes since wave 0: one line each, only those this unit imports — omit when none>
```

The `builder-contract.md` path is this skill's base directory + `references/builder-contract.md`.

## `workflow` — `workflows/shot-wave.js`

One `Workflow` call per wave, by name, never as an inline script:

```
Workflow({ name: "shot-wave", args: { wave: <n>, units: [{ id: "T-04", model: "sonnet", prompt: "<the unit prompt>" }, …] } })
```

- **Args** — `wave`, and `units`: each `{id, model, prompt}`. Prompts carry absolute paths
  only: `${CLAUDE_PLUGIN_ROOT}` is empty in a workflow's agents.
- **Returns** — `{wave, verdicts: {T-NN: verdict|null}, tiers: {T-NN: model}, missing: [T-NN]}`.
  The verdict has the `unit-builder` shape. Partial units were already retried one tier up.
- **Fallback** — a unit under `missing`, or a run that fails, is dispatched inline with the
  `agents` engine. A resumed run replays cached verdicts without re-writing files: `ls` every
  `files_written` path before trusting one.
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
