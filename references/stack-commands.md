# Commands — what `ck-shot verify` and `ck-shot smoke` run

The blueprint writes `## Commands` once, in the run's `ARCHITECTURE.md`. ck-code-lite reads the
same section after the hand-over, so lite's keys keep lite's meaning and the one-shot adds four.

```markdown
## Commands

- install: pnpm install
- typecheck: pnpm run typecheck
- build: pnpm run build
- lint: pnpm run lint
- test: pnpm run test
- test-one: pnpm run test -- {files}
- test-e2e: pnpm exec playwright install chromium && pnpm run test:e2e
- start: PORT=41731 pnpm run start
- smoke: http://127.0.0.1:41731/health
```

| Key | Who reads it | Rule |
|---|---|---|
| `install` | `ck-shot verify --install` | the lockfile's runner; a clean install, no prompts |
| `typecheck` | `ck-shot verify` | a no-emit compile: `tsc --noEmit`, `cargo check`, `mypy`, `go vet ./...` |
| `build` | `ck-shot verify`, ck-code-lite | the production build |
| `lint` | `ck-shot verify`, ck-code-lite | **errors only** fail it — warnings exit 0 in every common linter's default; never `--max-warnings 0` |
| `test`, `test-one` | `ck-shot verify` (every wave), ck-code-lite | the unit tests only, never `e2e/`; wave 0 installs the runner and writes one smoke test, so `test` is never `(none)` — lite's build stops on `(none)` |
| `test-e2e` | `ck-shot verify` (final verify only), ck-code-lite | the e2e journeys, headless; starts with the browser install (a no-op once cached); `(none)` with no e2e unit |
| `start` | `ck-shot smoke` | starts the built app in the foreground: a server listens, a CLI runs once |
| `smoke` | `ck-shot smoke` | `http://127.0.0.1:<port>/<path>` for a server, `exit` for a CLI, `(none)` for a library |

`(none)` is a real value: `ck-shot verify` skips it.

## Flagged commands

`## Commands` is derived from documents nobody vetted, and `ck-shot verify` and `ck-shot smoke`
run each line with `bash -c`. So `ck-shot commands` checks every line against the shapes of the
base table below — the runner's `install`, `run <script>`, `exec playwright install chromium`,
`cargo`, `go`, `uv sync`, `pip install -e .`, `mypy`, `ruff check .`, `pytest`, `node <file>`, a
`cd <dir>` step, a `PORT=…` prefix, joined only by `&&` — and prints `FLAG <key>: <command>` for
anything else (a pipe, `;`, a redirect, `$(…)`, a tool outside the table, a `smoke:` off
`127.0.0.1`). A flagged line goes in the blueprinter's `COMMANDS:` block and is shown at the gate;
**`--yes` never accepts one** (the run stops at the gate). `ck-shot commands --approve` records
the flagged lines the user accepted. In a shot run `verify` and `smoke` refuse any flagged line
not recorded, before the gate as after it, and run exactly the lines they checked, so a command
changed later still stops.

## Base table

| Manifest | install | typecheck | build | lint | test |
|---|---|---|---|---|---|
| `package.json` | `<runner> install` | `<runner> run typecheck` (a `tsc --noEmit` script) | `<runner> run build` | `<runner> run lint` | `<runner> run test` |
| `Cargo.toml` | `cargo fetch` | `cargo check` | `cargo build` | `cargo clippy` | `cargo test` |
| `pyproject.toml` | `uv sync` or `pip install -e .` | `mypy <pkg>` or (none) | (none) | `ruff check .` | `pytest` |
| `go.mod` | `go mod download` | `go vet ./...` | `go build ./...` | (none) | `go test ./...` |
| `ProjectSettings/ProjectVersion.txt` (Unity) | (none) | `ck-unity compile` | (none) | (none) | `ck-unity test editmode` |

The runner is the lockfile's: `pnpm-lock.yaml` → `pnpm`, `yarn.lock` → `yarn`, `bun.lockb` →
`bun`, else `npm`. Always the long form `<runner> run <script>`. Every `package.json` script the
commands name is one wave 0 writes — never a command for a script that does not exist.

**Unity** needs the ck-unity plugin (`/ck-unity:setup` first): `test-one` is
`ck-unity test --files {files}`, `test-e2e` is `ck-unity test playmode`, and `start`/`smoke` are
`(none)` — a game has no server to probe. Units write C# and `.asmdef` files only; scenes,
prefabs and other serialized assets are made through the Editor bridge or by the person, and
the blueprint lists them under `## Decisions` as hand-over steps.

Several stacks (a Python API beside a Node web app): one line per key, each self-contained and
run from the repository root, chained with `&&` (`typecheck: cd web && pnpm run typecheck && cd ../api && mypy app`).

## Smoke probes

- A server: listen on `127.0.0.1` and a fixed port from the blueprint, never a random one; the
  probe is a route that needs no login and no database row — `/health` when the docs define
  one, the home page otherwise. Any answer below 500 passes. The smoke's `start:` sets an
  uncommon port through the app's port variable (`PORT=41731 npm run start`), never the
  framework default (3000, 5173, 8000, 8080), which another program on the machine may hold —
  `ck-shot smoke` then reports `BUSY` (exit 4) rather than trusting a stranger's answer.
- A server that needs a database to boot: wave 0 makes the default config use a local file
  (SQLite) or an in-memory store for development, so the smoke never needs a container. A
  project that cannot boot without an external service writes `smoke: (none)` and says why in
  `## Decisions`.
- A CLI: `start: node dist/cli.js --help` with `smoke: exit`.
- A web front end alone: `start` is the preview server of the built output.
