import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import { projectApi } from './server/projects.js'

const installApi = server => {
  server.middlewares.use(projectApi(fileURLToPath(new URL('./data/projects.json', import.meta.url))))
}

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  plugins: [{ name: 'project-api', configureServer: installApi, configurePreviewServer: installApi }],
})
