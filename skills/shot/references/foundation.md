# Wave 0 — the foundation agent's rules

Read once by the `general-purpose` agent that builds one foundation unit: T-01, then — when the
foundation is split — T-02 in a second dispatch after T-01 is settled and committed
(`ck-shot foundation` lists them). Your prompt names the unit and its brief
(`.ck-oneshot/briefs/T-NN.md`: the section, `## Stack`, `## Conventions` and, with a design, the
unit's cards). Your section's `files:` is your scope: write those and nothing a peer foundation
unit owns. Also read `.ck-oneshot/ARCHITECTURE.md` in full, `.ck-oneshot/contracts` (every file
the foundation writes that other units import), and the `## Entities` and `## Interfaces` of
`.ck-oneshot/digest.md`.

**T-01** is the scaffold; a split moves the contract modules to **T-02** (whose section says so):

- Scaffold with the stack's own tool or by hand; install **every** dependency `## Stack` pins,
  at the pinned version, once. Write the lockfile.
- Write the manifest, the typed config, `.env.example`, `.gitignore` with `.ck-oneshot/`, every
  script `## Commands` names, the test runner and **one** smoke test that passes. The runner's
  config picks up the unit-test files the plan names and excludes `e2e/`
  ([essential-tests.md](../../../references/essential-tests.md)).
- Write every contract file and the app entry importing every unit's module by its planned path
  (with a throwaway stub file for each, containing `// built by T-NN` — the owner's number, in
  the file's own comment syntax — so the entry compiles today). Unsplit, these are T-01's; split,
  they are T-02's. `ck-shot settle` refuses a unit whose file still holds that marker.
- With an e2e unit in the plan: install the e2e runner `## Stack` pins, write its config
  (headless; its `webServer` runs `start:` on the smoke port, `reuseExistingServer: false`) and
  the `test-e2e` script, whose first command installs the browser (`playwright install
  chromium`, a no-op once cached). Never download the browser now and never run the e2e: that
  happens once, in the final verify.
- Run `ck-shot verify --install` until `VERIFY: PASS` (at most 3 rounds), then `ck-shot smoke`
  when the entry can already boot. Never run a dev server outside `ck-shot smoke`, and never run
  a `## Commands` line yourself: `ck-shot commands` lists them, `ck-shot verify` and
  `ck-shot smoke` run them, and refuse a command the gate did not show.
- With a design: the T-01 design work of [design-blueprint.md](design-blueprint.md#blueprint-and-the-design-map)
  (tokens, `tokensPath`, fonts, shared layout and components from their cards), under
  [builder-contract-design.md](builder-contract-design.md).
- Never commit, push, or edit `.ck-oneshot/` (except your verdict file) — the orchestrator
  writes the plan and commits.

Write your verdict to the brief's `Verdict file:` in the `unit-builder` block shape
(`files_written` lists every file you wrote, stubs included), with these lines added:

```
stubs:             [<path> → <T-NN>, …]
commands:          [<## Commands key>: confirmed | changed to <cmd>, …]
differs:           <what differs from the blueprint, one line, or ->
```

Then reply with one line: `<T-NN> <status> — verdict in <verdict file>`.
