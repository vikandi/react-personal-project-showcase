import assert from 'node:assert/strict'
import test from 'node:test'
import endpoint from '../api/projects.mjs'
import { seed } from '../server/seed.js'

test('the hosted gallery serves its project list and rejects writes', async () => {
  const url = 'https://example.com/api/projects'
  const response = endpoint.fetch(new Request(url))
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('X-Project-Store'), 'read-only')
  assert.deepEqual(await response.json(), seed)
  for (const method of ['POST', 'PATCH', 'DELETE']) {
    assert.equal(endpoint.fetch(new Request(url, { method })).status, 405)
  }
})
