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

The configured Geist fonts may require network access during a fresh build. The contact form is currently a validation preview and does not send messages. Project archive records are still sample content; individual case-study routes are pending.
