---
name: shot
description: Use when a whole new project should be built in one run from whatever documents exist — a spec, PRD, architecture note, API description, design doc, a Claude Design link or a short idea — fast, with many parallel subagents and only essential tests, ending in a project that builds, lints, passes its tests and boots, and that ck-code-lite or ck-code can take over. Also resumes a one-shot run that stopped. Argument is optional document paths or an idea, plus --yes, --workflow or --team.
argument-hint: "[docs… | idea] [claude.ai/design URL] [--yes] [--workflow] [--team]"
effort: high
allowed-tools: Bash(ck-shot*) Bash(git status*) Bash(git diff*) Bash(git log*) Bash(git rev-parse*) Bash(git init*) Bash(git add*) Bash(git commit*) Bash(git ls-files*) Bash(npm view*) Bash(pip index*) Bash(cargo search*) Bash(go list*) Bash(gem search*) Bash(npx -y ctx7*) Bash(printenv*) Bash(ls*) Bash(mkdir*) Bash(shasum*) Bash(cp*) DesignSync Artifact
---

# Shot — One Run From Documents to a Working Project

Builds a greenfield project from its documents in one run: digest the docs, write a blueprint
with shared contracts and file-disjoint units, ask **once**, then build in wide waves of
subagents in the shared checkout, verify (install, typecheck, build, lint, boot) with a fix
loop, and hand over in ck-code-lite's layout. Tests are a safety net, not a ceremony
([essential-tests.md](../../references/essential-tests.md)): a unit test file only where logic
can break, written by the same builder in the same wave, and 3–5 e2e journeys run once at the
end. No integration test, no per-unit test run.

Speed comes from three rules, never bent:

1. **Decide once, centrally.** Every name two units share is fixed in the blueprint and written
   by wave 0 before any builder starts. Builders never negotiate.
2. **One owner per file.** Builders write only their own files, in the main checkout, with no
   Bash — no worktrees, no merges, no per-unit installs or typechecks.
3. **The orchestrator owns every shared step**: installs, `ck-shot verify`, the plan, commits.
   One verify per wave, errors routed to the unit that owns the file.

**Your context is the run's budget.** Every line you read or write stays in it for every later
turn of a run that may span 20 waves. So you only orchestrate: documents, digests, the
blueprint, briefs, verdicts and error logs live in files that agents read; you dispatch with
paths and read helper summaries. Never `Read` a source document, a digest, a brief, a verdict
file or a log, and never paste file content into a prompt. The exceptions: the gate block, a
contract file you change in place, and `## Commands`/`## Stack` lines you edit at the hand-over.

Every helper is `ck-shot` (this plugin's `bin/`). `ck-shot: command not found` → re-run it as
`"${CLAUDE_PLUGIN_ROOT}/bin/ck-shot"`, say so in one line, never skip the step. The plan is
read and written only through `ck-shot plan …` ([plan-format.md](../../references/plan-format.md));
never `Read` or `Edit` it.

Run state: !`ck-shot status 2>/dev/null || echo "phase: unknown — ck-shot not on PATH yet"`

## PHASE 0: RESUME OR START

- `mode: issues` → an issue run is in progress here: point to `/ck-oneshot:issues` and stop.
- `phase: none` → Phase 1.
- `phase: handed-over` → the run is finished; point to `/ck-code-lite:start <change>` and stop.
- Any other phase → **resume**: say `Resuming one-shot at <phase>.` and jump to that phase's
  next step (`intake`/`digested` → Phase 3, `blueprinted` → Phase 4 with a new blueprinter in
  `adjust: return the gate block unchanged` mode, `approved` → Phase 5, `building` → Phase 6
  with `ck-shot plan open`, `verifying` → Phase 7). Never re-run a finished phase.

## PHASE 1: INTAKE

```bash
ck-shot greenfield
```

`EXISTING` → stop with one line: this plugin builds new projects; an existing codebase goes to
`/ck-code-lite:start` (or `/ck-code:init`). Not a git repository → `git init`.

**Sources** — the paths in `$ARGUMENTS`, else every document found by `Glob` over `*.md`,
`docs/**`, `spec*/**`, `design/**` with extensions md, txt, pdf, yaml, yml, json, html (skip
`README.md` when it is the only file and empty of requirements). An idea in plain words with no
file → write it to `docs/idea.md` and use that. Nothing at all → ask for the docs or an idea in
one question and stop.

`mkdir -p .ck-oneshot` and write the paths to `.ck-oneshot/sources`. Announce: `Sources: N
documents (<names>).`

**Design** — `ck-shot design <every claude.ai and figma.com URL in $ARGUMENTS, each quoted>`.
`DESIGN: link …` or `DESIGN: artifact …` → `Read` [design.md](references/design.md) and cache it
now (§ Link, § Link from an artifact), before
the digest; `DESIGN: cached` → use it as it is; a link that cannot be cached is a gap for the
gate (§ When it cannot be cached). `DESIGN: figma` or `none` → no design; go on.

## PHASE 2: DIGEST — delegated

**Fan-out, one message**: one `ck-oneshot:doc-reader` per document when there are ≥ 3
documents or any is over 1,500 lines or a PDF — each with its path, a prefix (`R1`, `R2`, …),
the other documents' titles and `out: <root>/.ck-oneshot/digests/<prefix>.md` (`mkdir -p` it
first). In the **same message**, one `ck-oneshot:researcher` with a numbered question per
technology the docs name or clearly need (version, peer ranges, idioms) per
[stack-research.md](../../references/stack-research.md) and `out: <root>/.ck-oneshot/research.md`
— skip it when the docs name no stack (the blueprinter pins the stack it picks). Fewer, small
documents → no doc-readers: the blueprinter reads them. Each agent replies with one line;
never open what they wrote.

