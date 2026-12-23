# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.4.2] — 2026-12-23

### Added
- **chat names**: a run's chat is named after it, in the desktop sidebar and the terminal — `One-shot · A recipe app`, `Issues · #12, #15` — instead of a guess from its first words. No tokens; a name you typed is kept. The `chat_titles` setting turns it off.

## [2.4.1] — 2026-12-22

### Changed
- **README**: a `--workflow` wave that failed or was stopped resumes from `/workflows` with `p`, without re-running finished unit builders (Claude Code ≥ 2.1.345).

## [2.4.0] — 2026-12-17 (LTS)

Long-term-support release: the skills rewritten for current Claude models. No behaviour change.

### Changed
- **all skills and agents**: each RULES block is one line per rule, pointing to the phase that states it; incident histories became one-clause reasons; and CRITICAL, HARD GATE, STOP and bold-caps emphasis became plain imperatives, which current models follow without over-reacting. Every rule, gate, command, heading, link and output format is unchanged (skills + agents 64.8 → 64.4 KB).

## [2.3.1] — 2026-12-14

### Fixed
- **ck-shot-plan**: synced with ck-code-lite 2.5.1's plan writer — the suggestion to move to ck-code also fires at 150 tasks in all or 8 areas, not only past 40 open tasks.

## [2.3.0] — 2026-12-11

### Added
- **shot, issues**: side sessions the desktop app started during a run are handled at the end of it, before the pull request: their finished work is merged into the current branch and tested, then each session is archived. One with a conflict, unsaved files, an open PR or work still running stays open and is listed with the reason.
- **ck-shot-sub**: `land` merges a sub-session's work (never on the trunk, except during a running one-shot; a conflict leaves your checkout as it was); `check` says SAFE only when every commit it made has landed, on any branch it used, and nothing is uncommitted.
- **hook**: a reminder is added when a sub-session starts, so the work is brought back even outside a skill. It costs nothing in other sessions.

## [2.2.2] — 2026-12-11

### Changed
- **unit-builder**: builders search for an existing helper, type, hook or component before writing one, and again before they return. One they cannot import or extend is asked for as a contract request, not copied.
- **issues**: the scout names the existing code each fix should reuse, and the builder's brief carries it.
- **shot**: a helper two or more units need is now a contract, written once before the waves, so parallel builders no longer each write their own.

## [2.2.1] — 2026-12-11

### Changed
- **compaction**: the mod never compacts under 400K tokens any more (it started at 60K). From 400K it does at a good moment, a finished wave run or a prompt cache about to expire, and from 500K at the next turn's end in any case, never under a running agent.
- **compact_at**: 500 by default (was 150), and the floor is 80 % of it: set it to 150 to compact from 120K. A value you set yourself is kept.
- **compaction**: on a model whose window is smaller than the floor, only Claude Code's own auto-compact runs.

## [2.2.0] — 2026-12-11

### Added
- **compaction**: while a run is live, the session is also compacted when the context is large (`compact_at`, 150K by default) or just before the prompt cache expires, not only once the builders have finished. Never under a running agent.
- **compaction**: every compaction during a run, Claude Code's own included, is told to keep the phase, the wave under way, your decisions, any open question and the last failing check.

### Changed
- **compaction**: waves that leave a small context (under 60K tokens) are no longer compacted: it cost more than it saved.
- **plugin.json**: needs Claude Code 2.1.334 or later. An older Claude Code keeps the last version that fits it.

### Fixed
- **compaction**: the mod's own compaction never ran in Claude Desktop, the editors or the SDK, where Claude Code refuses the call it used, and said nothing. It now runs a `/compact` there.
- **cost guard**: a workflow script's agents no longer escape the Fable gate and the cheap default model. A Fable model named by its full id is caught too.

## [2.1.2] — 2026-12-11

### Changed
- **shot, issues**: Malagasy text the builders wrote goes through the `ck-tools:malagasy` skill once, before the final verify. Without ck-tools, the report says the text was not checked.

## [2.1.1] — 2026-12-10

