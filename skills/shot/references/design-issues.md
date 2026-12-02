# Design — in an issue run

`/ck-oneshot:issues` uses a design only when `ck-shot design` prints `DESIGN: cached` — it never
links one, and never from an issue's text. The rest is shot's design flow, cut to the fixes:

- Each `issue-scout` returns a `CARDS` line (the cards the fix's UI follows) and flags a
  `design conflict` when the issue asks for what a card contradicts. `.ck-oneshot/design-map`
  holds the CARDS lines.
- A conflict is built only when the user ticks it at the gate (`--yes` never does). Its unit
  departs from the cards named in the conflict and follows them everywhere else.
- Builders and fixers get the `Design:` and `Cards:` lines of
  [design-blueprint.md § The unit prompt's design lines](design-blueprint.md#the-unit-prompts-design-lines); `tokensPath` is the
  project's (never `pending`: an existing UI already wrote it — if it is `pending`, the tokens
  are a gap, never materialized by an issue fix).
- The design check of [design-check.md](design-check.md) runs once at the final verify,
  over the design-map's units only.
