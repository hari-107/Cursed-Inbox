# Design: Cursed Inbox

## Architecture
Three static files, no build:

| File | Role |
|---|---|
| `index.html` | Layout shell: header (title, haunt meter, clock), folders + rituals, message list, reader, overlays (candle, whispers, particle canvas, toast, entry gate) |
| `style.css` | All visual decay, driven by `--d` and `--haunt` |
| `app.js` | State, time loop, rendering, effects, audio |

## State
```js
state = {
  mail: [{ id, from, addr, ageHours, subject, body,
           status: 'open' | 'buried', reply?, waited?, buriedAt? }],
  simHours,   // in-world hours since the house was cleansed
  candle,     // bool
  savedAt     // ms timestamp, used to catch up on time spent away
}
```
Saved to `localStorage['cursed-inbox-v1']` every 5 ticks and after every action.

## Time loop
`setInterval(tick, 1000)` → `advance(1)` → `refresh()`.
`refresh()` recomputes haunt, detects newly risen emails, updates rows, reader and HUD
in place (no full re-render), then rolls for a whisper.

## Decay pipeline
- JS writes `--d` on each `.row` and `.letter`, and `--haunt` on `:root`.
- CSS maps those to filters, transforms, drip and crack pseudo-elements, vignette,
  title glitch and parchment stains. Adding a new effect usually needs no JS.
- `corrupt(text, d, seed)` uses a seeded PRNG (mulberry32 over an FNV hash of the id),
  so the same characters corrupt in the same order and the damage only grows.

## Effects
- **Candle:** fixed radial-gradient overlay; a rAF loop sets `--x`, `--y`, `--r` with flicker.
- **Burn:** 380 canvas particles start inside the letter, then steer toward the Graveyard button.
- **Audio:** three detuned sawtooth oscillators through a 180 Hz low-pass for the drone; a
  lookahead scheduler plays a double "lub-dub" every `1.5 − 0.85 × haunt` seconds.
- **Voice:** `speechSynthesis` at rate 0.6, pitch 0.1, rate-limited to one line per 10 s.

## Safety
All message text is inserted with `textContent`. Replies are trimmed and capped at 2000 chars.
