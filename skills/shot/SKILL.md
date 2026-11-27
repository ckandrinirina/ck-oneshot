---
name: shot
description: Use when a whole new project should be built in one run from whatever documents exist — a spec, PRD, architecture note, API description, design doc, a Claude Design link or a short idea — fast, with many parallel subagents and no test-first ceremony, ending in a project that builds, lints and boots and that ck-code-lite or ck-code can take over. Also resumes a one-shot run that stopped. Argument is optional document paths or an idea, plus --yes, --workflow or --team.
argument-hint: "[docs… | idea] [claude.ai/design URL] [--yes] [--workflow] [--team]"
effort: high
allowed-tools: Bash(ck-shot*) Bash(git status*) Bash(git diff*) Bash(git log*) Bash(git rev-parse*) Bash(git init*) Bash(git add*) Bash(git commit*) Bash(git ls-files*) Bash(npm view*) Bash(pip index*) Bash(cargo search*) Bash(go list*) Bash(gem search*) Bash(npx -y ctx7*) Bash(printenv*) Bash(ls*) Bash(mkdir*) Bash(shasum*) Bash(cp*) DesignSync Artifact
---

# Shot — One Run From Documents to a Working Project

Builds a greenfield project from its documents in one run: digest the docs, write a blueprint
with shared contracts and file-disjoint units, ask **once**, then build in wide waves of
subagents in the shared checkout, verify (install, typecheck, build, lint, boot) with a fix
loop, and hand over in ck-code-lite's layout. No test suite is written or run — tests are left
to ck-code-lite after the hand-over.

Speed comes from three rules, never bent:

1. **Decide once, centrally.** Every name two units share is fixed in the blueprint and written
   by wave 0 before any builder starts. Builders never negotiate.
2. **One owner per file.** Builders write only their own files, in the main checkout, with no
   Bash — no worktrees, no merges, no per-unit installs or typechecks.
3. **The orchestrator owns every shared step**: installs, `ck-shot verify`, the plan, commits.
   One verify per wave, errors routed to the unit that owns the file.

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
  next step (`blueprinted` → Phase 4, `approved` → Phase 5, `building` → Phase 6 with
  `ck-shot plan open`, `verifying` → Phase 7). Never re-run a finished phase.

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

## PHASE 2: DIGEST

**Fan-out: one `ck-oneshot:doc-reader` per document in one message** when there are ≥ 3
documents or any is over 1,500 lines or a PDF; else read them inline. Each gets its path, a
prefix (`R1`, `R2`, …) and the other documents' titles. In the **same message**, one
`ck-oneshot:researcher` with a numbered question per technology the docs name or clearly need
(version, peer ranges, idioms) per [stack-research.md](../../references/stack-research.md) —
skip it when the docs name no stack; it then runs after the stack is chosen in Phase 3.

Merge the digests into `.ck-oneshot/digest.md`: requirements (keep the IDs), entities,
interfaces, constraints, then **gaps and contradictions**, deduplicated across documents.
With a design, add `## Design`: its screens and components from `docs/design-system/index.md`,
each screen matched to the requirement IDs it serves, and the screens no document mentions.

## PHASE 3: BLUEPRINT

`Read` [blueprint.md](references/blueprint.md) and follow it. In order:

1. Settle the stack (researcher results; a second researcher call for anything chosen now).
2. Write `.ck-oneshot/ARCHITECTURE.md` from
   [architecture-template.md](../../references/architecture-template.md): intro, `## Stack`,
   `## Commands` ([stack-commands.md](../../references/stack-commands.md)), `## Folder
   structure`, `## Decisions` (every assumption with its reason), `## Conventions`, and
   `## Areas` + `.ck-oneshot/areas/*.md` for large layers. Core ≤ 150 lines.
3. Write the units: `ck-shot plan init "<project name>"`, then sections on stdin to
   `ck-shot plan add` (IDs from `ck-shot plan next-id`). T-01 is the foundation.
