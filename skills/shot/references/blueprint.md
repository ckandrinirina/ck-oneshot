# The blueprint — the artifact that keeps a parallel build error-free

Builders run at the same time, in one checkout, with no Bash. They cannot ask each other
anything, so everything two units must agree on is decided here, once, by the orchestrator, and
written by wave 0 before any builder starts. A wrong guess here costs one line; the same guess
made by eight builders costs a fix round. The `ck-oneshot:blueprinter` agent does it, so the
orchestrator's context never holds the documents.

## Steps — the blueprinter, in order

1. Settle the stack (the research file; pin anything chosen now yourself, by
   [stack-research.md](../../../references/stack-research.md)).
2. Write `.ck-oneshot/ARCHITECTURE.md` from
   [architecture-template.md](../../../references/architecture-template.md): intro, `## Stack`,
   `## Commands` ([stack-commands.md](../../../references/stack-commands.md)), `## Folder
   structure`, `## Decisions` (every assumption with its reason), `## Conventions`, and
   `## Areas` + `.ck-oneshot/areas/*.md` for large layers. Core ≤ 150 lines.
3. Write the units: `ck-shot plan init "<project name>"`, then sections on stdin to
   `ck-shot plan add` (IDs from `ck-shot plan next-id`). T-01 is the foundation.
