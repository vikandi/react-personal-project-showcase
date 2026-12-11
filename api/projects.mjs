import { seed } from '../server/seed.js'

export default {
  fetch(request) {
    if (request.method !== 'GET') {
      return Response.json({ error: 'Project editing is available through the local Studio.' }, {
        status: 405,
        headers: { Allow: 'GET' },
      })
    }
    return Response.json(seed, { headers: { 'X-Project-Store': 'read-only' } })
  },
}
