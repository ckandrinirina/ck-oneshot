# Essential tests — the safety net that never slows a one-shot

A one-shot ships fast. Its tests exist for one reason: a later wave, fix or change must not
silently break what already works. So they are few, cheap, decided once in the blueprint, and
written by the builder of the code they pin, in the same wave. No test-first loop, no per-unit
test run, no coverage target.

## Unit tests — only where logic can break

A unit owns **one** test file beside its code (in its `files:`) only when its acceptance criteria
carry logic that a wrong edit could break without a compile error:

| Gets a test file | Never gets one |
|---|---|
| business rules, pricing, totals, discounts, quotas | static pages, layout, copy, styles |
| validation and parsing of input (schemas, formats, limits) | config, wiring, the app entry, re-exports |
| permissions, auth decisions, state transitions | CRUD that only passes a contract's fields through |
| a non-trivial algorithm (sorting, scheduling, matching, sync merge) | `haiku`-tier units, seed data, types |

Rules for the file:

- **Pure or in-memory only.** It calls the unit's functions directly. No database, network,
  container, browser, real server or file system — a test that needs one is an integration test,
  and a one-shot never writes those. Logic that only exists inside a query is not unit-tested.
- **Few cases.** For each criterion with logic: the main path, plus the one edge or error case
  that criterion names (an empty cart, a limit, a refused role). Typically 3–8 cases per file.
- **Behaviour, not code.** Assert on outputs a criterion states (`total(cart) === 90`), never
  on calls, private helpers, render trees or snapshots. A mock only at an I/O boundary the unit
  receives as an argument; never a mock of the logic under test.
- Each test's name starts with the requirement ID it pins (`R2-01 applies the 10% discount`).
- Named `<module>.test.<ext>` (or the stack's convention: `test_<module>.py`, `<module>_test.go`,
  Rust's in-file `#[cfg(test)]`), picked up by `test:` and never by `test-e2e:`.

## E2E — a handful of critical journeys, run once

One unit, `group: e2e`, **`needs: T-01` only** — its specs are written from the criteria, the
route map and the contracts, so it builds in the first wide wave and adds no wave of its own.

- **3–5 journeys at most**, one spec file each (`e2e/<journey>.spec.ts`), each the end-to-end
  path of a `must` requirement group a user would notice broken first (sign up and sign in, the
  core create-and-see flow, checkout). Its acceptance lines cite every requirement ID they cross.
- Locators by role, label or visible text from the criteria and design cards — never a CSS path
  or a generated class. No fixed waits: wait for what the user would see.
- The journey's data comes from the app itself (sign up in the test, create through the UI) or
  the development store wave 0 configured — never an external service.
- Per stack: a web UI → Playwright (`@playwright/test`), headless, its `webServer` running the
  `start:` command on the smoke port; an API alone → the same runner's `request` fixture against
  that server, with no browser to install; a CLI → the built binary run by the unit-test runner
  from `e2e/`; a library → no e2e unit.
- No e2e unit when the project has fewer than 4 units: the boot smoke is enough there.

`test-e2e` runs **only** in the final verify, once the suite and the boot smoke pass — never in a
wave. With a web UI its first command installs the browser (a no-op once cached), so the
download happens once, at the end, and never holds up a build wave.

## What a failing test means

A failing unit test or journey is a regression or an unmet criterion: fix the code. Change a
test only when it contradicts its criterion or the contracts (a wrong import, a locator that
does not match the screen the criteria describe), and say so in the verdict's `note`. Never
delete, skip (`.skip`, `xit`, `@pytest.mark.skip`), loosen an assertion or raise a timeout to
make a test pass.