## PHASE 3: BLUEPRINT — delegated

One `ck-oneshot:blueprinter` (no `model:` — it inherits yours) with `root`, `ck-shot` (the
`helper:` path of the run state), `skill` (this skill's base directory), the `ck-shot design` line, the flags
(`--yes`, `--workflow`) and `mode: new`. It writes the digest, `.ck-oneshot/ARCHITECTURE.md`,
the plan, `contracts`, `models` and the design map, by
[blueprint.md](references/blueprint.md), and returns the gate block. Keep its agent ID for the
`Adjust` rounds.

`BLOCKER` other than `none` → report it and stop: a contradiction with no safe default.

## PHASE 4: THE GATE — the only question of the run

Print the blueprinter's block as it came (stack, design, units per group with tiers, waves,
contracts, tests, assumptions). Then **one `AskUserQuestion`** with up to 4 questions: the first is
always `Build this?` → `Proceed (Recommended)` / `Adjust` / `Cancel`; the others are its
`QUESTIONS` lines (gaps that change the build) and, when offered per
[engines.md](references/engines.md), the engine.

- `Adjust` (or a `QUESTIONS` answer that is not the recommendation) → send the answer to the
  same blueprinter (`SendMessage` to its ID, `adjust: <answer>`; without `SendMessage`, a new
  blueprinter in `adjust:` mode), print the new block, ask again (at most twice more).
- `Cancel` → leave `.ck-oneshot/` for a later resume and stop.
- `--yes` in `$ARGUMENTS` → no question: the blueprinter already took every recommendation
  and wrote it under `## Decisions`; continue.

