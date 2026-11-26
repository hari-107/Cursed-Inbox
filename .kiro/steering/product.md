---
inclusion: always
---

# Product: Cursed Inbox

Cursed Inbox is a mock email client that gets haunted while messages go unanswered.
It turns inbox anxiety into a horror story: neglect makes the UI decay, and replying
lays each message to rest in a graveyard.

## Tone
- Funny-creepy, never gory. Think Edward Gorey, not slasher film.
- Every email is a small joke that turns sinister in its last line.
- UI copy is short and in-world ("Answer & lay to rest", "The house is quiet").

## Rules for new content
- Sender addresses use the `.example` domain only. Never use real companies or people.
- New seed emails need: `id`, `from`, `addr`, `ageHours`, `subject`, `body`.
- Keep the seed spread across ages so decay is visible at every stage on first load.

## Core loop (do not break)
1. Time passes (1 real second = 1 in-world hour).
2. Each unanswered email decays from 0 to 1 over 21 in-world days.
3. Total decay drives the haunt meter, candle size, whispers and heartbeat.
4. Replying with non-empty text buries the email and lowers the haunt.
