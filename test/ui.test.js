import assert from 'node:assert/strict'
import test, { before } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { JSDOM } from 'jsdom'
import { build } from 'vite'
import { seed } from '../server/seed.js'

let bundle
before(async () => {
  const result = await build({ logLevel: 'silent', build: { write: false } })
  bundle = result.output.find(entry => entry.type === 'chunk' && entry.isEntry).code
})

async function waitFor(read) {
  for (let i = 0; i < 100; i++) {
    const result = read()
    if (result) return result
    await sleep(15)
  }
  assert.fail('Expected UI state did not appear.')
}

function setup(t, failFirstRead = false) {
  const dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost', runScripts: 'outside-only' })
  t.after(() => dom.window.close())
  const { window } = dom
  const { document } = window
  const methods = []
  let projects = structuredClone(seed)
  window.scrollTo = () => {}
  window.fetch = async (path, options) => {
    const method = options.method
    methods.push(method)
    const id = path.split('/')[3]
    const body = options.body && JSON.parse(options.body)
    if (method === 'GET' && failFirstRead && methods.length === 1) {
      return { ok: false, json: async () => ({ error: 'Unavailable' }) }
    }
    if (method === 'GET') return { ok: true, json: async () => projects }
    if (method === 'POST') {
      const project = { ...body, id: 'new-project' }
      projects = [project, ...projects]
      return { ok: true, json: async () => project }
    }
    if (method === 'PATCH') {
      const project = { ...projects.find(item => item.id === id), ...body }
      projects = projects.map(item => item.id === id ? project : item)
      return { ok: true, json: async () => project }
    }
    projects = projects.filter(item => item.id !== id)
    return { ok: true, json: async () => ({ id }) }
  }
  window.eval(bundle)
  const button = label => [...document.querySelectorAll('button')].find(item => item.textContent === label)
  const nav = route => document.querySelector('nav a[href="#' + route + '"]').click()
  const type = (input, value) => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, value)
    input.dispatchEvent(new window.Event(input.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
  }
  return { document, methods, button, nav, type }
}

test('navigation, search, category filtering, empty state and load retry', async t => {
  const { document, methods, button, nav, type } = setup(t, true)
  await waitFor(() => button('Try again')).then(element => element.click())
  await waitFor(() => document.querySelectorAll('article').length === 3)
  assert.match(document.querySelector('h1').textContent, /Build/)
  nav('/projects')
  await waitFor(() => document.querySelector('input[type=search]'))
  const search = document.querySelector('input[type=search]')
  const category = document.querySelector('select')
  type(search, 'CSS')
  await waitFor(() => document.querySelectorAll('article').length === 1)
  assert.match(document.querySelector('article').textContent, /Responsive Cat Website/)
  type(category, 'JavaScript')
  await waitFor(() => document.body.textContent.includes('No projects match'))
  type(search, '')
  await waitFor(() => document.querySelectorAll('article').length === 2)
  nav('/studio')
  await waitFor(() => document.querySelector('form'))
  assert.equal(document.querySelector('[aria-current=page]').textContent, 'Studio')
  nav('/')
  await waitFor(() => document.querySelector('h1').textContent.includes('Build'))
  assert.deepEqual(methods, ['GET', 'GET'])
})

test('Studio creates, edits, cancels deletion, and confirms removal', async t => {
  const { document, methods, button, nav, type } = setup(t)
  await waitFor(() => document.querySelector('article'))
  nav('/studio')
  await waitFor(() => document.querySelector('fieldset:not([disabled])'))
  assert.equal(document.querySelector('form').checkValidity(), false)
  const fill = (label, value) => {
    const field = [...document.querySelectorAll('label')].find(item => item.textContent.startsWith(label))
    type(field.querySelector('input, textarea'), value)
  }
  fill('Project title', 'New portfolio project')
  fill('Category', 'Web')
  fill('Technologies', 'React')
  fill('Description', 'A project created through the Studio.')
  button('Add project').click()
  await waitFor(() => document.body.textContent.includes('Project added.'))
  document.querySelector('[aria-label="Edit New portfolio project"]').click()
  await waitFor(() => button('Save changes'))
  fill('Project title', 'Updated portfolio project')
  button('Save changes').click()
  await waitFor(() => document.body.textContent.includes('Project updated.'))
  document.querySelector('[aria-label="Delete Updated portfolio project"]').click()
  await waitFor(() => button('Keep project')).then(element => element.click())
  await waitFor(() => document.querySelector('[aria-label="Delete Updated portfolio project"]')).then(element => element.click())
  await waitFor(() => button('Confirm delete')).then(element => element.click())
  await waitFor(() => document.body.textContent.includes('Project deleted.'))
  assert.equal(document.body.textContent.includes('Updated portfolio project'), false)
  assert.deepEqual(methods, ['GET', 'POST', 'PATCH', 'DELETE'])
})
