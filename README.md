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

### Windows and WSL

Install dependencies from the same environment you use to run the app. Vite uses a native binary, so reinstall when switching between Windows and WSL in the same checkout. In WSL, activate your Linux Node.js installation first. The output of the first command should be linux.

```sh
node -p process.platform
npm ci --include=optional
npm test
```

Keep package-lock.json. It already lists the native packages for both platforms.

## Vercel deployment

Vercel serves the gallery from the read-only /api/projects function in api/projects.mjs. Edit the published project list in server/seed.js and redeploy to update the public gallery. Run the Studio locally for file-backed CRUD.
