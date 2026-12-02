# The `workflow` engine — `workflows/shot-wave.js`

Read only when the engine in `.ck-oneshot/engine` is `workflow`. One `Workflow` call per wave,
by name, never as an inline script. Waves are planned 16 wide (`ck-shot plan --width 16 waves …`).

```
Workflow({ name: "shot-wave", args: { wave: <n>, units: [{ id: "T-04", model: "sonnet", prompt: "<the unit prompt>" }, …] } })
```

- **Args** — `wave`, and `units`: each `{id, model, prompt}` — the two-line unit prompt, whose
  brief path is absolute (`${CLAUDE_PLUGIN_ROOT}` is empty in a workflow's agents).
- **Returns** — `{wave, status: {T-NN: done|partial|blocked|null}, tiers: {T-NN: model},
  missing: [T-NN]}` — never the verdicts themselves: they are on disk, read with
  `ck-shot verdicts`.
- **Retries** — the script already re-ran every `partial` unit one tier up: the skill never
  re-dispatches a `partial` unit of a workflow wave (Phase 6 step 3). `blocked` units are
  still answered from the blueprint and re-dispatched once.
- **Fallback** — a unit under `missing`, or a run that fails, is dispatched inline with the
  `agents` engine. A resumed run replays cached results without re-writing files:
  `ck-shot verdicts` names a `MISSING` verdict file, and `ls` every path it lists before
  trusting one.
- Before the call, one line: units, tiers, agent count. After it: the run id.