### Fixed
- **issues**: `ck-shot issues fetch` with nothing to fetch says so before asking for the GitHub CLI, so the hint names what is really missing.
- **ci**: the Linux lint job passes again — literal `done` arguments are quoted and the smoke suite's `cd` calls are guarded.
- **ck-shot**: text piped into `grep -q` could, rarely, read a match as "not found" (a `pipefail` race). An error known before the run could be reported as new, and an end-to-end unit or a unit's file could be missed. The checks no longer depend on that pipe.
- **tests**: the smoke suite runs shellcheck on every shell script.

## [2.1.0] — 2026-12-09 (LTS)

Long-term-support release: the marketplace-wide clean-up of what every session and every run pays for. No behaviour change beyond what is listed.

### Changed
- **all skills**: every description is now 250 characters or fewer (2,366 → 1,743 characters in total). Descriptions load into every session, and past Claude Code's listing budget they are dropped altogether, which stops a skill from starting on a plain-language request. The triggers stay; the argument lists moved out, since `argument-hint` already carries them.
- **report**: the issue title goes through a quoted heredoc, as in ck-tools, so a title with quotes or `$` cannot break the command.

## [2.0.2] — 2026-12-08

### Added
- **shot**: Unity in the base command table (`typecheck: ck-unity compile`, `test: ck-unity test editmode`, no start or smoke), and `ck-shot commands` accepts the `ck-unity compile` / `ck-unity test …` shapes without a gate flag. Units write C# only; scenes and prefabs are hand-over steps.

## [2.0.1] — 2026-12-02

### Security
- **ck-shot**: the commands gate fails closed. In a shot run `verify` and `smoke` refuse a flagged `## Commands` line the user did not accept before the gate too, not only after it (a resumed or out-of-order run ran them unchecked).
- **ck-shot**: `## Commands` is read once per `verify`/`smoke` call; the commands that run are exactly the ones checked, so a line rewritten between the check and the run cannot slip through. `--steps` takes only `[a-z0-9-]` keys.

## [2.0.0] — 2026-12-02

A stabilization major: every finding of an audit and an independent review, verified and fixed. The plan writer is the ck-code-lite 2.0.0 copy.

### Breaking
- **shot**: the `team` engine and `--team` are removed (skill text, `references/engines.md`, README, argument hint). `--workflow` maps to the `workflow` engine explicitly: below 20 units it is ignored with one hint line, and a workflow wave is never re-dispatched by the skill (the script already retried one tier up).
- **ck-shot**: `brief` prints one count line (`--paths` for the old per-unit lines); `verdicts` prints only the units that need action plus one count line; `handover` leaves `.ck-oneshot/handed-over` until `handover --done`; `verify --baseline` exits 1 with no marker when install fails.

### Security
- `## Commands` derived from documents is now shown at the gate: `ck-shot commands` flags any line that is not a base-table shape, `--yes` stops at the gate for a flagged line, and after the gate `verify` and `smoke` refuse a flagged line the user did not accept. The blueprinter's gate block has a `COMMANDS:` line. A line holding a TAB or other control character, or a command prefixed by any variable other than `PORT`, `HOST`, `NODE_ENV` or `CI` (`LD_PRELOAD=`, `PATH=`, `BASH_ENV=`), is always flagged and can never be approved.
- `issue-scout` and `doc-reader` lose Bash and REPL; `researcher` keeps only `Bash(ck-shot pin*)` and `Bash(npx -y ctx7*)`, and registry lookups moved into `ck-shot pin` (package names checked). All three, and the fixer for checker lines, treat text as data, never instructions.
- `issues fetch` skips a URL of another repository and caps explicit ids at 30 (the newest).

