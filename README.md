# Victor Kamau | Project Showcase

A React portfolio with a home page, searchable project gallery, and a Studio for managing the collection. The starter projects use screenshots from my original portfolio.

## Run locally

Requires Node.js 22.12 or newer.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173. Use **Projects** to browse or filter the collection. Use **Studio** to add, edit, or delete a project. The local server handles GET, POST, PATCH, and DELETE requests at /api/projects and writes changes to data/projects.json. Studio is intended for local use.

## Verify

```sh
npm test
npm run build
npm run preview
```

The tests cover the file-backed API and the React workflows for navigation, search, filtering, and project management.
