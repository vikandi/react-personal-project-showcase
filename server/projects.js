import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { seed } from './seed.js'

export function projectApi(file) {
  let queue = Promise.resolve()

  async function handle(req, res, id) {
    const reply = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(data))
    }

    try {
      const projects = await readFile(file, 'utf8').then(JSON.parse).catch(error => {
        if (error.code === 'ENOENT') return structuredClone(seed)
        throw error
      })
      const method = req.method
      if (method === 'GET' && !id) return reply(200, projects)
      if (!(method === 'POST' && !id) && !(['PATCH', 'DELETE'].includes(method) && id)) {
        return reply(405, { error: 'This method is unavailable for the requested resource.' })
      }
      const index = projects.findIndex(project => project.id === id)
      if (id && index < 0) return reply(404, { error: 'Project could not be found.' })
      let result
      if (method === 'DELETE') {
        projects.splice(index, 1)
        result = { id }
      } else {
        const chunks = []
        let size = 0
        for await (const chunk of req) {
          size += chunk.length
          if (size <= 16384) chunks.push(chunk)
        }
        if (size > 16384) return reply(413, { error: 'Project data is too large.' })
        let input
        try { input = JSON.parse(Buffer.concat(chunks).toString()) }
        catch { return reply(400, { error: 'Send valid JSON.' }) }
        if (!input || typeof input !== 'object' || Array.isArray(input)) return reply(400, { error: 'Send a project object.' })
        result = method === 'PATCH' ? { ...projects[index] } : { id: randomUUID() }
        for (const key of ['title', 'description', 'category', 'stack', 'url']) {
          if (typeof input[key] === 'string') result[key] = input[key].trim()
        }
        if (!result.title || !result.description || !result.category || !result.stack) {
          return reply(400, { error: 'Enter a title, description, category, and technologies.' })
        }
        if (result.url && !URL.canParse(result.url)) return reply(400, { error: 'Enter a valid project URL.' })
        if (result.url && !['http:', 'https:'].includes(new URL(result.url).protocol)) {
          return reply(400, { error: 'Project links must use HTTP or HTTPS.' })
        }
        if (method === 'POST') projects.unshift(result)
        else projects[index] = result
      }
      await mkdir(dirname(file), { recursive: true })
      await writeFile(file + '.tmp', JSON.stringify(projects, null, 2))
      await rename(file + '.tmp', file)
      reply(method === 'POST' ? 201 : 200, result)
    } catch (error) {
      console.error(error)
      reply(500, { error: 'The project store could not complete the request.' })
    }
  }

  return (req, res, next) => {
    const match = new URL(req.url, 'http://localhost').pathname.match(/^\/api\/projects(?:\/([\w-]+))?\/?$/)
    if (!match) return next()
    queue = queue.then(() => handle(req, res, match[1]))
  }
}