### Fixed
- `error_files` reads `app/[id]/page.tsx`, `+page.svelte`, `app/(auth)/login/page.tsx(5,2)`, swift, dart, c, cpp, h, hpp, ex, exs and scala paths, and maps a monorepo path relative to its folder by its one owned suffix.
- A split foundation (T-01 then T-02) is dispatched, settled and committed one unit after the other; the run stops after wave 0 unless the foundation is done.
- Units left `doing` no longer hide their dependants: `ck-shot left [--reset]` puts interrupted units back to `todo` on resume and lists non-done and never-built units for the report (shot and issues).
- The hand-over commit carries no AI attribution.
- `settle` records only files that exist and belong to the unit, quotes glob characters in paths, and refuses a unit whose file still holds the foundation's `built by T-NN` stub (the spec-checker greps for it too).
- Status phases: the blueprinter's last write is the `blueprinted` marker; `intake` resumes at Phase 2; both skills have an explicit `phase: unknown` rule.
- `verify` and `smoke` per-step timeout (`CK_SHOT_STEP_TIMEOUT`, 540 s) and call budget (`CK_SHOT_VERIFY_BUDGET`, 570 s) report `FAIL (timeout)`; `verify.last` reads `RUNNING` meanwhile. The skills pass `timeout: 600000`.
- Baseline: a failed install is no baseline; a failure with no readable error line is recorded as `UNPARSED` and stays `KNOWN`.
- `ck-shot mark <name> [value]` replaces `: > .ck-oneshot/x`, which no allow rule matched.
- `finish` with an exclude file holding only its own line; a same-day second issue run takes `-2`, `-3`; `finish` deletes an empty branch it created (`ck-shot branch`).
- The smoke port in `stack-commands.md` and the architecture template is 41731, not 3000.
- `issues fetch` read a URL's number twice on macOS (`…/issues/6` became 66).

### Changed (tokens)
- `builder-contract.md` § Design and § Tests moved to `builder-contract-design.md` and `-tests.md`, linked by `ck-shot brief` only when a design line or a test file applies; `design.md` split into `design.md` (linking), `design-blueprint.md`, `design-check.md` and `design-issues.md`; `engines.md` workflow section moved to `engines-workflow.md`; both SKILL.md `## Rules` keep each guarantee once; agent descriptions are about 150 characters.

## [1.7.0] — 2026-12-02

### Changed
- **shot**: the hand-over writes ck-code-lite 1.28.0's layout, everything under `_ck-code-lite/` (`_ck-code-lite/tasks/PLAN.md`, `_ck-code-lite/docs/ARCHITECTURE.md`, `_ck-code-lite/docs/areas/`, the design cache in `_ck-code-lite/docs/design-system/`). It refuses an older lite plan at `tasks/PLAN.md` and an older ck-code stamp.
- **ck-shot-plan**: copied from ck-code-lite 1.28.0 (byte-identical). Its new `migrate` command is how a stopped run is taken over: `/ck-code-lite:start` or `/ck-code:migrate` move `.ck-oneshot/PLAN.md` and its docs into `_ck-code-lite/`.
- **issues**: `ck-shot init issues` reports `OLDLITE` for a lite project still on the old layout; the skill asks once and moves it before the run.

## [1.6.0] — 2026-12-01

### Added
- **shot**: the blueprint now plans the **essential tests**, once, in `references/essential-tests.md`. A unit whose criteria carry logic (rules, validation, permissions, an algorithm) owns one unit-test file beside its code. Its builder writes that file in the same wave. The tests are pure or in-memory and run with every wave's verify, so a regression shows up in the wave that caused it. Simple and `haiku` units get no test. An `e2e` unit with 3–5 critical journeys is built in the first wide wave, so it adds no wave, and it runs **once**, in the final verify. No integration test is ever written. The gate shows a `TESTS:` line.
- **ck-shot**: `verify --steps test-e2e` reports `BLOCKED` (exit 3) when the sandbox refuses the port or the browser download, and `BUSY` (exit 4) when the port is taken. Neither goes to a fixer. `brief` gives the e2e unit a `## Journey files` list of the units its journeys cross. `settle` marks the e2e unit done only after a passing `test-e2e` run, and notes on each unit whether it is unit-tested.
- **issues**: the scout names a regression unit test (`TEST:`) for a fix whose cause is logic, and the builder writes it with the fix. A project that already has a `test-e2e` line runs it once at the end. Its results are reported and never auto-fixed, because no baseline was taken for it.

