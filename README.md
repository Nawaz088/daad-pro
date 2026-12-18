# Studienkompass web app

Next.js 16 (App Router, TypeScript) frontend for the DAAD programme search tool.
See the [project README](../README.md) for architecture, data model, scraper commands
and refresh instructions.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm run start
```

The app reads `<project>/data/daad.sqlite` by default; override with `DAAD_DB_PATH`.
