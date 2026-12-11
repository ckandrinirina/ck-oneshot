# Builder contract — read once by every unit-builder

You write one unit of a project being built all at once. Up to 15 other builders write their own
files in the same checkout right now. Nothing you write is compiled until every builder has
returned; then one typecheck runs and its errors come back to the unit that owns the file. Your
goal is that none of them is yours.

## Before writing

- Read every contract file named in your prompt, in full. They are the only truth about shared
  names: types, fields, route paths, env names, props, the API client, the app entry.
- The app entry already imports the modules your unit creates, by the paths in your `files:`.
  Export exactly the names it imports (open it and check), with the signatures it calls.
- Read `## Stack`'s idiom bullets: they are the current way to use each library. Code from
  memory of an older major is the most common error in a one-shot.
- **Reuse before adding.** Before writing a helper, type, hook or component, `Grep` the source for
  its verb + noun. One that does the job in a contract, in a unit your `needs:` names, or in code
  the project had before an issue run → import it. Never import from any other unit's file: a peer
  may still be writing it. One that nearly does it → extend it when it is in your `files:`, else
  ask under `contract_requests`; never write a near-copy silently.

## While writing

- **Imports**: relative paths exactly as the folder structure puts the files; the path alias
  only if the foundation's config defines one. Import shared types; never redeclare a type the
  contracts export, never widen it to `any`/`unknown`/`object`.
- **Exports**: named exports matching what the entry and the contracts expect; default export
  only where the framework requires one (a page, a route module).
- **Async**: a function the contracts declare `async`/returning a promise stays so; every
  promise is awaited or returned.
- **Data**: read and write through the client and schema wave 0 wrote; no second connection,
  no inline SQL where the contracts name a query layer.
- **Errors**: validate input at the boundary (the schema library in `## Stack`), return the
  error shape the contracts define, never swallow an exception.
- **UI**: use the layout and shared components the foundation wrote; every user-visible state
  the criteria name (empty, loading, error) is rendered.
- **Config**: read environment values through the typed config module, never `process.env`
  scattered in code; a new variable goes in `contract_requests` (`.env.example` is T-01's).
- **Complete code**: no placeholder, no `TODO`, no fake data where a real call is possible.
  What you truly cannot finish is a `stubs_left` entry and `status: partial`.

## After writing — the self-check that replaces the compiler

For each file you wrote, once:

1. Every import resolves to a file that exists (a contract) or is in your `files:`, and every
   imported name is exported there with that exact spelling.
2. Every call into a contract matches its signature: argument count, types, sync vs async.
3. Every field read off a contract type exists on that type.
4. The file's exports match what the entry or another unit's `needs:` expects.
5. Every helper, type and component you added is new: `Grep` its name and a distinctive line of its
   body. A hit you may import → delete yours and import it. The same block twice in your own files
   → one function.

## What you never touch

Manifests, lockfiles, shared configs, contract files, the app entry, `.env*`, `tasks/`, `docs/`,
`.ck-oneshot/`, and any path outside your `files:`. A change there goes in your verdict:
`deps_needed` for a package, `contract_requests` for a shared file. The orchestrator applies
them between waves and tells the units that depend on them.

The brief's `Builder design rules:` line (a UI unit of a design run) and `Builder test rules:` line (a test file in your `files:`) name two more files to read before writing; without the line, there is nothing more to read. No test file in your `files:` → write no test.