### Changed
- **fixer**: a failing test means the code is wrong. Tests are never deleted, skipped or loosened. The e2e fixer runs alone and may edit the files of the units its journeys cross.
- `agents/issue-scout.md` grew 13 % with the `TEST` field.

## [1.5.0] — 2026-12-01

### Added
- **mod**: compacts the session once a turn has dispatched two or more unit builders or fixers and none is still running. A long run, or a resume after one, starts again from a small context. The phase, plan, verdicts and commits live in `.ck-oneshot/` and git, so nothing is lost. You can turn it off with the new `compact_after_waves` option. Like ck-code-lite's compaction, it only runs between turns, so it cannot run in the middle of a single `--yes` turn.
- **shot**, **issues**: after each committed wave with more waves to come, the run prints one safe-point line saying that `/clear` and then the same command continue in a fresh session. The run never stops to wait at this point.

## [1.4.1] — 2026-11-27

### Changed
- **ck-shot-plan**: synced with ck-code-lite 1.27.2's `ck-lite`, which adds `--root <dir>` to read another checkout's plan and architecture doc. Nothing in ck-oneshot uses it yet. The copy stays byte-identical, as the doctor requires.

## [1.4.0] — 2026-11-27

### Changed
- **shot**, **issues**: the main session is now only an orchestrator, so a long run's context stays small. Documents, digests, the blueprint, unit briefs, verdicts and error logs live in files that agents read. Every unit and fixer prompt is two lines pointing at a brief, where it used to inline the section, requirements, `## Stack` and `## Conventions` once per unit, again on each retry and in each fix round. Wave 0 gets its rules from `references/foundation.md` instead of a pasted architecture doc.
- **unit-builder**, **fixer** (+17 % and +26 %, the brief format they now read), **doc-reader**, **researcher**: write their full output to `.ck-oneshot/` and reply with one line.
- **spec-checker**: returns only `PARTIAL`, `MISSING`, `STUB` and `DIFF` lines plus the summary. `MET` and `MATCH` lines are only counted.
- **shot-wave** workflow: returns unit statuses, never the verdicts.
- Verified live on the 5-unit playground fixture: 15/15 requirements met, verify and boot green. Compared with the same fixture on 1.3.0, the orchestrator wrote half the output tokens (23K instead of 46K) and peaked at 63K context instead of 76K. The saving grows with each unit, retry and fix round.

