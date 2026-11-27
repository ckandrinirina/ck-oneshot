# ck-oneshot

Build a whole new project in **one run** from whatever documents exist — a spec, a PRD, an
architecture note, an API description, a design doc, or a short idea. ck-oneshot reads the
docs with parallel subagents, fixes every shared contract in one blueprint, asks you **once**,
builds in wide waves of subagents with a model chosen per unit, then checks that the project
installs, typechecks, builds, lints and boots. It hands over in
[ck-code-lite](https://github.com/ckandrinirina/ck-code-lite)'s layout, so the next change is
`/ck-code-lite:start` and the full workflow is one `/ck-code:migrate` away.

Fast first, careful later: no test-first loop, no per-unit QA, no worktrees, no database or e2e
suites during the run. Tests come afterwards, task by task, in ck-code-lite.

## Install

```
/plugin marketplace add ckandrinirina/ck-code
/plugin install ck-oneshot@ck-marketplace
```

## Use

```
/ck-oneshot:shot                         # every doc it finds: *.md, docs/, spec/, design/, PDFs
/ck-oneshot:shot docs/prd.md docs/api.yaml
/ck-oneshot:shot "a team todo app with boards, cards and email invites"
/ck-oneshot:shot --yes                   # no question: take every recommendation (headless runs)
/ck-oneshot:shot --workflow              # waves as a resumable dynamic workflow (≥ 20 units)
/ck-oneshot:shot --team                  # agent teams settle an open cross-layer contract first
```

Run it again in the same folder to resume a run that stopped: every phase and every wave
leaves a mark, and nothing finished is redone.

## How a run works

| Phase | What happens | Who |
|---|---|---|
| 1 Intake | refuses an existing codebase (that is `/ck-code-lite:start`'s job), collects the documents | orchestrator |
| 2 Digest | one `doc-reader` per document, a `researcher` pinning current versions and idioms — all in one message | Haiku subagents |
| 3 Blueprint | stack, folder structure, **contracts** (types, schema, routes, env, props), units that each own their files, a model tier per unit, the waves | orchestrator |
| 4 Gate | the **only** question of the run: Proceed / Adjust / Cancel, plus real gaps | you |
| 5 Wave 0 | one agent scaffolds, installs every pinned dependency once, writes every contract and the app entry | one subagent |
| 6 Waves | up to 8 (16 with `--workflow`) `unit-builder`s at once, in the same checkout, no Bash; one verify per wave, errors routed to the owning unit's `fixer` | Haiku / Sonnet / Opus per unit |
| 7 Verify | clean install, typecheck, build, lint (errors only), boot smoke, a `spec-checker` tracing every requirement to `file:line`, fix rounds | subagents + `ck-shot` |
| 8 Hand-over | `tasks/PLAN.md` and `docs/ARCHITECTURE.md` in ck-code-lite's format, one commit per wave, never pushed | orchestrator |

**Why it gets few errors.** Builders never negotiate: every name two units share is decided in
the blueprint and written as code before any builder starts. Each file has exactly one owner
(`ck-shot owners` refuses the blueprint otherwise). Builders cannot run commands, so they
cannot leave half-installed dependencies or fight over the lockfile; they return
`deps_needed` and `contract_requests`, and the orchestrator applies them between waves. Every
verify error names a file, and every file names its unit.

**Models per unit.** The blueprint gives every unit a tier — Haiku for config, static pages
and boilerplate, Sonnet by default, Opus for units that must decide (auth, payments,
concurrency, the foundation). A unit still failing after its fix round is retried one tier up.
Effort never goes above `high`, and Fable is never dispatched without your yes (the cost guard).

**Engines.** The default is one message of subagents per wave. `--workflow` runs each wave as
the plugin's `shot-wave` dynamic workflow — schema-checked verdicts, scripted retry one tier
up, resumable — and is offered at 20 units or more. `--team` uses agent teams, only to settle a
contract the documents leave open between two layers, before wave 0; it needs
`CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`, which the plugin never sets for you.

## After the run

- `/ck-code-lite:start <change>` — plan an adjustment; the project is already a lite project.
- `/ck-code-lite:build T-NN` — finish a unit left `doing`, test first.
- `/ck-code:migrate` — move to the full ck-code workflow; the units' groups become epics.

Every built unit is `done` with a note saying it was verified by typecheck, build, lint and
boot, **not by tests**. Wave 0 installs a test runner and one smoke test, so ck-code-lite's
test-first loop works from the first change.

## Helpers (`bin/`)

| Command | Does |
|---|---|
| `ck-shot status` | where a run stands, for resume |
| `ck-shot greenfield` | refuses an existing codebase |
| `ck-shot plan …` | the plan writer (a byte copy of ck-code-lite's `ck-lite`), pointed at the run's files |
| `ck-shot owners` / `owner <path>` | one owner per file; which unit owns a path |
| `ck-shot verify [--install]` | install, typecheck, build, lint from `## Commands`; each error mapped to its unit |
| `ck-shot smoke` | starts the app once and probes it (HTTP or exit code), then stops it; `BLOCKED` when the sandbox refuses a local port (`sandbox.network.allowLocalBinding`), `BUSY` when another program already answers on it |
| `ck-shot handover` | moves the plan and architecture into ck-code-lite's layout |

## Settings

`/plugin` → ck-oneshot → configure: `cost_guard` (on) and `update_check` (on).

## Compatibility

Needs Claude Code 2.1.287 or later (mods); tested with Claude Code 2.1.330. `--workflow` needs
the `Workflow` tool (dynamic workflows on); `--team` needs agent teams, which are experimental
and interactive-only. Both are opt-in and their live runs are not yet covered by the release
checks — the default engine is.

## License

MIT
