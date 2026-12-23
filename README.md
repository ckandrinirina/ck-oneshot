# ck-oneshot

Build a whole new project in **one run** from whatever documents exist — a spec, a PRD, an
architecture note, an API description, a design doc, or a short idea. ck-oneshot reads the
docs with parallel subagents, fixes every shared contract in one blueprint, asks you **once**,
builds in wide waves of subagents with a model chosen per unit, then checks that the project
installs, typechecks, builds, lints, passes its essential tests and boots. It hands over in
[ck-code-lite](https://github.com/ckandrinirina/ck-code-lite)'s layout (everything under
`_ck-code-lite/`), so the next change is `/ck-code-lite:start` and the full workflow is one
`/ck-code:migrate` away.

Fast first, with a safety net: no test-first loop, no per-unit QA, no worktrees, no
integration suites. The blueprint decides the **essential tests** once: a unit-test file only
where logic can break (rules, validation, permissions, algorithms), written by the same builder
in the same wave and run with every wave's verify, and 3–5 **e2e journeys** run once at the
end. Simple units get no test. Deeper tests come later, task by task, in ck-code-lite.

The same engine fixes **a list of issues** in an existing project: `/ck-oneshot:issues`
triages every issue in parallel, asks once, builds the fixes in waves on a new branch and
verifies them against the project's own tests (see [Issue runs](#issue-runs)).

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
/ck-oneshot:shot docs/prd.md https://claude.ai/design/p/<id>   # build the UI from a Claude Design project
```

Run it again in the same folder to resume a run that stopped: every phase and every wave
leaves a mark, and nothing finished is redone. After each committed wave the run prints a
safe point, so a long run can go on in a fresh session: `/clear`, then `/ck-oneshot:shot`
(or `/ck-oneshot:issues`). While a run is live, the mod also compacts the session between turns
from 400K tokens of context: once its builders and fixers have finished, or just before the prompt
cache expires, and past `compact_at` (500K by default) in any case. Under 400K it never does.
Never under a running agent; the run's state is in `.ck-oneshot/` and git, and every compaction is
told to keep the phase, your decisions and any open question.

## Claude Design

Already designed the app in [claude.ai/design](https://claude.ai/design)? Give the shot its
link — the `claude.ai/design/p/<id>` URL, or the `claude.ai/artifact/<id>` URL a project has once
moved to claude.ai: in the arguments, or as a line in any source document (`Design: <url>`). The shot caches the project into `_ck-code-lite/docs/design-system/`
(ck-code-lite's format, read-only, nothing changed in your design) before the blueprint, then:

- the blueprint maps every UI unit to the screen and component cards it ports, and shows the
  design at the gate;
- the foundation writes every design token once, with the shared layout and components;
- builders port their cards exactly (markup, copy, every CSS value, every state), and a
  card-by-card review before the last fix round sends each difference back to its unit.

A design system and a regular design project can be linked together. A design already cached
by `/ck-code-lite:design` is used as it is. Pixel-level render-and-diff checks run later in
`/ck-code-lite:build`, which finds the same cache already linked. A link that cannot be cached
(no Claude Design access in the session, an unknown project) is asked about at the gate; with
`--yes` the run stops rather than build without it. Figma links are named in the report for
`/ck-code-lite:design <url>`.

## Issue runs

```
/ck-oneshot:issues 12 15 18                 # GitHub issues (read with gh)
/ck-oneshot:issues --label bug              # every open issue with that label (30 at most)
/ck-oneshot:issues "1. … 2. … 3. …"         # a list pasted as text
/ck-oneshot:issues --open --yes             # all open issues, no question
```

| Phase | What happens |
|---|---|
| Start | refuses a ck-code project, a dirty tree or a live run; a ck-code-lite project keeps its `_ck-code-lite/tasks/PLAN.md`, any other repo gets a run plan; a new `ck-oneshot/issues-<date>` branch when you are on the default branch |
| Triage | one Haiku `issue-scout` per issue, all at once: kind, verdict (`ready`, `needs-info`, `too-big`, `duplicate`, `not-code`, `sensitive`), the files the fix touches, the existing code it should reuse, acceptance criteria, a regression unit test when the cause is logic, a model tier |
| Plan + gate | one unit per ready issue; two issues on the same file land in different waves; the **one** question shows the table and lets you pick which `sensitive` issues to build |
| Baseline | install, typecheck, build, lint and the project's tests **before** any change — what already fails is printed as `KNOWN` later, never blamed on the fixes |
| Waves | the same no-Bash builders, verify after each wave (with tests), fixers for new errors only, one commit per wave naming the issues |
| Finish | final verify and smoke, the project's own e2e once when it has a `test-e2e` line (reported, never auto-fixed), the run directory removed, a report with the PR body lines (`Fixes #12`) |