### Added
- **blueprinter** agent: merges the digests, settles the stack, writes the architecture doc, the units, the tiers, the contracts list and the design map, and returns only the gate block. It inherits the session's model. `Adjust` answers go back to the same agent.
- **ck-shot**: `brief` (each unit's brief, `--note` for one-off lines), `verdicts` (only what needs action: deps, contract requests, stubs, blocked or missing units), `settle` (marks done each unit whose verdict is done and whose files have no error, and notes what is left on the others). `verify` keeps its error lines in `logs/errors` for the fixers, and `status` names the helper's absolute path.

## [1.3.0] — 2026-11-27

### Added
- **issues**: follows the project's cached Claude Design (`docs/design-system/`). It never links a design, and never one from an issue's text. Each `issue-scout` searches the cards for what a UI fix touches and returns a `CARDS` line. Builders and fixers get the design lines `shot` uses, and a card review runs at the final verify. An issue that contradicts a card is a `design conflict`, built only when ticked at the gate (`--yes` never builds one). A UI fix that maps to no card is named at the gate and in the report. Verified live: a UI fix mapped to its card and matched it, two conflicting issues were held, and verify and smoke passed.

### Changed
- **issue-scout** (+29 %) and **issues** SKILL.md (+17 %) grew for the design mapping and the conflict check.

## [1.2.1] — 2026-11-27

### Fixed
- **shot**: Claude Design projects moved to claude.ai now live as artifacts (`claude.ai/artifact/…`), which 1.2.0 did not recognise. `ck-shot design` now reports them as `DESIGN: artifact`, and the shot checks for `project/compat.json`, then caches the `project/` files read-only with the Artifact tool, byte for byte (`artifactUrl` in the manifest). An artifact that is not a design is skipped. Verified live on a moved design project: 6 files cached with matching hashes, 12 views and 35 tokens ported, 19/19 requirements met, build, lint and boot green.

## [1.2.0] — 2026-11-27

### Added
- **shot**: builds from a Claude Design project. A claude.ai/design link in the arguments or in any source document is found by `ck-shot design` and cached read-only into `docs/design-system/` (ck-code-lite's format, a system and a design may pair) before the blueprint; a cache already there is used as it is. The blueprint maps each UI unit to its cards (`.ck-oneshot/design-map`), the foundation writes the tokens and the shared layout, builders port their cards under ck-code-lite's fidelity rules, and a card review in the final spec check sends differences to the fixers. The hand-over writes `Claude Design: linked`, so ck-code-lite's pixel loop runs on the same cache. A link that cannot be cached is asked at the gate; `--yes` stops instead of building without it.
- **ck-shot**: `design` — cached, link, figma or none; `status` names a cached design.

### Changed
- **spec-checker**: also compares UI units with the cards they port (`DESIGN` lines); its file grew from 1.8 to 2.8 KB for it.

## [1.1.0] — 2026-11-27

### Added
- **issues**: fixes a list of issues in an existing project in one run — GitHub issue numbers, URLs, `--open`, `--label` or a pasted list. One `issue-scout` per issue triages it in parallel (kind, verdict, files, criteria, model tier), one question gates the batch, fixes are built in waves on a new branch by the same no-Bash builders, and every wave is verified with the project's own tests against a baseline taken before any change. Issue text is treated as untrusted data; a `sensitive` issue is built only when ticked at the gate. Never pushes, opens a PR or closes an issue.
- **ck-shot**: `init issues`, `issues fetch|list`, `finish`, and `verify --baseline` (pre-existing failures are printed as `KNOWN`, never sent to a fixer). In an issue run, errors map only to the run's own units, the newest owner of a shared file first.

### Fixed
- **ck-shot handover**: refused inside an issue run.

## [1.0.1] — 2026-11-27

### Fixed
- **ck-shot smoke**: a boot check could pass on another program's answer when the app's port was already taken. It now reports `BUSY` (exit 4) when the probe answers before the app starts, and fails when the answer comes after the app it started has exited. The blueprint puts the smoke on an uncommon port, never a framework default.

## [1.0.0] — 2026-11-27

### Added
- **shot**: builds a new project in one run from its documents (spec, PRD, architecture, API description, design doc or an idea). Parallel `doc-reader`s digest the docs, a `researcher` pins current versions and idioms, one blueprint fixes every shared contract and gives each file one owning unit, one question gates the build, wave 0 writes the foundation, and waves of up to 8 `unit-builder`s (no Bash) build in the same checkout. Each wave is verified once (install, typecheck, build, lint), errors go to the owning unit's `fixer`, a `spec-checker` traces every requirement, and the run ends with a boot smoke and a hand-over in ck-code-lite's layout. Resumes a stopped run.
- **Model per unit**: Haiku, Sonnet or Opus chosen in the blueprint by difficulty, one tier up on a failed fix round.
- **Engines**: `--workflow` runs each wave as the `shot-wave` dynamic workflow (schema-checked, retried, resumable); `--team` lets agent teams settle an open cross-layer contract before wave 0.
- **ck-shot**: `status`, `greenfield`, `plan`, `owners`, `owner`, `verify`, `smoke`, `handover`. `ck-shot-plan` is a byte copy of ck-code-lite's `ck-lite` (1.27.0). `smoke` reports `BLOCKED` (exit 3), not a failure, when the Claude Code sandbox refuses to open a local port, and the skill never disables the sandbox to get around it.
- **report**: files a ck-oneshot bug with the shared reporter, after your yes.
- **mod**: ck-code-lite's cost guard, no AI attribution in a run's commits, and the update check.
