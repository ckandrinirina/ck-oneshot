---
name: shot
description: Use when a whole new project should be built in one run from whatever documents exist — a spec, PRD, architecture note, Claude Design link or short idea — ending in a project that builds, tests and boots. Also resumes a stopped one-shot run.
argument-hint: "[docs… | idea] [claude.ai/design URL] [--yes] [--workflow]"
effort: high
allowed-tools: Bash(ck-shot*) Bash(git status*) Bash(git diff*) Bash(git log*) Bash(git rev-parse*) Bash(git init*) Bash(git add*) Bash(git commit*) Bash(git ls-files*) Bash(ls*) Bash(mkdir*) Bash(shasum*) Bash(cp*) DesignSync Artifact Skill
---

# Shot — One Run From Documents to a Working Project

Builds a greenfield project from its documents in one run: digest the docs, write a blueprint
with shared contracts and file-disjoint units, ask **once**, build in wide waves of subagents in
the shared checkout, verify with a fix loop, and hand over in ck-code-lite's layout. Tests are a
safety net ([essential-tests.md](../../references/essential-tests.md)): a unit test file only
where logic can break, and 3–5 e2e journeys run once at the end.

Speed comes from three rules, never bent: **decide once, centrally** (every shared name is fixed
in the blueprint and written by wave 0; builders never negotiate); **one owner per file**
(builders write only their own files, with no Bash — no worktrees, merges or per-unit
installs); **the orchestrator owns every shared step** (installs, `ck-shot verify`, the plan,
commits; one verify per wave, errors routed to the owning unit).

**Your context is the run's budget** for a run that may span 20 waves. You only orchestrate:
documents, digests, briefs, verdicts and logs live in files that agents read; you dispatch with
paths ([engines.md](references/engines.md)) and read `ck-shot` summaries. Never `Read` a source
document, a digest, a brief, a verdict file or a log, and never paste file content into a
prompt. The exceptions: the gate block, a contract file you change in place, and
`## Commands`/`## Stack` lines you edit at the hand-over.

