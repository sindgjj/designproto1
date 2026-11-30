# Shared Styles

The active theme and reusable page styles live in `src/index.css`. It imports Tailwind CSS v4 and defines the design tokens used across the site.

## Typography

- English display and UI: Inter, regular or medium.
- Korean display: Noto Serif KR, light or regular; use Noto Sans KR for functional interface text.
- Indices and timers: IBM Plex Mono.

## Color and Layout

Use the CSS variables `--primary-dark`, `--secondary-dark`, `--warm-ivory`, `--earth`, `--meadow-sage`, and `--honeyed`. Preserve the legacy meditation aliases in `:root`; the existing Buddha experience depends on them.

Page-level styling should remain in named component classes in `src/index.css`, with shared colors sourced from root tokens. Use 12-column editorial thinking, asymmetry, full-bleed or portrait imagery, fine rules, negative space, and mostly square controls. Keep touch targets at least 44px and include responsive behavior below 760px.

## Public Assets

Place images and approved audio under `public/images/` or another public asset directory. Construct paths with `${import.meta.env.BASE_URL}images/<name>` so assets work in Figma Make Preview and GitHub Pages at `/designproto1/`. Prefer bundled assets over external image URLs.

Respect `prefers-reduced-motion`. Keep the Buddha artwork and its sensor-driven filter/levitation behavior intact when changing surrounding styles.
