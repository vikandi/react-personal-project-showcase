import { useEffect, useState } from 'react'

async function request(path = '', method = 'GET', body) {
  const response = await fetch('/api/projects' + path, {
    method,
    ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'The request failed.')
  return { data, readOnly: response.headers?.get('X-Project-Store') === 'read-only' }
}

export function useProjects() {
  const [projects, setProjects] = useState([])
  const [status, setStatus] = useState('loading')
  const [readOnly, setReadOnly] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    request().then(({ data, readOnly }) => {
      if (active) {
        setProjects(data)
        setReadOnly(readOnly)
        setStatus('ready')
      }
    }).catch(() => { if (active) setStatus('error') })
    return () => { active = false }
  }, [attempt])

  return {
    projects, status, readOnly,
    retry: () => { setStatus('loading'); setAttempt(number => number + 1) },
    save: async (values, id) => {
      const { data: saved } = await request(id ? '/' + id : '', id ? 'PATCH' : 'POST', values)
      setProjects(previous => id ? previous.map(project => project.id === id ? saved : project) : [saved, ...previous])
    },
    remove: async id => {
      await request('/' + id, 'DELETE')
      setProjects(previous => previous.filter(project => project.id !== id))
    },
  }
}

export function useRoute() {
  const [route, setRoute] = useState(() => location.hash.slice(1) || '/')
  useEffect(() => {
    const navigate = () => {
      setRoute(location.hash.slice(1) || '/')
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  return route
}