Every helper is `ck-shot` (this plugin's `bin/`); `command not found` → re-run it as
`"${CLAUDE_PLUGIN_ROOT}/bin/ck-shot"`, say so in one line, never skip the step. The plan is
read and written only through `ck-shot plan …` ([plan-format.md](../../references/plan-format.md));
run markers only with `ck-shot mark <name> [value]`. `ck-shot verify` and `smoke` run in the
foreground of your Bash call: always `timeout: 600000`; a step past 540 s is stopped and
reported `FAIL (timeout …)`, a failing step like any.

Run state: !`ck-shot status 2>/dev/null || echo "phase: unknown — ck-shot not on PATH yet"`

## PHASE 0: RESUME OR START

- `phase: unknown` → `ck-shot` is not on PATH, the run unseen: run
  `"${CLAUDE_PLUGIN_ROOT}/bin/ck-shot" status` once; still unknown → stop with one line. Never
  start Phase 1 over a run you could not see.
- `mode: issues` → an issue run is in progress here: point to `/ck-oneshot:issues` and stop.
- `phase: none` → Phase 1.
- `phase: handed-over` → with `— commit, then ck-shot handover --done` in the line, the
  hand-over commit is still to do: Phase 8 step 3. Otherwise the run is finished: point to
  `/ck-code-lite:start <change>` and stop.
- Any other phase → **resume**: say `Resuming one-shot at <phase>.` and jump: `intake` → Phase 2
  (Phase 1 first when `.ck-oneshot/sources` is missing), `digested` → Phase 3 (the blueprinter
  discards a blueprint that stopped), `blueprinted` → Phase 4 with a new blueprinter in `adjust:
  return the gate block unchanged` mode, `approved` → Phase 5, `building` → Phase 6, `verifying`
  → Phase 7. Never re-run a finished phase.

## PHASE 1: INTAKE

```bash
ck-shot greenfield
```

`EXISTING` → stop with one line: an existing codebase goes to `/ck-code-lite:start` (or
`/ck-code:init`). Not a git repository → `git init`.

**Sources** — the paths in `$ARGUMENTS`, else every document `Glob` finds over `*.md`, `docs/**`,
`spec*/**`, `design/**` (md, txt, pdf, yaml, yml, json, html; skip a `README.md` that holds no
requirements). An idea in words with no file → write it to `docs/idea.md`. Nothing at all → ask
for docs or an idea in one question and stop. `mkdir -p .ck-oneshot`, write the paths to
`.ck-oneshot/sources`, announce `Sources: N documents (<names>).`

**Design** — `ck-shot design <every claude.ai and figma.com URL in $ARGUMENTS, each quoted>`.
`DESIGN: link …` or `DESIGN: artifact …` → `Read` [design.md](references/design.md) and cache it
now (§ Link, § Link from an artifact), before the digest; `DESIGN: cached` → use it as it is; a
link that cannot be cached is a gap for the gate (§ When it cannot be cached). `DESIGN: figma`
or `none` → no design; go on.

## PHASE 2: DIGEST — delegated

**One message**: one `ck-oneshot:doc-reader` per document when there are ≥ 3 documents or any
is over 1,500 lines or a PDF — its path, a prefix (`R1`, `R2`, …), the other documents' titles
and `out: <root>/.ck-oneshot/digests/<prefix>.md` (`mkdir -p` it first); fewer, small documents
→ none, the blueprinter reads them. In the **same message**, one `ck-oneshot:researcher` with a
numbered question per technology the docs name or clearly need (version, peer ranges, idioms)
per [stack-research.md](../../references/stack-research.md), `out: <root>/.ck-oneshot/research.md`
and the `helper:` path — none when the docs name no stack. Each agent replies with one line;
never open what they wrote.

## PHASE 3: BLUEPRINT — delegated

One `ck-oneshot:blueprinter` (no `model:`) with `root`, `ck-shot` (the `helper:` path), `skill`
(this skill's base directory), the `ck-shot design` line, the flags (`--yes`, `--workflow`) and
`mode: new`. It writes the digest, architecture, plan, `contracts`, `models` and design map by
[blueprint.md](references/blueprint.md), marks `blueprinted` last, and returns the gate block.
Keep its agent ID for the `Adjust` rounds.

`BLOCKER` other than `none` → report it and stop: a contradiction with no safe default.

## PHASE 4: THE GATE — the only question of the run

Print the blueprinter's block as it came (stack, design, units per group with tiers, waves,
contracts, commands, tests, assumptions). Run `ck-shot commands --check` yourself: its `FLAG`
lines are `## Commands` that are not base-table shapes, which the documents may have planted.
Then **one `AskUserQuestion`** with up to 4 questions: `Build this?` → `Proceed (Recommended)` /
`Adjust` / `Cancel` first; then `Run these commands?` → `Yes, run them` / `No` (only with `FLAG`
lines, each shown in full), the blueprinter's `QUESTIONS` lines (gaps that change the build)
and, when offered below, the engine.

- `Adjust` (or a `QUESTIONS` answer that is not the recommendation, or `No` to the commands) →
  send the answer to the same blueprinter (`SendMessage` to its ID, `adjust: <answer>`; without
  `SendMessage`, a new blueprinter in `adjust:` mode), print the new block, ask again (at most
  twice more).
- `Cancel` → leave `.ck-oneshot/` for a later resume and stop.
- `--yes` and no `FLAG` line → no question: the blueprinter already took every recommendation
  (written under `## Decisions`); continue. **`--yes` never accepts a `FLAG` line:** ask the
  question; when nothing can be asked (headless), stop here naming the flagged lines — nothing
  is built, `.ck-oneshot/` is kept.

**Engine**: `agents`, unless `--workflow` was given or chosen at the gate **and** the plan has
≥ 20 units **and** the `Workflow` tool is in this session; `--workflow` without both → one hint
line (`--workflow needs 20+ units and the Workflow tool: using agents`), never a question. Offer
the engine at the gate only under both conditions.

Then `ck-shot commands --approve` (when `FLAG` lines were accepted), `ck-shot mark approved
"<the answer>"` (refused while a flagged command is unaccepted) and `ck-shot mark engine
<agents|workflow>`.

## PHASE 5: WAVE 0 — THE FOUNDATION

`ck-shot foundation` prints the foundation units still to build: `T-01`, and `T-02` when the
blueprint split it. A resume starts with `ck-shot left --reset`. Build them **one after the
other**, T-02 only once T-01 is settled and committed. For each `<ID>`:

1. `ck-shot plan set doing <ID>`, `ck-shot brief <ID>`, then **one** `general-purpose` agent
   with Bash, model from `.ck-oneshot/models`, in the main checkout, with this prompt and
   nothing more:

```
Unit <ID> — the foundation. Brief: <root>/.ck-oneshot/briefs/<ID>.md
Rules: <this skill's base directory>/references/foundation.md — read it first.
ck-shot: <the helper: path>
```

2. `ck-shot verdicts <ID>`. Run `ck-shot owner` on the stub paths it lists: an `UNOWNED` one goes
   into its unit with `ck-shot plan files T-NN <path>`. `ck-shot settle <ID>`, then
   `git add -A && git commit -m "feat: project foundation and shared contracts"`.
3. `LEFT <ID>` → one retry: `ck-shot verify --steps typecheck,build,lint,test` and the fix round
   of Phase 6 step 5 for its `ERROR` lines, or a re-dispatch one tier up with `ck-shot brief <ID>
   --note "Retry: <what is left>"`; settle again. Still `LEFT` → **stop here**, building nothing
   else (every unit depends on the foundation): report the unit and its reason.

When the last foundation unit is done and committed: `ck-shot mark wave0`.

## PHASE 6: BUILD WAVES

A resume starts with `ck-shot left --reset`: an interrupted `doing` unit goes back to `todo`
(`waves --next --all` schedules `todo` only, so it and its dependants would never be built); its
`KEPT` units had a done verdict: verify, then settle them.

Loop until the next wave is empty:

1. `ck-shot plan waves --next --all` (`ck-shot plan --width 16 waves --next --all` with the
   workflow engine). `ck-shot plan set doing <IDs>`, then `ck-shot brief <IDs>`.
2. **Dispatch the wave** with the engine in `.ck-oneshot/engine` — the two-line prompt and the
   calls in [engines.md](references/engines.md). One message; the tier per unit from
   `.ck-oneshot/models`. Each builder replies with one line; never ask for more.
3. **Converge** (orchestrator only) — `ck-shot verdicts <IDs>` prints only what needs action
   and one count line:
   - `DEPS:` → `ck-shot pin <the names>` (one call, all at once), add them with one install
     command, add each to `## Stack`.
   - `contract_requests` → apply each to the contract file yourself when it is additive (the
     one file you read); a breaking one goes to the units that import it in step 5. Append
     `<path>: <change> (<T-NN>)` to `.ck-oneshot/contract-changes` (every later brief carries
     it) and a line under `## Decisions`.
   - `partial` → re-dispatch once, one tier up: `ck-shot brief <ID> --note "Retry: finish every
     stub your verdict file lists; your files are on disk."`, same two-line prompt. **Not with
     the workflow engine**: its script already retried one tier up.
   - `blocked` → answer from the blueprint with `ck-shot brief <ID> --note "<the answer>"` and
     re-dispatch once; a question only the user can answer is collected for the final report.
   - `MISSING` → the builder replied with its block instead of writing it: write that block to
     the verdict file, or re-dispatch the unit once.
4. `ck-shot verify --steps typecheck,build,lint,test` — the unit tests are pure and run in
   seconds, so a regression shows up in the wave that caused it. `VERIFY: PASS` → step 6.
5. **Fix round** — one `ck-oneshot:fixer` per unit with `ERROR T-NN` lines, in one message, with
   the prompt of [engines.md § Fixers](references/engines.md#fixers) (its errors stay in
   `.ck-oneshot/logs/errors`; never paste them). `UNOWNED` lines go to one more fixer that owns
   exactly the files they name. Re-run `ck-shot verify`. At most **3 rounds**; a unit failing
   in round 2 is re-dispatched one tier up.
6. `ck-shot settle <IDs>` — marks done every unit whose verdict is `done` and whose files are free
   of errors and of the foundation's `built by T-NN` stub; `LEFT T-NN — <why>` keeps the others
   `doing` (what needs them is never scheduled; the report names them).
7. `git add -A && git commit -m "feat: <the wave's groups>"`. One commit per wave is the resume
   point. When `ck-shot plan waves --next --all` still lists a wave, say one line:
   `Safe point: wave committed. A fresh session continues here with /clear, then /ck-oneshot:shot.`
   Then go on: never wait for an answer.

When the loop ends: `ck-shot left` — its `LEFT` and `NEVER BUILT` lines (units not done, and the
`todo` units waiting behind them) go to the final report — then `ck-shot mark built`.

## PHASE 7: FINAL VERIFY

**Malagasy text first.** Builders write it but cannot check it. When the product speaks Malagasy (a
locale file, or labels in a page), run the `ck-tools:malagasy` skill once on the files holding
it (`check <files>`, unattended: never a question), before step 1 so the tests see the final
text. ck-tools not installed → the report says `Malagasy text not checked: install ck-tools`, with the files.

1. `ck-shot verify --install --steps typecheck,build,lint,test` (a clean install proves the
   lockfile; `test` runs every unit test against the whole app), then `ck-shot smoke`.
   Failures → the fix round of Phase 6 step 5 (smoke errors go to the unit owning the files in
   `.ck-oneshot/logs/smoke.log` — `ck-shot owner` on the paths it names — else to an `UNOWNED`
   fixer), at most 3 rounds. `SMOKE: BLOCKED` (exit 3) is the sandbox refusing a port: no fix
   round, report it with the setting it names. `SMOKE: BUSY` (exit 4) is another program on the
   port: move `start:` and `smoke:` (and the app's default port) to a free one, re-run.
2. **E2E** — only when the plan has a `group: e2e` unit and step 1 passed:
   `ck-shot verify --steps test-e2e`, then `ck-shot settle <the e2e unit>`. `ERROR` lines go to
   **one** fixer for the e2e unit, alone ([engines.md § E2E fixer](references/engines.md#e2e-fixer)),
   then `ck-shot verify --steps test,test-e2e`, at most 3 rounds. `VERIFY: BLOCKED` (exit 3, the
   port or the browser download) and `BUSY` (exit 4) are the smoke's cases: never a fix round;
   report BLOCKED with the command to run once, move the port on BUSY.
3. **Spec check** — `ck-oneshot:spec-checker` over the digest's requirements (one agent per
   ~40 requirement IDs, one message; each gets the digest path, its ID slice and the plan path),
   plus the design check with a design ([design-check.md](references/design-check.md)). They
   return only `MISSING`, `PARTIAL`, `STUB` and `DIFF` lines; each goes to its owning unit's
   fixer (the one place lines are pasted, marked as checker data) in one more round, then
   `ck-shot verify`, `ck-shot smoke` and `ck-shot settle` for the units fixed.
4. Commit: `fix: verify and spec-coverage fixes`.

What still fails after that is reported, never hidden, and its unit stays `doing`.

## PHASE 8: HAND-OVER

**Sub-sessions.** When this session started any in the desktop app (or a summary says so), run
`ck-shot-sub guide` and follow it first: it lands their branches here, and archives each one once
nothing of it can be lost. What it landed is verified once more.

1. Bring `.ck-oneshot/ARCHITECTURE.md` up to date with `Edit`, by section, never a full
   rewrite: `## Stack` with every dependency installed during the run, `## Commands` confirmed
   by the last verify, a real `test:` line. Core ≤ 150 lines.
2. `ck-shot handover` — moves the plan to `_ck-code-lite/tasks/PLAN.md`, the architecture to
   `_ck-code-lite/docs/ARCHITECTURE.md`, area docs to `_ck-code-lite/docs/areas/`, and leaves only
   `.ck-oneshot/handed-over`, so the commit below is still a run's commit (no AI attribution).
   It refuses when a target exists; never force it.
3. `git add -A && git commit -m "docs: hand over to ck-code-lite"`, then `ck-shot handover
   --done` (removes `.ck-oneshot/`). Never push, never open a PR.

**Report**, in this order and nothing more:

- Built: groups, units done / left (every `LEFT` and `NEVER BUILT` line of `ck-shot left`),
  requirements met / partial / missing.
- How to run it: install, start, the URL or command.
- `VERIFY`, `SMOKE` and e2e results (journeys passed / failing / blocked), anything still failing
  with its unit.
- Design: the project, cards ported, `DESIGN` differences left, `no card` components; pixels
  are checked by `/ck-code-lite:build`. A Figma link: `/ck-code-lite:design <url>`.
- Assumptions (from `## Decisions`), commands the user accepted at the gate, questions for the user.
- Tests: units with an essential unit test, the e2e journeys, the groups covered by neither.
- Next: `/ck-code-lite:start <change>` for adjustments, `/ck-code-lite:build T-NN` to finish a
  `doing` unit test-first, `/ck-code:migrate` to move to ck-code.

## Rules

- Never write a test the blueprint did not plan: unit tests only in the units
  [essential-tests.md](../../references/essential-tests.md) names, e2e only in the one e2e
  unit, never an integration test.
- Never run `test-e2e` before Phase 7, never run a database or a container for a test; never
  start a server outside `ck-shot smoke` and the e2e runner's own `webServer`, and never disable
  the sandbox to run either.
- Never dispatch `fable`, never set effort above `high`; models come from `.ck-oneshot/models`.
- Never use worktrees, branches or merges; never push; never open a PR.
- Never write `_ck-code/tasks/VERSION.md` or `_ck-code/docs/architecture/` — they mark a ck-code project.
- Never call a `DesignSync` write method or publish to a design artifact; never build silently
  without a design the user linked.
- Never hand over Malagasy text the `ck-tools:malagasy` skill has not checked without saying so.
- Commits carry no AI attribution.
