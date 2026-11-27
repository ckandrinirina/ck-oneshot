# The plan — ck-code-lite's `tasks/PLAN.md` format

A one-shot writes its units in ck-code-lite's plan format from the first minute, so the
hand-over is a file move, not a conversion. During the run the plan lives at
`.ck-oneshot/PLAN.md`; `ck-shot handover` moves it to `tasks/PLAN.md`. Every read and write
goes through `ck-shot plan …` (a byte copy of ck-code-lite's `ck-lite`, pointed at the run's
files). Never `Read` or `Edit` the plan.

## Shape

```markdown
# PLAN — Team todo app

| ID | Title | Status | Size | Needs |
|---|---|---|---|---|
| T-01 | Project foundation and shared contracts | todo | M | — |
| T-02 | Sign up and sign in | todo | M | T-01 |

## T-02 Sign up and sign in

T-02 · status: todo · size: M · needs: T-01 · group: auth · files: src/routes/auth.ts, src/lib/session.ts, src/pages/login.tsx

### Acceptance
- [ ] R1-02 A visitor signs up with email and password and lands on their board
- [ ] R1-03 A wrong password shows an error and keeps the email filled

### Tasks
- [ ] Implement the routes and the session helper
- [ ] Implement the login page
```

## Rules the writer enforces

`ck-shot plan add` refuses the whole batch on any of these, and writes nothing:

- IDs `T-NN` in order, never over-padded; `ck-shot plan next-id` gives the first free one.
- `status: todo` on every new section — a unit becomes `doing` and `done` only through
  `ck-shot plan set|done`.
- `size:` exactly `S` or `M`. A unit bigger than M is two units.
- `needs:` IDs that exist, no cycle, `—` when none.
- No `|` in a title; no body line shaped like a table row or a meta line.

## One-shot conventions (on top of the format)

- **`group:` on every unit** — the feature it belongs to (`auth`, `billing`, `base`). ck-code's
  migrate turns groups into epics, and ck-code-lite runs one group at a time.
- **`files:` lists explicit file paths, one owner each** — never a directory. `ck-shot owners`
  must print `OK` before the gate: two units owning one path would overwrite each other in the
  shared checkout. Shared files (manifest, config, contracts, the app entry that mounts every
  route) belong to T-01, the foundation.
- **Acceptance criteria start with the requirement IDs they cover** (`R1-02 …`), so the spec
  check and ck-code-lite after the hand-over can trace every requirement.
- **`### Tasks` lists the work, not tests.** ck-code-lite's "failing tests first" item is not
  written: a one-shot unit has no tests. Test backfill is left to ck-code-lite, task by task.
- **Finishing** — `ck-shot plan done T-NN` ticks every box, then
  `ck-shot plan note T-NN "one-shot: no tests; verified by typecheck, build, lint and boot"`.
  A unit with stubs or unresolved errors stays `doing` with a note naming them — ck-code-lite's
  build resumes a `doing` task and writes the tests its criteria lack.

## Waves

`ck-shot plan waves --all` prints dependency-ordered waves, 8 wide (`ck-shot plan --width 16
waves --all` for the workflow engine); two units whose
`files:` share an exact path never land in the same wave. `--next` prints only the first
wave's IDs. The width is the number of builders dispatched at once.
