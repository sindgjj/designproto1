# Design Tokens

Repeated colors and typography are centralized in `src/index.css`. Keep page-specific styles expressed through shared tokens and avoid decorative gradients, rounded cards, and duplicated hex values.

## Color

| Token | Value | Use |
| --- | --- | --- |
| `--primary-dark` | `#11140F` | Main canvas |
| `--secondary-dark` | `#1C1B17` | Secondary fields |
| `--warm-ivory` | `#E9E5DB` | Main type and light surfaces |
| `--earth` | `#4D3920` | Earth accent |
| `--meadow-sage` | `#8E8B61` | Olive accent and sensor state |
| `--honeyed` | `#C4A66C` | Ochre indices and fine emphasis |

Legacy meditation aliases (`--surface`, `--ink`, `--ink-muted`, `--line`, `--brand`, `--buddha-glow`, and status colors) remain available for the existing Buddha interaction.

## Typography

- Inter, regular and medium: English display and UI.
- Noto Serif KR, light and regular: Korean editorial display.
- Noto Sans KR: Korean body and UI.
- IBM Plex Mono: indices, timestamps, and timers.
- Prefer left alignment, neutral sans Latin headings, and restrained weight contrast.

## Layout and Motion

- Think in a 12-column editorial grid with asymmetry, full-bleed or portrait imagery, and large negative spaces.
- Use fine rules and open layouts. Keep controls direct and mostly square, at least 44px tall.
- Keep mobile layouts free of horizontal overflow.
- Use photo crossfades 650–1000ms, focus fade 2000ms, and subtle text entrances. Respect `prefers-reduced-motion`.
