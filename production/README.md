# PortfolioV3 · Application

The Next.js application for **The Cesar Times**, César Bastidas's bilingual developer portfolio.

See the [main project README](../README.md) for visual previews, engineering decisions, credits, verification results and launch status.

## Local development

Run commands from this directory. Use the pnpm version declared in `package.json` and a supported Node.js version; the initial baseline was checked with Node.js 24.22.2.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:3000 for English or http://localhost:3000/es for Spanish. The development server binds to `0.0.0.0:3000` for local-device previews.

## Checks and build

```bash
pnpm lint
pnpm exec tsc --noEmit --incremental false
pnpm test
pnpm audit --prod
pnpm build
pnpm start
```

The configured Geist fonts may require network access during a fresh build. The application renders English and Spanish case studies for SOKY and Mojito, alongside archive entries. Contact uses direct email when EmailJS is unavailable.

## Module public APIs

Consumers outside a module use its explicit public entry point:

| Import | Public API |
| --- | --- |
| `@/features/projects` | `SelectedWork` (page composition) |
| `@/features/projects/archive` | `ProjectsArchivePage` (page composition) |
| `@/features/projects/media` | `createPreviewCoordinator`, `createPreviewPlayback`; types `PreviewCoordinator`, `PreviewIntent`, `PreviewState` |
| `@/i18n` | `homeHref`, `projectsHref`, `locales`; type `Locale` |

Inside a module, import sibling implementations directly with relative paths;
do not import the module's own barrel. Keep mock records, cards and motion helpers
private until another module actually needs them. Use explicit exports and
`export type` / `import type` for TypeScript contracts.

The projects and archive entry points are for page composition; client consumers
use the separate media API. Media exports DOM lifecycle factories without creating
browser resources on import. Do not add `"use client"` to barrels or combine
server-only exports with client entry points. Shared UI, layout and hero internals
retain direct imports until a specific public contract is needed.

The `@/` alias resolves to `src/` in TypeScript, Next.js and Vitest. Plain Node.js
legacy tests do not resolve this alias: their runtime imports must remain relative.
Before delivering a source ZIP, preserve the `src/` layout and all four entry
points, then run type checking, lint, tests and build from the extracted app root.