4. `ck-shot owners` until `OK`. `ck-shot plan check` must print `OK`.
5. Write `.ck-oneshot/models` (one tier per unit, with the reason) and `.ck-oneshot/contracts`.
   With a design, write `.ck-oneshot/design-map` and the `## Design` line
   ([design-blueprint.md](design-blueprint.md#blueprint-and-the-design-map)).
6. `ck-shot plan waves --all` — the wave picture for the gate (8 wide; `--width 16` before
   `waves` with the workflow engine).
7. `ck-shot commands` — its `COMMANDS:` and `FLAG` lines go into the gate block: a command that
   is not a base-table shape ([stack-commands.md](../../../references/stack-commands.md)) is shown
   to the user, never taken silently.
8. `ck-shot mark blueprinted` — **last**: `ck-shot status` calls the blueprint finished only
   from this marker. A blueprint that stopped before it is redone from scratch on resume (delete
   the partial `PLAN.md`, `ARCHITECTURE.md`, `models`, `contracts`, `design-map`, `areas/`).

## What it decides

1. **Stack** — every language, framework, library and tool, each pinned by the researcher
   ([stack-research.md](../../../references/stack-research.md)). Prefer what the docs name; else the
   most boring mainstream choice for the job (one framework, no monorepo tooling for one app,
   SQLite or an in-memory store for development unless the docs require a server database).
2. **Folder structure** — the top two levels, one purpose line each.
3. **Contracts** — the shared shapes, written as real code files by wave 0:
   - domain types / schemas (one module, e.g. `src/shared/types.ts`, `app/schemas.py`)
   - the database schema and its client, when there is one
   - every route or command signature: method, path, request and response types
   - every helper two or more units need (date or money formatting, error mapping, pagination): builders
     of one wave cannot see each other's files, so each would write its own
   - environment variables, in `.env.example` and a typed config module
   - UI: the route map, the layout, shared component props, the API client
   - the app entry that mounts every route or screen — written once, importing modules the
     units will create, so no unit edits it
4. **Units** — S/M pieces of work, each with explicit `files:` it alone owns, `needs:`, a
   `group:`, acceptance criteria prefixed with the requirement IDs they cover, and a model tier.
5. **Tests** — which units own an essential unit-test file and which journeys the e2e unit
   covers, by [essential-tests.md](../../../references/essential-tests.md). Nothing else is tested.
6. **Commands** — the `## Commands` section ([stack-commands.md](../../../references/stack-commands.md)),
   including `start:`, `smoke:` and, with an e2e unit, `test-e2e:`.
7. **Assumptions and gaps** — every gap or contradiction from the digest either settled by an
   assumption (written under `## Decisions` with its reason) or put to the user at the gate.

## Unit rules

- **T-01 is the foundation** (wave 0): manifest, configs, every contract file, the app entry,
  the test runner and one smoke test, the e2e runner's config when there is an e2e unit,
  `.gitignore` (with `.ck-oneshot/`), `.env.example`.
  It owns every shared file. Size M; split into T-01 and T-02 when the contracts are large, the
  second `needs: T-01`. Both carry `group: foundation` (`ck-shot foundation` lists them) and are
  built one after the other: T-01 the scaffold (manifest, configs, runner, scripts,
  `.gitignore`, `.env.example`), T-02 the contract modules and the app entry with its stubs.
- A unit is a vertical slice where it can be (the route, its service and its page) and a layer
  where the slice would be too big. 2–8 files; past 8, split.
- **Every file in exactly one unit.** No directories in `files:`. Run `ck-shot owners` until it
  prints `OK`.
- `needs:` only what a unit imports from another unit's files — contracts come from T-01, so
  most units need only T-01 and the waves come out wide.
- **Tests** ([essential-tests.md](../../../references/essential-tests.md)): a unit whose criteria
  carry logic owns one test file beside its code, counted in its 2–8 files; a `haiku` unit never
  does. One e2e unit, `group: e2e`, `needs: T-01`, tier `sonnet`, 3–5 spec files, when the
  project has a user journey and 4 units or more. Docs that ask for more tests add them to
  the units they name, never as integration suites.
- Count: 1 unit per ~1–2 requirements; a typical app is 8–24 units. Past 40, the docs describe
  more than one product — build the `must` requirements and plan the rest as `todo` units.

## Model tier per unit

Recorded in `.ck-oneshot/models`, one line per unit: `T-NN haiku|sonnet|opus <reason>`.

| Tier | Units |
|---|---|
| `haiku` | static pages, config, copy, simple CRUD over a contract that fixes every field, seed data |
| `sonnet` | the default — ordinary features, UI with state, services with business rules |
| `opus` | the unit must decide: auth and sessions, payments, permissions, concurrency, sync, a non-trivial algorithm, the foundation when the contracts are large |

A unit that is still failing after its fix round is retried one tier up (`haiku` → `sonnet` →
`opus`), once. `fable` is never chosen — the cost guard asks the user first.

## Run files

All under `.ck-oneshot/` (gitignored by wave 0, removed by the hand-over):

| File | Written | Holds |
|---|---|---|
| `sources` | Phase 1 | the document paths, one per line |
| `digest.md` | Phase 2 | the merged digest: requirement IDs, entities, interfaces, gaps |
| `ARCHITECTURE.md` | Phase 3 | the lite architecture core ([architecture-template.md](../../../references/architecture-template.md)) |
| `areas/<area>.md` | Phase 3 | area docs, one per large layer |
| `PLAN.md` | Phase 3 | the units, through `ck-shot plan` |
| `models` | Phase 3 | the model tier per unit |
| `design-map` | Phase 3 | with a design: the cards each UI unit ports ([design-blueprint.md](design-blueprint.md)) |
| `digests/<prefix>.md` | Phase 2 | one doc-reader digest per large document |
| `research.md` | Phase 2 | the researcher's pinned versions and idioms |
| `contracts` | Phase 3 | the files T-01 writes that other units import, one per line |
| `contract-changes` | Phase 6 | `<path>: <change> (<T-NN>)` for each contract request applied |
| `briefs/T-NN.md` | Phases 5–7 | each unit's brief (`ck-shot brief`) — what its prompt points at |
| `verdicts/T-NN[.fix].md` | Phases 5–7 | each builder's and fixer's verdict (`ck-shot verdicts`) |
| `blueprinted` | Phase 3 | the blueprinter's last write (`ck-shot mark`) |
| `approved` | Phase 4 | the gate's answer |
| `commands-ok` | Phase 4 | the flagged `## Commands` lines the user accepted (`ck-shot commands --approve`) |
| `engine` | Phase 4 | `agents` or `workflow` |
| `wave0` | Phase 5 | the last foundation commit |
| `built` | Phase 6 | the last wave's commit |
| `handed-over` | Phase 8 | the hand-over's marker, removed by `ck-shot handover --done` |
| `logs/` | Phases 5–7 | `ck-shot verify` and `smoke` logs; `logs/errors`, the last verify's error lines |
