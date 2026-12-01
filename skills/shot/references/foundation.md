# Wave 0 — the foundation agent's rules

Read once by the `general-purpose` agent that builds T-01 (and T-02 when the foundation is
split). Your brief (`.ck-oneshot/briefs/T-01.md`) holds the section, `## Stack`,
`## Conventions` and, with a design, T-01's cards. Also read `.ck-oneshot/ARCHITECTURE.md` in
full, `.ck-oneshot/contracts` (every file you must write that other units import), and the
`## Entities` and `## Interfaces` of `.ck-oneshot/digest.md`.

- Scaffold with the stack's own tool or by hand; install **every** dependency `## Stack` pins,
  at the pinned version, once. Write the lockfile.
- Write every contract file, the app entry importing every unit's module by its planned path
  (with a throwaway stub file for each, `// built by T-NN`, so the entry compiles today), the
  typed config, `.env.example`, `.gitignore` with `.ck-oneshot/`, every script `## Commands`
  names, the test runner and **one** smoke test that passes. The runner's config picks up the
  unit-test files the plan names and excludes `e2e/`
  ([essential-tests.md](../../../references/essential-tests.md)).
- With an e2e unit in the plan: install the e2e runner `## Stack` pins, write its config
  (headless; its `webServer` runs `start:` on the smoke port, `reuseExistingServer: false`) and
  the `test-e2e` script, whose first command installs the browser (`playwright install
  chromium`, a no-op once cached). Never download the browser now and never run the e2e: that
  happens once, in the final verify.
- Run `ck-shot verify --install` until `VERIFY: PASS` (at most 3 rounds), then `ck-shot smoke`
  when the entry can already boot. Never run a dev server outside `ck-shot smoke`.
- With a design: the T-01 design work of [design.md § Blueprint](design.md#blueprint-and-the-design-map)
  (tokens, `tokensPath`, fonts, shared layout and components from their cards), under
  [builder-contract.md § Design](builder-contract.md#design).
- Never commit, push, or edit `.ck-oneshot/` (except your verdict file) — the orchestrator
  writes the plan and commits.

Write your verdict to the brief's `Verdict file:` in the `unit-builder` block shape
(`files_written` lists every file you wrote, stubs included), with these lines added:

```
stubs:             [<path> → <T-NN>, …]
commands:          [<## Commands key>: confirmed | changed to <cmd>, …]
differs:           <what differs from the blueprint, one line, or ->
```

Then reply with one line: `T-01 <status> — verdict in <verdict file>`.
