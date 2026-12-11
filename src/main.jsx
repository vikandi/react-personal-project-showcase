import { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { useProjects, useRoute } from './hooks'
import './style.css'

const links = [['/', 'Home'], ['/projects', 'Projects'], ['/studio', 'Studio']]
const fresh = { title: '', category: '', stack: '', description: '', url: '' }

function ProjectCard({ project }) {
  return <article className="project">
    <div className={'thumbnail ' + (project.image ? project.id : 'fallback')}>
      {project.image ? <div className="window"><div className="window-bar"><i/><i/><i/></div><img src={project.image} alt={project.title + ' screenshot'}/></div> : <span aria-hidden="true">&lt;/&gt;</span>}
    </div>
    <div className="card-body">
      <div className="eyebrow">{project.category}</div>
      <h3>{project.title}</h3>
      <p>{project.description}</p>
      <div className="card-bottom">
        <span className="stack">{project.stack}</span>
        {project.url && <a href={project.url} target="_blank" rel="noreferrer" aria-label={'Open ' + project.title}>↗</a>}
      </div>
    </div>
  </article>
}

function Gallery({ state, featured = false }) {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const categories = useMemo(() => [...new Set(state.projects.map(project => project.category))].sort(), [state.projects])
  const visible = useMemo(() => {
    if (featured) return state.projects.slice(0, 3)
    return state.projects.filter(project =>
      (!category || project.category === category) &&
      [project.title, project.description, project.stack, project.category].join(' ').toLowerCase().includes(search.trim().toLowerCase())
    )
  }, [featured, state.projects, category, search])

  return <section className="gallery wrap">
    <div className="section-heading">
      <div><div className="eyebrow"><span className="dash"/> PROJECT SHOWCASE</div><h2>{featured ? 'Selected work' : 'All projects'}<em>.</em></h2></div>
      {featured && <a className="text-link" href="#/projects">All projects <span>↗</span></a>}
    </div>
    {!featured && <div className="filters">
      <input type="search" aria-label="Search projects" placeholder="Search projects…" value={search} onChange={event => setSearch(event.target.value)}/>
      <select aria-label="Filter by category" value={category} onChange={event => setCategory(event.target.value)}>
        <option value="">All categories</option>{categories.map(name => <option key={name}>{name}</option>)}
      </select>
    </div>}
    <ProjectStatus state={state}/>
    {state.status === 'ready' && (visible.length ? <div className="grid">{visible.map(project => <ProjectCard key={project.id} project={project}/>)}</div> : <p role="status">No projects match. {featured ? 'Add one in Studio.' : 'Change your filters or add a project in Studio.'}</p>)}
  </section>
}

function ProjectStatus({ state }) {
  if (state.status === 'loading') return <p role="status">Loading projects…</p>
  if (state.status === 'error') return <div role="alert">Projects could not be loaded. <button onClick={state.retry}>Try again</button></div>
  return null
}

function Studio({ state }) {
  const [values, setValues] = useState(fresh)
  const [editing, setEditing] = useState('')
  const [deleting, setDeleting] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const fields = [['title', 'Project title'], ['category', 'Category'], ['stack', 'Technologies'], ['description', 'Description'], ['url', 'Project URL (optional)']]

  function reset() {
    setValues(fresh)
    setEditing('')
  }

  async function perform(action, message) {
    setBusy(true)
    setNotice('')
    setError('')
    try {
      await action()
      setNotice(message)
    } catch (failure) {
      setError(failure.message)
    } finally {
      setBusy(false)
    }
  }

  return <section className="wrap studio">
    <div className="eyebrow"><span className="dash"/> PROJECT MANAGEMENT</div>
    <h1>Project Studio<em>.</em></h1>
    <p>{state.readOnly ? "Use the local app to add, edit, or delete projects." : "Create, edit, and remove items from your showcase."}</p>
    <ProjectStatus state={state}/>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {!state.readOnly && <div className="studio-grid">
      <form onSubmit={event => {
        event.preventDefault()
        perform(async () => { await state.save(values, editing); reset() }, editing ? 'Project updated.' : 'Project added.')
      }}>
        <h2>{editing ? 'Edit project' : 'Add a project'}</h2>
        <fieldset disabled={busy || state.status !== 'ready'}>
          {fields.map(([key, label]) => {
            const props = { required: key !== 'url', value: values[key], onChange: event => setValues({ ...values, [key]: event.target.value }) }
            return <label key={key}>{label}{key === 'description' ? <textarea rows="4" {...props}/> : <input type={key === 'url' ? 'url' : 'text'} {...props}/>}</label>
          })}
          <div className="actions">
            <button className="primary">{busy ? 'Working…' : editing ? 'Save changes' : 'Add project'}</button>
            {editing && <button type="button" onClick={reset}>Cancel edit</button>}
          </div>
        </fieldset>
      </form>
      <div className="manage"><h2>Manage projects</h2>
        {state.status === 'ready' && !state.projects.length && <p>Your showcase is empty.</p>}
        {state.projects.map(project => <div className="manage-row" key={project.id}>
          <strong>{project.title}</strong>
          {deleting === project.id ? <div className="actions">
            <button className="danger" disabled={busy} onClick={() => perform(async () => {
              await state.remove(project.id)
              if (editing === project.id) reset()
              setDeleting('')
            }, 'Project deleted.')}>Confirm delete</button>
            <button disabled={busy} onClick={() => setDeleting('')}>Keep project</button>
          </div> : <div className="actions">
            <button disabled={busy} aria-label={'Edit ' + project.title} onClick={() => { setValues({ ...fresh, ...project }); setEditing(project.id); setDeleting(''); setError(''); setNotice('') }}>Edit</button>
            <button disabled={busy} aria-label={'Delete ' + project.title} onClick={() => setDeleting(project.id)}>Delete</button>
          </div>}
        </div>)}
      </div>
    </div>}
  </section>
}

export function App() {
  const route = useRoute()
  const state = useProjects()
  return <>
    <header><div className="wrap topbar">
      <a className="brand" href="#/"><span className="mark" aria-hidden="true">⌁</span> VICTOR<em>.</em></a>
      <nav aria-label="Main navigation">{links.map(([path, label]) => <a key={path} href={'#' + path} aria-current={route === path ? 'page' : undefined}>{label}</a>)}</nav>
      <a className="github" href="https://github.com/vikandi" target="_blank" rel="noreferrer">GitHub ↗</a>
    </div></header>
    <main>
      {route === '/' ? <>
        <section className="hero"><div className="wrap hero-inner">
          <div className="hero-copy">
            <div className="eyebrow"><span className="dash"/> VICTOR KAMAU / DEVELOPER PORTFOLIO</div>
            <h1>Build. Learn.<br/><em>Repeat.</em></h1>
            <p>A collection of web projects and coding exercises from my full-stack development journey.</p>
            <a className="primary" href="#/projects">Explore projects <span>↗</span></a>
          </div>
          <div className="hero-art" aria-hidden="true"><div className="orb"><div className="orb-inner">&lt;<b>/</b>&gt;</div></div></div>
        </div></section>
        <Gallery state={state} featured/>
      </> : route === '/projects' ? <Gallery state={state}/> : route === '/studio' ? <Studio state={state}/> : <section className="wrap missing"><h1>Page unavailable<em>.</em></h1><a href="#/">Return home</a></section>}
    </main>
    <footer><div className="wrap"><span>VICTOR<em>.</em> / Project Showcase</span><a href="https://github.com/vikandi" target="_blank" rel="noreferrer">GitHub ↗</a></div></footer>
  </>
}

createRoot(document.getElementById('root')).render(<App />)
