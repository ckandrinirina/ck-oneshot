export const meta = {
  name: 'shot-wave',
  description: 'One /ck-oneshot:shot build wave: one unit-builder per unit, schema-checked, retried one model tier up',
  whenToUse: 'Called by /ck-oneshot:shot --workflow once per build wave; never on its own',
  phases: [
    { title: 'Build', detail: 'one unit-builder per unit of the wave' },
    { title: 'Retry', detail: 'units that came back partial, blocked or empty, one tier up' },
  ],
}

// args: { wave: number, units: [{ id, model, prompt }] }
// Each prompt is the two-line unit prompt naming an absolute brief path (${CLAUDE_PLUGIN_ROOT}
// is empty in a workflow's agents). Builders write their verdicts to the files their briefs
// name; the script returns statuses only, so the orchestrator's context never holds a verdict.
// It writes nothing shared — install, verify, plan and commit stay with the orchestrator.

const VERDICT = {
  type: 'object',
  additionalProperties: false,
  required: ['unit', 'status', 'files_written', 'deps_needed', 'contract_requests', 'stubs_left', 'covers', 'note'],
  properties: {
    unit: { type: 'string' },
    status: { type: 'string', enum: ['done', 'partial', 'blocked'] },
    files_written: { type: 'array', items: { type: 'string' } },
    deps_needed: { type: 'array', items: { type: 'string' } },
    contract_requests: { type: 'array', items: { type: 'string' } },
    stubs_left: { type: 'array', items: { type: 'string' } },
    covers: { type: 'array', items: { type: 'string' } },
    note: { type: 'string' },
  },
}

const UP = { haiku: 'sonnet', sonnet: 'opus', opus: 'opus' }
const units = (args && args.units) || []
const wave = (args && args.wave) || 0
const verdicts = {}
const tier = {}

const build = (u, model, extra) => agent(u.prompt + (extra || ''), {
  label: `${u.id}:${model}`,
  agentType: 'ck-oneshot:unit-builder',
  model,
  schema: VERDICT,
})

phase('Build')
log(`wave ${wave}: ${units.length} unit(s)`)
const first = await parallel(units.map(u => () => build(u, u.model || 'sonnet')))
first.forEach((v, i) => { verdicts[units[i].id] = v; tier[units[i].id] = units[i].model || 'sonnet' })

// A blocked unit asks a question only the orchestrator can settle: never retried here.
// A partial or empty one gets one more pass, one model tier up, pointed at its verdict file.
phase('Retry')
const again = units.filter(u => { const v = verdicts[u.id]; return !v || v.status === 'partial' })
if (again.length) {
  log(`wave ${wave}: retrying ${again.map(u => u.id).join(', ')} one tier up`)
  const second = await parallel(again.map(u => () => {
    const v = verdicts[u.id]
    const extra = v
      ? '\n\nA first pass left this unit partial; its verdict is in your verdict file. Finish every stub and criterion; files it wrote are already on disk.'
      : '\n\nA first pass returned no verdict. Read any of your files already on disk and finish the unit.'
    return build(u, UP[tier[u.id]] || 'opus', extra)
  }))
  second.forEach((v, i) => { if (v) { verdicts[again[i].id] = v; tier[again[i].id] = UP[tier[again[i].id]] || 'opus' } })
}

const status = {}
units.forEach(u => { status[u.id] = verdicts[u.id] ? verdicts[u.id].status : null })

return {
  wave,
  status,
  tiers: tier,
  missing: units.filter(u => !verdicts[u.id]).map(u => u.id),
}
