import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { projectApi } from '../server/projects.js'

test('CRUD validates data, preserves existing fields, and persists concurrent writes', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'showcase-'))
  const file = join(directory, 'projects.json')
  const middleware = projectApi(file)
  const server = createServer((req, res) => middleware(req, res, () => res.writeHead(404).end()))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    await rm(directory, { recursive: true })
  })
  const url = 'http://127.0.0.1:' + server.address().port + '/api/projects'
  const data = { title: 'Portfolio', category: 'Web', stack: 'React', description: 'Project showcase' }
  const request = (method, path = '', body) => fetch(url + path, {
    method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })

  assert.equal((await (await request('GET')).json()).length, 3)
  assert.equal((await request('POST', '', null)).status, 400)
  assert.equal((await request('POST', '', { ...data, url: 'javascript:void(0)' })).status, 400)
  const responses = await Promise.all([request('POST', '', data), request('POST', '', { ...data, title: 'Second' })])
  assert.deepEqual(responses.map(response => response.status), [201, 201])
  const { id } = await responses[0].json()
  const update = await request('PATCH', '/' + id, { title: 'Updated portfolio' })
  assert.equal(update.status, 200)
  assert.equal((await update.json()).description, data.description)
  assert.equal(JSON.parse(await readFile(file, 'utf8')).find(project => project.id === id).title, 'Updated portfolio')
  assert.equal((await request('DELETE', '/' + id)).status, 200)
  assert.equal((await request('DELETE', '/' + id)).status, 404)
  assert.equal((await (await request('GET')).json()).length, 4)
})
