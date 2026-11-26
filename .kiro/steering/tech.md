---
inclusion: always
---

# Tech conventions

- Plain HTML, CSS and JavaScript. No framework, no bundler, no npm dependencies.
  The app must run by opening `index.html` directly.
- `app.js` is one IIFE in strict mode. Keep sections in this order:
  data → helpers → state → rendering → interactions → whispers → candle → particles → sound → wiring → start.
- Visual decay is driven by CSS custom properties: `--d` per element (0–1) and
  `--haunt` on `:root` (0–1). Prefer adding effects in CSS that read these
  variables over writing per-frame JS.
- Text corruption must be deterministic (seeded by message id) so it grows
  smoothly instead of flickering randomly each tick.
- Never use `innerHTML` with message data. Build nodes with `el()` and `textContent`.
- Wrap every `localStorage` access in try/catch; the app must work without storage.
- Every animation must be disabled under `prefers-reduced-motion: reduce`.
- Audio is generated with the Web Audio API and only starts after a user click.
- Layout must work at 400px wide (single column below 860px).