Write the answer to `.ck-oneshot/approved` and the engine (`agents` unless chosen) to
`.ck-oneshot/engine`. `team` → run its contract phase now ([engines.md § team](references/engines.md#team--agent-teams-for-an-open-cross-layer-contract)).

## PHASE 5: WAVE 0 — THE FOUNDATION

`ck-shot brief T-01` (and `T-02` when the foundation is split). Then **one** `general-purpose`
agent with Bash, model from `.ck-oneshot/models`, in the main checkout, with this prompt and
nothing more:

```
Unit T-01 — the foundation. Brief: <BRIEF path>
Rules: <this skill's base directory>/references/foundation.md — read it first.
ck-shot: <the helper: path>
```

Then `ck-shot verdicts T-01`. Run `ck-shot owner` on the stub paths it lists: an `UNOWNED`
one goes into its unit with `ck-shot plan files T-NN <path>`. `ck-shot settle T-01`, `git add -A && git commit -m
"feat: project foundation and shared contracts"`, write the commit SHA to `.ck-oneshot/wave0`.

## PHASE 6: BUILD WAVES

Loop until the next wave is empty:

1. `ck-shot plan waves --next --all` (`ck-shot plan --width 16 waves --next --all` with the
   workflow engine). `ck-shot plan set doing <IDs>`, then `ck-shot brief <IDs>`.
2. **Dispatch the wave** with the engine in `.ck-oneshot/engine` — the two-line prompt and the
   calls in [engines.md](references/engines.md). One message; the tier per unit from
   `.ck-oneshot/models`. Each builder replies with one line; never ask for more.
3. **Converge** (orchestrator only) — `ck-shot verdicts <IDs>` prints only what needs action:
   - `DEPS:` → pin each with the researcher's method (one registry call for all), add them with
     one install command, add each to `## Stack`.
   - `contract_requests` → apply each to the contract file yourself when it is additive (the
     one file you read); a breaking one goes to the units that import it in step 5. Append
     `<path>: <change> (<T-NN>)` to `.ck-oneshot/contract-changes` (every later brief carries
     it) and a line under `## Decisions`.
   - `partial` → re-dispatch once, one tier up: `ck-shot brief <ID> --note "Retry: finish every
     stub your verdict file lists; your files are on disk."`, same two-line prompt.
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
6. `ck-shot settle <IDs>` — marks done every unit whose verdict is `done` and whose files are
   free of errors, and notes on the others what is left (they stay `doing`).
7. `git add -A && git commit -m "feat: <the wave's groups>"`. One commit per wave is the resume
   point. When `ck-shot plan waves --next --all` still lists a wave, say one line:
   `Safe point: wave committed. A fresh session continues here with /clear, then /ck-oneshot:shot.`
   Then go on: never wait for an answer.

When the loop ends, write the last SHA to `.ck-oneshot/built`.

## PHASE 7: FINAL VERIFY

1. `ck-shot verify --install --steps typecheck,build,lint,test` (a clean install proves the
   lockfile; `test` runs every unit test against the whole app), then `ck-shot smoke`.
   Failures → the fix round of Phase 6 step 5 (smoke errors go to the unit owning the files in
   `.ck-oneshot/logs/smoke.log` — `ck-shot owner` on the paths it names — else to an `UNOWNED`
   fixer). At most 3 rounds. `SMOKE: BLOCKED` (exit 3) is the sandbox refusing
   a port, not a code error: no fix round, never re-run it with the sandbox disabled — report
   it with the setting it names. `SMOKE: BUSY` (exit 4) is another program on the port: move
   `start:` and `smoke:` (and the app's default port) to a free one yourself, re-run.
2. **E2E** — only when the plan has a `group: e2e` unit and step 1 passed:
   `ck-shot verify --steps test-e2e`, then `ck-shot settle <the e2e unit>`. `ERROR` lines go to
   **one** fixer for the e2e unit, alone, with the prompt of
   [engines.md § E2E fixer](references/engines.md#e2e-fixer); then `ck-shot verify --steps
   test,test-e2e`. At most 3 rounds. `VERIFY: BLOCKED` (exit 3 — the sandbox refused the port or
   the browser download) and `VERIFY: BUSY` (exit 4) are the smoke's cases: never a fix round;
   report BLOCKED with the command for the user to run once, move the port on BUSY.
3. **Spec check** — `ck-oneshot:spec-checker` over the digest's requirements (one agent per
   ~40 requirement IDs, one message), each given the digest path, its ID slice and the plan
   path; plus the design check with a design
   ([design.md § Design check](references/design.md#design-check-phase-7)). They return only
   the `MISSING`, `PARTIAL`, `STUB` and `DIFF` lines; each goes to its owning unit's fixer
   (pasted into the fixer prompt — the one place lines are pasted) in one more round, then
   `ck-shot verify`, `ck-shot smoke` and `ck-shot settle` for the units fixed.
4. Commit: `fix: verify and spec-coverage fixes`.

What still fails after that is reported, never hidden, and its unit stays `doing`.

## PHASE 8: HAND-OVER

1. Bring `.ck-oneshot/ARCHITECTURE.md` up to date with `Edit`, by section, never a full
   rewrite: `## Stack` with every dependency installed during the run, `## Commands` confirmed
   by the last verify, a real `test:` line. Core ≤ 150 lines.
2. `ck-shot handover` — moves the plan to `_ck-code-lite/tasks/PLAN.md`, the architecture to
   `_ck-code-lite/docs/ARCHITECTURE.md`, area docs to `_ck-code-lite/docs/areas/`, removes `.ck-oneshot/`. It refuses when a
   target exists; never force it.
3. `git add -A && git commit -m "docs: hand over to ck-code-lite"`. Never push, never open a PR.

**Report**, in this order and nothing more:

- What was built: groups, units done / left, requirements met / partial / missing.
- How to run it: install, start, the URL or command.
- `VERIFY`, `SMOKE` and e2e results (journeys passed / failing / blocked), and anything still
  failing with its unit.
- Design: the project, cards ported, `DESIGN` differences left, `no card` components — and that
  pixels are checked by `/ck-code-lite:build`. A Figma link: `/ck-code-lite:design <url>`.
- Assumptions taken (from `## Decisions`) and questions for the user.
- Tests: the units with an essential unit test, the e2e journeys, and the groups covered by
  neither — `/ck-code-lite:build` adds tests there when they change.
- Next: `/ck-code-lite:start <change>` for adjustments, `/ck-code-lite:build T-NN` to finish a
  `doing` unit test-first, `/ck-code:migrate` to move to ck-code.

## Rules

- **One question per run** (Phase 4), plus at most two `Adjust` rounds. Nothing else asks.
- Never `Read` a source document, a digest, a brief, a verdict file or a log, and never paste
  file content into a prompt: agents read files, you read `ck-shot` summaries. Prompts are the
  two lines of [engines.md](references/engines.md).
- Never write a test the blueprint did not plan: unit tests only in the units
  [essential-tests.md](../../references/essential-tests.md) names, e2e only in the one e2e
  unit, never an integration test.
- Never run `test-e2e` before Phase 7, never run a database or a container for a test; never
  start a server outside `ck-shot smoke` and the e2e runner's own `webServer`, and never disable
  the sandbox to run either.
- Never dispatch `fable`, never set effort above `high`; models come from `.ck-oneshot/models`.
- Never use worktrees, branches or merges; never push; never open a PR.
- Never write `_ck-code/tasks/VERSION.md` or `_ck-code/docs/architecture/` — they mark a ck-code project.
- Never call a `DesignSync` write method or publish to a design artifact; never build silently without a design the user linked.
- Commits carry no AI attribution.
