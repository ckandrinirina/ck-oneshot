# Stack research — current versions and current idioms

Read by `shot` Phase 2 (the digest) and by a `unit-builder` only when it must name a dependency
the blueprint did not pin. A model's memory of "the latest version" is the version it was trained
on. **No version and no idiom is ever taken from memory.** Both are looked up once, written into
the blueprint's `## Stack`, and every builder reads them from there.

Same method as ck-code-lite's `references/stack-research.md`, so the hand-over `## Stack` is a
cache ck-code-lite trusts as-is (fresh for 90 days).

## The cache — `## Stack`

One line per technology with its version and the date it was verified, plus **up to 4 idiom
bullets**: the current way to write code with it, where that differs from an older version or a
model's memory.

```markdown
- **Framework:** React 19.2 — verified 2026-10-08
  - `ref` is a plain prop; no `forwardRef` in new code
  - Form submits use Actions + `useActionState`, not hand-rolled pending state
- **Testing:** Vitest 3.2 — verified 2026-10-08
```

(Format only — never copy these versions.) Keep bullets to idioms that change the code written:
never generic advice, never what the linter enforces. Nothing version-specific → no bullets.

## 1. Version — the package registry

**One foreground Bash call for every package at once**, with a hard timeout:

```bash
for p in react vite vitest; do (printf '%s %s\n' "$p" "$(npm view "$p" version --fetch-timeout=15000 --fetch-retries=0 2>/dev/null || echo UNREACHABLE)") & done; wait
```

| Ecosystem | Command |
|---|---|
| npm | `npm view react version` |
| PyPI | `pip index versions fastapi` (first line) |
| crates.io | `cargo search axum --limit 1` |
| Go | `go list -m github.com/labstack/echo/v4@latest` |
| RubyGems | `gem search '^rails$' --remote` |

Record the **latest stable** — never a pre-release, `next`, `rc` or `canary`. A runtime (Node,
Python, Go) is the current **LTS / stable** release. `UNREACHABLE` → the fallbacks below.

**Peer compatibility.** Pinning every package to its own latest can pair majors that do not
work together (a plugin one major behind its host). For every framework + plugin pair, the
researcher checks the plugin's declared peer range (`npm view <plugin> peerDependencies`) and
pins the newest host the plugin accepts. A conflict the registry cannot settle is a gap at the gate.

## 2. Idioms — context7

Delegated to one `ck-oneshot:researcher` (haiku, low effort), a numbered question per
technology, all in one dispatch; its sourced answers become the bullets.

1. **MCP** — `resolve-library-id`, then `query-docs` with the version just resolved.
2. **CLI** — `npx -y ctx7 library "<name>" "<query>"`, then `npx -y ctx7 docs <library-id> "<query>"`.
3. **WebSearch** — `"<name> <major version> best practices"`, official docs first.

Query for: what changed in this major, the recommended project setup, the patterns now
deprecated. **One query per technology.** Neither source reachable → keep the version and its
date, append ` · idioms unverified`, write no bullets, say so in the report.

## Installing

Wave 0 installs **every** pinned dependency once, with the exact version `## Stack` records
(`npm install react@19.2.0`, `cargo add axum@0.8.4`) or a scaffolder at `@latest` followed by a
pin check against `## Stack`. A builder never installs: it returns `deps_needed` and the
orchestrator installs between waves.
