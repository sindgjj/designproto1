# in-sense Product Guidelines

## 01. Product

in-sense is an editorial meditation experience for incense rituals: move from sensory experience toward inner awareness. The site includes Home, Add Incense, Mood, Select Incense, Meditation, and History. Completion is a state within Meditation.

The existing Buddha image, levitation and halo response, sensor parsing and normalization, Supabase connection, table names, environment variables, and GitHub Pages base path are protected integration surfaces. Keep the existing meditation experience intact when extending it.

## 02. Design Tokens

Use the shared CSS custom properties in `src/index.css`. Core art-direction colors are Primary Dark `--primary-dark`, Secondary Dark `--secondary-dark`, Warm Ivory `--warm-ivory`, Earth `--earth`, Olive `--meadow-sage`, and Ochre `--honeyed`.

Use Inter for neutral Latin display and UI, Noto Serif KR Light for selected Korean display, Noto Sans KR for Korean UI, and IBM Plex Mono for indices and timers. Use regular and light weights, left alignment, varied scale, hairline rules, and mostly square controls. Do not scatter repeated color literals across components.

## 03. Visual Rules

- Lead with locally bundled, full-bleed photographs of smoke, hands and ceramics, architecture, and forest light. Use Vite's `BASE_URL` for public assets so both Figma Make Preview and `/designproto1/` work.
- Favor asymmetrical editorial composition, large image fields, quiet captions, hairline dividers, and direct typography over dashboards or uniform card grids.
- Keep each page's mood distinct while sharing the same token and type system.
- Reference photographs supplied by the user may be used directly when the actual files are available in the workspace; otherwise select and bundle comparable photographs. Do not rely on unverified remote image URLs.
- Current bundled editorial photos are `smoke-study.jpg`, `tea-ritual.jpg`, `room-light.jpg`, and `forest-light.jpg`. Unsplash source photo IDs and discovery links are recorded in `guidelines/photo-sources.md`.
- Keep sensor status explicit in text. Sensor values describe the installation response, not attention, health, or meditation achievement.

## 04. Interaction Rules

- Incense and session records persist locally when no separate product database exists. Do not alter the existing sensor schema.
- Mood recommendations match `mood_tags`; when there is no match, keep the full collection available.
- Select Incense supports arrows, keyboard navigation, pointer drag, and touch swipe without a route reload.
- The existing sensor data continues during Focus Mode. Only surrounding UI fades; the Buddha and halo remain visible. Reveal UI on pointer/touch or Escape, then fade after inactivity.
- Extinguishing requires a sustained low sensor signal. A missing/stale connection is not an extinguishing event. Keep thresholds and durations explicit and adjustable.
- Manual sessions without a live sensor are marked as test sessions and never claim automatic extinguishing detection.
- Only use licensed audio. If no approved bell file is bundled, report that sound is unavailable and complete the session without pretending to play it.
- Session completion stores incense, mood, timestamps, duration, end reason, focus usage, test status, and optional reflection.

## 05. Runtime and Data

Use hash navigation for GitHub Pages compatibility. Use LocalStorage for user incense and meditation history; limit uploaded image size and handle quota errors. Existing Supabase sensor access remains unchanged and client configuration may contain only public anon credentials. Never publish or push without explicit user approval.

## 06. Verification

Run the production build after edits. Check desktop and mobile layouts, all navigation, incense registration and persistence, mood filtering, selector input methods, meditation session status, history and reflection persistence, and `/designproto1/` asset paths. Hardware extinguishing thresholds require physical validation; clearly label that verification status.