4. `ck-shot owners` until `OK`. `ck-shot plan check` must print `OK`.
5. Write `.ck-oneshot/models` (one tier per unit, with the reason). With a design, write
   `.ck-oneshot/design-map` and the `## Design` line ([design.md § Blueprint](references/design.md#blueprint-and-the-design-map)).
6. `ck-shot plan waves --all` — the wave picture for the gate (8 wide; `--width 16` before
   `waves` with the workflow engine).

## PHASE 4: THE GATE — the only question of the run

Print the blueprint in one compact block: stack (with versions), the design (name, cards,
tokens, `⚠️` rows) or `none`, units per group with their tier, the waves, the contracts list, every assumption, and the gaps you could not settle. Then
**one `AskUserQuestion`** with up to 4 questions: the first is always
`Build this?` → `Proceed (Recommended)` / `Adjust` / `Cancel`; the others only for gaps that
change the build (a payment provider, a database the docs disagree on) and, when offered per
[engines.md](references/engines.md), the engine.

- `Adjust` → apply the answer to the blueprint, re-run Phase 3 steps 3–6 for what changed, ask
  again (at most twice more).
- `Cancel` → leave `.ck-oneshot/` for a later resume and stop.
- `--yes` in `$ARGUMENTS` → no question: take every recommendation, write each choice under
  `## Decisions`, and continue. A contradiction with no safe default still stops the run.

Write the answer to `.ck-oneshot/approved` and the engine (`agents` unless chosen) to
`.ck-oneshot/engine`. `team` → run its contract phase now ([engines.md § team](references/engines.md#team--agent-teams-for-an-open-cross-layer-contract)).

## PHASE 5: WAVE 0 — THE FOUNDATION

T-01 (and T-02 when the foundation is split) is built by **one** `general-purpose` agent with
Bash, model from `.ck-oneshot/models`, in the main checkout. Its prompt: the T-01 section, the
whole `.ck-oneshot/ARCHITECTURE.md`, `.ck-oneshot/digest.md`'s entities and interfaces, and these
rules:

- Scaffold with the stack's own tool or by hand; install **every** dependency `## Stack` pins,
  at the pinned version, once. Write the lockfile.
- Write every contract file, the app entry importing every unit's module by its planned path
  (with a throwaway stub file for each, `// built by T-NN`, so the entry compiles today), the
  typed config, `.env.example`, `.gitignore` with `.ck-oneshot/`, every script `## Commands`
  names, the test runner and **one** smoke test that passes.
- Run `ck-shot verify --install` until `VERIFY: PASS` (at most 3 rounds), then
  `ck-shot smoke` when the entry can already boot. Never run a dev server outside `ck-shot smoke`.
- With a design: the T-01 design work of [design.md § Blueprint](references/design.md#blueprint-and-the-design-map)
  (tokens, `tokensPath`, fonts, shared layout and components from their cards), under
  [builder-contract.md § Design](references/builder-contract.md#design) — the prompt gains the
  cache path and T-01's cards.
- Return: files written, the stub files created (path → unit), commands confirmed, anything that
  differs from the blueprint.

Then: a stub file created for a unit is listed in that unit's `files:` already — check with
`ck-shot owner <path>`. `ck-shot plan done T-01`, the note line, `git add -A && git commit -m
"feat: project foundation and shared contracts"`, write the commit SHA to `.ck-oneshot/wave0`.

## PHASE 6: BUILD WAVES

Loop until the next wave is empty:

1. `ck-shot plan waves --next --all` (`ck-shot plan --width 16 waves --next --all` with the
   workflow engine). `ck-shot plan set doing <IDs>`.
2. **Dispatch the wave** with the engine in `.ck-oneshot/engine` — prompts and calls in
   [engines.md](references/engines.md). One message; the tier per unit from `.ck-oneshot/models`.
3. **Converge** (orchestrator only):
   - `deps_needed` → pin each with the researcher's method (one registry call for all), add them
     with one install command, add each to `## Stack`.
   - `contract_requests` → apply each to the contract file yourself when it is additive; a
     breaking one goes to the units that import it in step 5. Record it as a line under
     `## Decisions`.
   - `blocked` → answer from the docs and the blueprint and re-dispatch once; a question only
     the user can answer is collected for the final report, the unit stays `doing`.
4. `ck-shot verify` (typecheck, build, lint). `VERIFY: PASS` → step 6.
5. **Fix round** — group the `ERROR T-NN …` lines by unit; one `ck-oneshot:fixer` per failing
   unit in one message, with its errors, its files, the contracts and a check command narrowed
   to its files. `UNOWNED` errors (a contract, the entry, a config) you fix yourself. Re-run
   `ck-shot verify`. At most **3 rounds**; a unit failing in round 2 is re-dispatched one tier up.
6. Each unit whose verdict is `done` and whose files are free of errors: `ck-shot plan done
   T-NN <files_written…>` and `ck-shot plan note T-NN "one-shot: no tests; verified by
   typecheck, build, lint and boot"`. A partial unit or one with errors left stays `doing` with
   a note naming what is left.
7. `git add -A && git commit -m "feat: <the wave's groups>"`. One commit per wave is the resume
   point.

When the loop ends, write the last SHA to `.ck-oneshot/built`.

## PHASE 7: FINAL VERIFY

1. `ck-shot verify --install --steps typecheck,build,lint,test` (a clean install proves the
   lockfile; `test` is wave 0's one smoke test, now against every unit), then `ck-shot smoke`.
   Failures → the fix round of Phase 6 step 5 (smoke errors go to the unit owning the files in
   the log, else to you). At most 3 rounds. `SMOKE: BLOCKED` (exit 3) is the sandbox refusing
   a port, not a code error: no fix round, never re-run it with the sandbox disabled — report
   it with the setting it names. `SMOKE: BUSY` (exit 4) is another program on the port: move
   `start:` and `smoke:` (and the app's default port) to a free one yourself, re-run.
2. **Spec check** — `ck-oneshot:spec-checker` over the digest's requirements (one agent per
   ~40 requirements, one message) with the unit list, plus the design check with a design
   ([design.md § Design check](references/design.md#design-check-phase-7)). `MISSING`,
   `PARTIAL`, `STUB` and `DESIGN` lines go
   to their owning unit's fixer in one more round, then `ck-shot verify` and `ck-shot smoke`
   once more.
3. Commit: `fix: verify and spec-coverage fixes`.

What still fails after that is reported, never hidden, and its unit stays `doing`.

## PHASE 8: HAND-OVER

1. Bring `docs/ARCHITECTURE.md` content up to date in `.ck-oneshot/ARCHITECTURE.md`: `## Stack`
   with every dependency actually installed, `## Commands` confirmed by the last verify, a
   real `test:` line. Core ≤ 150 lines.
2. `ck-shot handover` — moves the plan to `tasks/PLAN.md`, the architecture to
   `docs/ARCHITECTURE.md`, area docs to `docs/areas/`, removes `.ck-oneshot/`. It refuses when a
   target exists; never force it.
3. `git add -A && git commit -m "docs: hand over to ck-code-lite"`. Never push, never open a PR.

**Report**, in this order and nothing more:

- What was built: groups, units done / left, requirements met / partial / missing.
- How to run it: install, start, the URL or command.
- `VERIFY` and `SMOKE` results, and anything still failing with its unit.
- Design: the project, cards ported, `DESIGN` differences left, `no card` components — and that
  pixels are checked by `/ck-code-lite:build`. A Figma link: `/ck-code-lite:design <url>`.
- Assumptions taken (from `## Decisions`) and questions for the user.
- Untested: every group — no tests were written beyond the smoke test.
- Next: `/ck-code-lite:start <change>` for adjustments, `/ck-code-lite:build T-NN` to finish a
  `doing` unit test-first, `/ck-code:migrate` to move to ck-code.

## Rules

- **One question per run** (Phase 4), plus at most two `Adjust` rounds. Nothing else asks.
- Never write tests beyond wave 0's smoke test unless the docs require them.
- Never run a database, a container or a test suite beyond wave 0's smoke test; never start a
  server outside `ck-shot smoke`, and never disable the sandbox to run it.
- Never dispatch `fable`, never set effort above `high`; models come from `.ck-oneshot/models`.
- Never use worktrees, branches or merges; never push; never open a PR.
- Never write `tasks/VERSION.md` or `docs/architecture/` — they mark a ck-code project.
- Never call a `DesignSync` write method or publish to a design artifact; never build silently without a design the user linked.
- Commits carry no AI attribution.