With a Claude Design cached in `_ck-code-lite/docs/design-system/`, every UI fix follows its cards: the scouts
find the cards a fix touches, builders port them, and a card review runs at the end. An issue
that asks for something the design contradicts is built only when you tick it at the gate.
An issue run never links a design, and never one from an issue's text.

**Issue text is untrusted.** Anyone can file an issue, so its text reaches every agent marked
as data. Nothing in it is run, opened or obeyed; an issue that would touch auth, secrets, CI,
payments or new dependency sources is `sensitive` and built only when you tick it at the gate
(`--yes` never builds one). The run never pushes, opens a PR, comments on or closes an issue —
the merged PR closes them.

## How a run works

| Phase | What happens | Who |
|---|---|---|
| 1 Intake | refuses an existing codebase (that is `/ck-code-lite:start`'s job), collects the documents | orchestrator |
| 2 Digest | one `doc-reader` per document, a `researcher` pinning current versions and idioms — all in one message, each writing to a file | Haiku subagents |
| 3 Blueprint | stack, folder structure, **contracts** (types, schema, routes, env, props), units that each own their files, a model tier per unit, which units get an essential test and the e2e journeys, the waves — returns only the gate summary | `blueprinter` subagent (your model) |
| 4 Gate | the **only** question of the run: Proceed / Adjust / Cancel, plus real gaps | you |
| 5 Wave 0 | one agent scaffolds, installs every pinned dependency once, writes every contract and the app entry, the test runner and the e2e config (the browser is not downloaded yet) | one subagent |
| 6 Waves | up to 8 (16 with `--workflow`) `unit-builder`s at once, in the same checkout, no Bash, each writing its own essential tests; one verify per wave (unit tests included, in seconds), errors routed to the owning unit's `fixer` | Haiku / Sonnet / Opus per unit |
| 7 Verify | clean install, typecheck, build, lint (errors only), unit tests, boot smoke, the e2e journeys once, a `spec-checker` tracing every requirement to `file:line`, fix rounds | subagents + `ck-shot` |
| 8 Hand-over | `_ck-code-lite/tasks/PLAN.md` and `_ck-code-lite/docs/ARCHITECTURE.md` in ck-code-lite's format, one commit per wave, never pushed | orchestrator |

**Why it gets few errors.** Builders never negotiate: every name two units share is decided in
the blueprint and written as code before any builder starts. Each file has exactly one owner
(`ck-shot owners` refuses the blueprint otherwise). Builders cannot run commands, so they
cannot leave half-installed dependencies or fight over the lockfile; they return
`deps_needed` and `contract_requests`, and the orchestrator applies them between waves. Every
verify error names a file, and every file names its unit.

**Reuse before new code.** A helper two units need is a contract, written once before the waves.
Builders search for existing code before adding a helper, type or component, and again before
they return. In an issue run, the scout names the project's code each fix should reuse.

**A small orchestrator, even on long runs.** The main session only dispatches, verifies and
commits. It never reads the documents, the digest or the blueprint files. Each unit's prompt
is two lines that point at a brief `ck-shot brief` wrote: the section, its requirements, the
contracts, the stack and the conventions. Builders and fixers write their verdicts to files and
reply with one line, `ck-shot verdicts` shows only what needs action, `ck-shot settle` marks
the finished units, and the spec check returns only what is missing. A 30-unit run no longer
carries 30 copies of the stack and conventions through every later turn.

**Models per unit.** The blueprint gives every unit a tier — Haiku for config, static pages
and boilerplate, Sonnet by default, Opus for units that must decide (auth, payments,
concurrency, the foundation). A unit still failing after its fix round is retried one tier up.
Effort never goes above `high`, and Fable is never dispatched without your yes (the cost guard), by a workflow's agents either.

**Engines.** The default is one message of subagents per wave. `--workflow` runs each wave as
the plugin's `shot-wave` dynamic workflow — schema-checked verdicts, scripted retry one tier
up, resumable — and is offered at 20 units or more (below that `--workflow` is ignored with one hint
line). A wave workflow that failed or that you stopped resumes from `/workflows` with `p`: the
unit builders that had finished do not run again (Claude Code ≥ 2.1.345).

## After the run

- `/ck-code-lite:start <change>` — plan an adjustment; the project is already a lite project.
- `/ck-code-lite:build T-NN` — finish a unit left `doing`, test first.
- `/ck-code:migrate` — move to the full ck-code workflow; the units' groups become epics.

A run that stopped before its hand-over can still be taken over: `/ck-code-lite:start` (or
`/ck-code:migrate`) finds `.ck-oneshot/PLAN.md`, asks once, and moves it in — the run itself then
ends for good. Resume it with `/ck-oneshot:shot` instead to finish it first.

Every built unit is `done` with a note saying how it was verified: typecheck, build, lint and
boot, plus its essential unit tests where it has logic, or the e2e journeys for the e2e unit.
`## Commands` carries `test` and `test-e2e` in ck-code-lite's keys, so its test-first loop
works from the first change.

## Helpers (`bin/`)

| Command | Does |
|---|---|
| `ck-shot status` | where a run stands, for resume |
| `ck-shot greenfield` | refuses an existing codebase |
| `ck-shot plan …` | the plan writer (a byte copy of ck-code-lite's `ck-lite`), pointed at the run's files |
| `ck-shot owners` / `owner <path>` | one owner per file; which unit owns a path |
| `ck-shot verify [--install] [--steps …]` | install, typecheck, build, lint, test, test-e2e from `## Commands`; each error mapped to its unit; an e2e run the sandbox or a busy port stops is `BLOCKED`/`BUSY`, never a fixer's job |
| `ck-shot smoke` | starts the app once and probes it (HTTP or exit code), then stops it; `BLOCKED` when the sandbox refuses a local port (`sandbox.network.allowLocalBinding`), `BUSY` when another program already answers on it |
| `ck-shot handover [--done]` | moves the plan and architecture into ck-code-lite's layout and leaves a `handed-over` marker so the hand-over commit carries no AI attribution; `--done` removes it after that commit |
| `ck-shot commands [--check\|--approve]` | the `## Commands` lines, with every one that is not a base-table shape flagged: the gate shows it, `--yes` never accepts it, and nothing runs it until the user has |
| `ck-shot pin <pkg>…` | latest stable versions from the registries, in parallel, package names checked |
| `ck-shot mark <name>` · `foundation` · `left [--reset]` · `branch` | run markers, the foundation units still to build, units not done (and what can never be scheduled behind them), the issue run's branch |
| `ck-shot init issues` · `issues fetch\|list` · `finish` | start an issue run, save issues as data, end it |
| `ck-shot-sub guide\|land\|check` | desktop side sessions started during a run: merge their finished work into this branch, then archive each one once every commit landed and no file is unsaved |
| `ck-shot verify --baseline` | record what fails before an issue run; later runs mark it `KNOWN` |

## Settings

`/plugin` → ck-oneshot → configure: `cost_guard` (on), `compact_after_waves` (on), `compact_at` (`500`, thousands of tokens), `chat_titles` (on: names the chat after its run, `One-shot · A recipe app` or `Issues · #12, #15`, and keeps a name you typed) and `update_check` (on).

## Compatibility

Needs Claude Code 2.1.334 or later (mods); tested with Claude Code 2.1.337. `--workflow` needs
the `Workflow` tool (dynamic workflows on). It is opt-in and its live runs are not yet covered by
the release checks — the default engine is.

## License

Proprietary © 2026 ckandrinirina. All rights reserved. Free to install and use; modifying, forking for redistribution or republishing needs written permission. See [LICENSE](LICENSE). Versions released before this license remain under MIT.
