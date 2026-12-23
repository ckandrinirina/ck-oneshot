import { expect, test } from 'claude-code/testing'

import { runName } from '../../hooks/mod/chat'

test('a run is named after its idea, its documents or its folder', () => {
  expect(runName('shot', 'a recipe app --yes', 'demo')).toBe('One-shot · A recipe app')
  expect(runName('shot', 'docs/product-spec.md', 'demo')).toBe('One-shot · Product spec')
  expect(runName('shot', '--yes', 'my-app')).toBe('One-shot · My-app')
  expect(runName('report', 'x', 'demo')).toBe(null)
})

test('an issue run is named after its issues', () => {
  expect(runName('issues', '#12 15 https://github.com/a/b3/issues/9', 'demo')).toBe('Issues · #12, #15, #9')
  expect(runName('issues', '1 2 3 4 5 6 7', 'demo')).toBe('Issues · #1, #2, #3, #4, #5 +2')
  expect(runName('issues', '--label "good first"', 'demo')).toBe('Issues · Label good first')
  expect(runName('issues', '--open --yes', 'demo')).toBe('Issues · All open')
})

test('the prompt names the chat', async ($, on) => {
  on('session.cwd', () => ({ value: '/work/demo' }))
  on('env.get', () => ({ value: undefined }))
  on('classic.UserPromptSubmit', () => ({}))
  const out = await $.classic.UserPromptSubmit({ prompt: '/ck-oneshot:issues #12' } as never)
  expect(out.sessionTitle).toBe('Issues · #12')
})
