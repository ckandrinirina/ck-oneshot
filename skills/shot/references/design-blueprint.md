# Design — the blueprint and the unit prompt's design lines

Read by the blueprinter and the foundation agent of a run with a Claude Design project. The cache itself is made by [design.md](design.md).

## Blueprint and the design map

Phase 3 decides, once, which cards each UI unit ports (a UI unit touches components, pages,
screens, layouts or styles — `.css .scss .tsx .jsx .vue .svelte .astro .html`, a native view).
Write `.ck-oneshot/design-map`, one line per UI unit:

```
T-04 screens: screens/settings/index.html · components: components/button/index.html, components/toggle/index.html
T-07 screens: paired/Mixer.dc.html · components: save→paired/Mixer.dc.html
T-09 screens: no card · components: no card — built from tokens
```

- **Screens** — every `Screens` card becomes a screen the plan builds; a screen the docs name
  with no card is `no card`. With a pair, the design's pages first, then a system `Screens` card.
- **Components** — the system's component card first; else the screen that draws it.
- **Units follow screens.** Cut UI units by screen where it fits the 2–8 file rule, so one unit
  owns one card's markup.
- **Foundation (T-01)** gains the design work every unit shares: it writes every
  `## Foundations` token as CSS custom properties (or the stack's equivalent: a theme object, a
  `_tokens.scss` partial) at the styles path from `## Folder structure`, sets `tokensPath` in
  `manifest.json` to that path, loads the cards' fonts, and ports the shared layout and the
  components two or more units use from their cards. Only T-01 materializes tokens.
- `## Design` in `.ck-oneshot/ARCHITECTURE.md` reads
  `- Claude Design: linked — <name>[ + <paired>] (_ck-code-lite/docs/design-system/)`; the gate shows it.

## The unit prompt's design lines

`ck-shot brief` adds them to every UI unit's brief (the unit's design-map line, the cache path
and `tokensPath` from the manifest), under `## Design`:

```
Design: <absolute path of _ck-code-lite/docs/design-system> · tokens: <tokensPath>
Cards: <the unit's design-map line>
```

The builder reads `index.md`, then each card on its line, and ports them by
[builder-contract-design.md](builder-contract-design.md) (the brief's `Builder design rules:` line). A non-UI unit gets no design lines.
A fixer on a UI file gets the same two lines.
