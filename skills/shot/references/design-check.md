# Design — the design check

Card review, not pixels: a one-shot never shoots or diffs screens. One
`ck-oneshot:spec-checker` per ~6 screen cards, `model: sonnet`, in the same message as the
requirement checks, given the design map and the cache path. Its `DESIGN` lines go to the
owning unit's fixer with the requirement lines, in the same fix round. The rendered
render-and-diff loop runs later, in `/ck-code-lite:build`, on the same cache.
