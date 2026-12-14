# Jash — Portfolio

**AI + Full Stack Developer**  
*Building intelligent products through software, AI and engineering.*

---

## Tech Stack (Phase 02)
- **Next.js App Router** (`16.5.1`) + **React 19** + **TypeScript** (strict)
- **CSS Modules** + **Global CSS Custom Properties** (`src/styles/tokens.css`)
- **Lenis** (`SmoothScrollProvider.tsx`)
- **Onest Variable Font** via `@fontsource-variable/onest` & `next/font/local`
- **Target Deployment:** Vercel

## Local Development

> On Windows PowerShell with restricted script execution policy, use `npm.cmd`.

```bash
npm.cmd run dev        # Start local dev server on http://localhost:3000
npm.cmd run typecheck  # Run tsc --noEmit
npm.cmd run lint       # Run ESLint
npm.cmd run build      # Create production build
```

## Key Routes
- `/` & `/home` — Canonical homepage (currently Phase 01 Foundation Preview)
- `/doors` → `/home#works` | `/journey` → `/home#about`
- `/ai-ml`, `/full-stack`, `/automation-systems`, `/hardware-engineering`, `/experimental-lab` — Discipline routes

## Documentation
- [`JASH_DESIGN_SPECIFICATION.md`](JASH_DESIGN_SPECIFICATION.md) — Frozen visual identity & UX spec
- [`APPROVED_ARCHITECTURE.md`](APPROVED_ARCHITECTURE.md) — Stack, routing & theme architecture
- [`CONTENT_REQUIREMENTS.md`](CONTENT_REQUIREMENTS.md) — Confirmed vs pending personal content
- [`PROJECT_PROGRESS.md`](PROJECT_PROGRESS.md) — Phase-by-phase build log & verification results
