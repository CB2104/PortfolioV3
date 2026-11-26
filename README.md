<div align="center">

# THE CESAR TIMES
### PortfolioV3 · César Bastidas

**An editorial developer portfolio with an interactive dot-matrix identity.**

<p>
  <img src="https://img.shields.io/badge/status-in_development-181818?style=for-the-badge" alt="Status: in development" />
  <img src="https://img.shields.io/badge/languages-EN_%2F_ES-eeeeee?style=for-the-badge" alt="English and Spanish" />
  <img src="https://img.shields.io/badge/package_manager-pnpm-181818?style=for-the-badge" alt="Package manager: pnpm" />
</p>

<p>
  <a href="#the-project">The project</a> ·
  <a href="#visual-exploration">Visual exploration</a> ·
  <a href="#engineering-decisions">Engineering</a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="#current-status">Status</a>
</p>

**Full Stack Developer · LATAM / UTC−4 · Open to remote opportunities**

[GitHub](https://github.com/CB2104) · [Contact](mailto:bastidas.dcesar@gmail.com)

</div>

---

## The project

PortfolioV3 is the next iteration of my personal portfolio, built around **The Cesar Times**, a monochrome editorial identity. It brings together project previews, technical demonstrations and a particle portrait that changes between scenes.

The goal is to help a recruiter, engineering team or potential client understand **what I build, which decisions I make and what evidence supports my work**. Remote software development roles are the primary focus; freelance enquiries are also welcome.

This repository is also a case study in building the portfolio itself: taking visual references through Blender studies, defining particle data, integrating the results into a responsive React interface and protecting that behavior with regression tests.

> **Development preview.** The application runs locally and builds successfully. Public deployment, final content and visual acceptance are still pending. The folder name `production` identifies the Next.js application; it does not mean the site has launched.

## Visual exploration

<table>
  <tr>
    <td align="center" width="50%">
      <img src="production/public/scene01/hero-desktop.png" width="360" alt="Frontal portrait of César Bastidas rendered as a regular dot matrix on a light background" />
      <br /><strong>01 / Identity</strong><br />The frontal portrait establishes the particle treatment.
    </td>
    <td align="center" width="50%">
      <img src="production/public/scene-p3c/desktop.png" width="360" alt="Dot-matrix workstation composition used by the third Hero scene" />
      <br /><strong>03 / Workspace</strong><br />A workstation composition extends the visual narrative.
    </td>
  </tr>
</table>

These are **static exported previews**, not screenshots of the complete Home. The interactive Hero adds particle dispersion, recovery and transitions in the browser.

### From Blender to the browser

```text
Visual reference → masks and tonal studies → Blender point study
                 → exported point data → Three.js → responsive Hero
```

Blender is an authoring tool. The web application consumes exported JSON and poster images rather than loading a `.blend` file. The lab files, source references and review exports remain outside this public repository's tracked scope.

## The experience

| Area | What is implemented | What is still being refined |
| --- | --- | --- |
| Hero | Three.js particle scenes, pointer interaction, automatic transitions and playback controls | Framing, interaction tuning and final visual QA |
| Navigation | Desktop header and mobile navigation | Responsive polish and final interaction review |
| Selected work | SOKY and Mojito previews, posters and video media | Complete project case studies |
| Capabilities | Interactive figures illustrating interface behavior, architecture, connected systems, motion and quality gates | Scenography and editorial polish |
| About | Professional introduction, interactive particle portrait and CV links | Composition and final copy |
| Contact | Direct contact links and a form preview with browser validation | Message delivery integration |
| Footer | Editorial footer with compact FAQ content | Part of the final cross-page review |
| Project archive | Search, technology filters and sorting | Replacing sample records with verified project content |

Capabilities figures are **illustrative demonstrations**. For example, a simulated connected-systems figure is not a deployed backend service, and a quality-gates illustration is not a live CI report.

## Engineering decisions

| Decision | Purpose and implementation |
| --- | --- |
| Next.js App Router | Route composition and statically prerendered pages for the current Home and archive routes. |
| Modules organized by feature | Home, projects, Hero rendering and particle interaction have identifiable boundaries; shared navigation and motion controls live in `components`. |
| TypeScript | Explicit contracts for localized content, scene data, transitions and interaction state. |
| Three.js rendering | Instanced particle geometry and shaders render the dot treatment; engine, viewport, lifecycle and playback code are separate modules. |
| Scene mapping worker | A worker module handles scene mapping work separately from the interface. |
| GSAP and `@gsap/react` | Editorial reveals and coordinated interface animation. |
| CSS Modules | Component styles and responsive composition without adding a UI framework. |
| Motion preferences | A shared system/reduced-motion preference informs animated components. Static imagery provides a fallback for particle portraits. |
| English and Spanish routes | English at `/`, Spanish at `/es`, with localized content and document language. |
| Regression coverage | Unit and legacy tests cover filters, particle interaction, scene mapping, playback, lifecycle and content contracts. |

The portfolio application does not currently include a database, authentication service or chatbot. Backend examples and external project evidence describe separate projects.

### Stack used in this application

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-181818?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-181818?style=flat-square&logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-181818?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Three.js-181818?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/GSAP-181818?style=flat-square" alt="GSAP" />
  <img src="https://img.shields.io/badge/CSS_Modules-181818?style=flat-square" alt="CSS Modules" />
  <img src="https://img.shields.io/badge/Vitest-181818?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
</p>

Blender is used for visual asset preparation. Dependencies and exact versions are recorded in [`production/package.json`](production/package.json) and the committed pnpm lockfile.

## Featured project context

<table>
  <tr>
    <td width="50%"><img src="production/public/projects/soky/soky-poster.webp" alt="SOKY restaurant ordering interface preview" width="480" /></td>
    <td width="50%"><img src="production/public/projects/mojito/mojito-poster.webp" alt="Mojito cocktail landing page preview" width="480" /></td>
  </tr>
  <tr>
    <td><strong>SOKY</strong><br />A restaurant ordering experience that takes a large menu beyond Instagram, from browsing dishes to preparing a WhatsApp request. My contribution combines product direction, visual exploration and frontend work. The customer and admin interfaces are advanced prototypes; the frontend demo uses mock data and the backend is in development.</td>
    <td><strong>Mojito</strong><br />A personal learning project based on JavaScript Mastery's GSAP Cocktails. My contribution focuses on migration from Vite/React to Next.js App Router, TypeScript conversion, responsive GSAP timelines and navigation behavior.</td>
  </tr>
</table>

The full case-study pages are still in preparation. Their current previews distinguish implemented work from unverified outcomes; no commercial impact is claimed.

## Repository map

```text
PortfolioV3/
├── README.md
├── .gitignore
└── production/
    ├── public/               # Web-ready images, videos, CVs and point data
    ├── src/
    │   ├── app/              # English/Spanish routes and error boundaries
    │   ├── components/       # Shared layout, UI and motion preferences
    │   ├── content/          # Profile, capabilities and evidence records
    │   ├── features/
    │   │   ├── hero-scene/    # Rendering engine, transitions and workers
    │   │   ├── home/          # Home sections and engineering figures
    │   │   ├── particles/     # Particle interaction and pointer input
    │   │   └── projects/      # Selected work and archive explorer
    │   ├── i18n/             # Locale and link helpers
    │   └── lib/              # Shared utilities
    ├── package.json
    └── pnpm-lock.yaml
```

The local workspace also contains a demo, Blender labs and internal documentation. Those directories are intentionally excluded from this repository's initial public baseline.

## Run locally

Use a supported Node.js version for the dependencies and the pnpm version declared in `packageManager`. The baseline was checked with Node.js 24.22.2; `package.json` currently specifies pnpm 12.16.1.

```bash
git clone https://github.com/CB2104/PortfolioV3.git
cd PortfolioV3/production
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The development script binds to `0.0.0.0:3000` to support local-device previews. Next.js downloads the configured Geist fonts during build, so a fresh build may need network access.

| Route | Current purpose |
| --- | --- |
| `/` | English Home |
| `/es` | Spanish Home |
| `/projects` | English archive preview using sample content |
| `/es/projects` | Spanish archive preview using sample content |

Individual `/projects/[slug]` case-study pages are planned. The archive preview currently requests `noindex`; this is not access control.

### Development commands

Run these inside `production/`:

```bash
pnpm lint
pnpm exec tsc --noEmit --incremental false
pnpm test
pnpm audit --prod
pnpm build
pnpm start
```

`pnpm test` runs Vitest followed by the Node.js legacy suite. `pnpm start` serves the build created by `pnpm build`.

## Current status

The following baseline results were recorded from the maintainer's local terminal on **26 November 2026**:

| Check | Recorded result |
| --- | --- |
| ESLint | Passed |
| TypeScript | Passed |
| Vitest | 81 tests passed |
| Node.js legacy suite | 50 tests passed |
| Production dependency audit | No known vulnerabilities reported |
| Next.js production build | Passed; current page routes statically prerendered |

These are dated local results, not a CI status or a guarantee about future dependency advisories. The test run also reported module-format warnings that remain to be cleaned up. Browser accessibility, real-device performance and final visual acceptance still require review.

### Before public launch

- Finish the header, mobile navigation, Hero and capabilities polish.
- Replace archive fixtures with verified records and complete the SOKY/Mojito case studies.
- Connect contact delivery and review its failure states and privacy needs.
- Finish metadata, canonical URLs, language alternates, social previews and crawler files for the chosen deployment URL.
- Complete keyboard, reduced-motion, media-failure and responsive checks, plus performance measurement on real devices.
- Deploy and review the live site before announcing it.

Dark mode, sound effects and an AI assistant are future explorations. They are not part of the current launch baseline.

## Authorship and credits

I direct the product, content and visual decisions and work through implementation and review with AI assistance. The repository documents the resulting code and its boundaries; it does not claim that every line was written without assistance.

Mojito is credited to its original learning source above. References and third-party assets retain their respective ownership. Portraits, CVs and project media are personal portfolio material; this repository does not currently declare an open-source license.

<details>
<summary><strong>Resumen en español</strong></summary>

PortfolioV3 es mi portafolio profesional bilingüe, con una identidad editorial monocroma, retratos dot-matrix interactivos y proyectos acompañados de evidencia técnica. Está orientado principalmente a oportunidades de desarrollo remoto, con disponibilidad para proyectos freelance.

La aplicación está en `production/` y utiliza Next.js, React, TypeScript, Three.js, GSAP y CSS Modules. Se encuentra en desarrollo: faltan el polish final, los casos de estudio completos, la entrega del formulario y la revisión previa al despliegue. Las demos de capacidades explican conceptos; no representan servicios reales desplegados.

</details>

---

<div align="center">

**CÉSAR BASTIDAS / FULL STACK DEVELOPER**

Interested in my work or a remote development opportunity?<br />
<a href="mailto:bastidas.dcesar@gmail.com">bastidas.dcesar@gmail.com</a> · <a href="https://github.com/CB2104">GitHub</a>

<sub>The Cesar Times · PortfolioV3 · Work in progress</sub>

</div>
