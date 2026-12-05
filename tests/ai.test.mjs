import {test} from 'node:test'
import assert from 'node:assert/strict'
import {modelConfig, modelJson, modelSignal} from '../lib/ai.ts'

test('model configuration distinguishes demo, incomplete, and ready', () => {
  assert.equal(modelConfig({}).mode, 'demo')
  assert.equal(modelConfig({LLM_API_KEY:'test'}).mode, 'misconfigured')
  assert.equal(modelConfig({LLM_API_KEY:'test',LLM_MODEL:'test',LLM_BASE_URL:'file:///tmp'}).mode, 'misconfigured')
  assert.equal(modelConfig({LLM_API_KEY:'test',LLM_MODEL:'test'}).mode, 'ready')
})

test('serial calls share cancellation and classify upstream errors', async t => {
  const config = modelConfig({LLM_API_KEY:'test',LLM_MODEL:'test'})
  const active = new AbortController()
  const signal = modelSignal(active.signal, 1000)
  const ok = () => Response.json({choices:[{message:{content:'{"ok":true}'}}]})
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => ok())
  assert.deepEqual(await modelJson('judge', {}, signal, config,{reasoningEffort:'low'}), {ok:true})
  assert.equal(JSON.parse(fetchMock.mock.calls[0].arguments[1].body).reasoning_effort,undefined)
  fetchMock.mock.mockImplementation(async (_url, options) => {
    assert.equal(options.signal, signal)
    active.abort()
    options.signal.throwIfAborted()
  })
  await assert.rejects(modelJson('opponent', {}, signal, config), {kind:'cancelled'})
  for (const [status,kind] of [[401,'auth'],[429,'rate_limit'],[504,'timeout'],[503,'network']]) {
    fetchMock.mock.mockImplementation(async () => new Response('', {status}))
    await assert.rejects(modelJson('', {}, undefined, config), {kind})
  }
  fetchMock.mock.mockImplementation(async () => Response.json({choices:[]}))
  await assert.rejects(modelJson('', {}, undefined, config), {kind:'output'})
  const deadline = modelSignal(undefined, 50)
  fetchMock.mock.mockImplementation(async () => ok())
  assert.deepEqual(await modelJson('judge', {}, deadline, config), {ok:true})
  fetchMock.mock.mockImplementation(async (_url, options) => {
    assert.equal(options.signal, deadline)
    await new Promise(resolve => setTimeout(resolve, 65))
    options.signal.throwIfAborted()
  })
  await assert.rejects(modelJson('opponent', {}, deadline, config), {kind:'timeout'})
})
