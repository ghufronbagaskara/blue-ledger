# Design

> Maintained by frontend-god-mode.
> Source of truth for typography, color, motion, layout, and component tokens.
> Read this BEFORE touching the UI in any subsequent session.

## Aesthetic direction

Ocean Ink + Gold: a dark, operational climate-finance console with satellite-map drama, restrained gold trust cues, and cyan telemetry accents.

## Dials

- DESIGN_VARIANCE: 8 / 10
- MOTION_INTENSITY: 6 / 10
- VISUAL_DENSITY: 4 / 10

## Type stack

- Display: Space Grotesk via CSS import in `globals.css`
- Body: Outfit via CSS import in `globals.css`
- Mono: browser mono only for hashes, serials, and coordinate data
- Loaded in `apps/web/src/app/globals.css` to keep Next builds offline-stable when Google Fonts cannot be fetched at compile time

Banned in this project: generic Inter as the primary body face, Roboto, Arial, system-ui as a visible product choice, serif on dashboards.

## Color tokens

Canonical tokens live in `apps/web/src/app/globals.css`.

- Background: `#020617`
- Surface: `#0b1120`
- Raised surface: `#16202b`
- Text: `#f8fafc`
- Muted text: `#94a3b8`
- Primary gold: `#d4af37`
- Cyan telemetry: `#38bdf8`
- Outline: `#2a3542`

Banned in this project:
- Purple-to-blue gradients
- Generic white SaaS sections
- Pure decorative blobs/orbs as page backgrounds
- More than gold + cyan as dominant accents

## Motion

- Use Framer Motion helpers in `components/motion.tsx`.
- Count-up motion is allowed for registry, impact, and KPI numbers.
- Keep operational screens calm; use hover/tap feedback, not page-wide spectacle.
- Respect `prefers-reduced-motion` when adding new custom motion.

Banned: bounce/elastic motion, animating width/height, infinite attention animations outside small status indicators.

## Layout

- Workspace pages use `WorkspaceShell`.
- Public pages may use immersive map/image layouts.
- Mobile workspace nav becomes horizontal top navigation; keep touch targets at least 44px.
- Tables must use horizontal overflow on mobile instead of squeezing text.
- Avoid nested cards; use cards for repeated items, forms, and data panels only.

## Component inventory

- `Icon`: Material Symbols wrapper.
- `WorkspaceShell`: role-based navigation for community, buyer, verifier.
- `MarketMap` and `PolygonMap`: MapLibre maps.
- `AreaTrend`, `Bars`, `Sparkline`: Recharts wrappers.
- `Skeleton`, `EmptyState`, `ErrorState`: standard loading/empty/error states.
- `Badge`, `StatCard`, `Modal`: small shared UI helpers.

## Brand voice

- Indonesian-first, concrete, and demo-ready.
- Say what the system does with data: "Jalankan Analisis", "Terbit Kredit", "Pindai Alert".
- Avoid hype words: elevate, seamless, unleash, next-gen, revolutionary.

## Accessibility floor

- Body copy must meet WCAG AA contrast.
- All form inputs need labels, not placeholder-only labels.
- Icon-only actions need `aria-label`.
- Error/success feedback should be inline with `role="alert"` or `role="status"` where relevant.
- Mobile tap targets should be at least 44px.

## Last updated

2026-07-02: added Field App flow, responsive workspace shell, and locked Ocean Ink + Gold design memory.
2026-07-02: Phase 7A community workspace polish: real-data dashboard, notification bell, payout modal, and API-backed revenue chart.
2026-07-02: removed workspace mock fallbacks for buyer/community pages; shared motion now uses spring/reduced-motion aware Framer helpers. React Bits reserved for public hero/spotlight effects, not operational dashboards.
2026-07-02: MRV Studio now has a satellite scan preview, staggered metric reveal, and count-up carbon number using existing Framer helpers. React Bits Aurora/SplitText were reviewed but skipped because available implementations require extra GSAP/OGL dependencies.
2026-07-02: Public Explorer, project detail, and calculator got mobile layout hardening plus count-up/staggered motion via existing Framer helpers. Keep React Bits optional only when a component does not pull heavy extra runtime dependencies.
2026-07-02: Finalization sprint added Field App offline queue/PWA baseline, verifier review-note modal, evidence photo grid, and richer demo seed. Keep any remaining work to QA/hardening, not redesign.
2026-07-02: Field App now supports API-backed image upload/delete and ESG exports use a backend ReportLab PDF. UI should keep these as practical operational flows, not decorative marketing moments.
2026-07-02: Seed is now production-like with 23 users and paid/pending/cancelled orders. Buyer dashboard includes transaction activity; marketplace has instant and gateway checkout paths.
