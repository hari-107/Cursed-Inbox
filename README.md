# Cursed Inbox

An email client that gets haunted while you ignore it.

Every unanswered message decays in real time. Rows go sepia and blur, blood drips,
cracks spread and the text corrupts into glyphs. After 21 in-world days (about 8 real
minutes) a message rises from the dead. You read by candlelight, neglected senders
whisper at you, and a heartbeat speeds up as the house gets more haunted.

Replying is the only way out: your letter burns into embers that fly to the Graveyard,
where it becomes a tombstone showing how long you made it wait.

**Category:** Costume Contest (haunting UI)

## Two modes
- **Haunt my Gmail (live):** sign in with Google and your real unanswered emails haunt you.
  Decay uses the real time since each message arrived. The inbox re-syncs every 20 seconds:
  new mail slides in, threads you answer in Gmail are buried automatically, and if someone
  writes again after you buried them, they come back.
- **Demo house:** 12 fictional emails on an accelerated clock (1 second = 1 hour).

## Run it
- **Demo only:** open `index.html` in a browser.
- **Gmail mode:** Google sign-in does not work from `file://`, so serve it:
  ```
  node serve.js
  ```
  then open http://localhost:3666 (Node 18+, no npm install).
  If that port is taken, run `$env:PORT=4000; node serve.js` in PowerShell and use that port instead.

## Gmail setup (one time, about 10 minutes)
1. Go to https://console.cloud.google.com and create a project.
2. **APIs & Services → Library**: enable the **Gmail API**.
3. **OAuth consent screen**: choose *External*, fill in the app name and your email.
   Add the scopes `gmail.readonly` and `gmail.compose`.
   Under **Test users**, add your Gmail address and every judge's address.
4. **Credentials → Create credentials → OAuth client ID → Web application.**
   Under **Authorized JavaScript origins** add `http://localhost:3666`
   (and your hosted URL if you deploy it).
5. Copy the client ID into `config.js`:
   ```js
   window.CURSED_CONFIG = { googleClientId: '1234-abc.apps.googleusercontent.com' };
   ```

Google shows an "unverified app" warning while the app is in testing. Click
**Advanced → Go to Cursed Inbox**. Only listed test users can sign in.

## Privacy
- Everything runs in the browser. There is no backend and no message data leaves the page.
- The access token stays in memory and is revoked by **⏏ Disconnect Gmail**.
- Replies are saved as **Gmail drafts** in the right thread. Nothing is ever sent for you.
- Only the graveyard (subject, sender, your reply) is kept in this browser's localStorage.
- Scopes: `gmail.readonly` to read, `gmail.compose` to create drafts. If you untick
  compose on the consent screen, replies still bury the message but no draft is saved.

### What counts as "waiting on you"
Inbox threads from the last 90 days, excluding Promotions, Social, Updates and Forums,
where at least one message arrived after your last sent reply. The clock starts at the
first unanswered message, so a sender writing again does not reset it.

## Try this
1. Click **Enter with sound**.
2. Move the mouse to move the candle. Press `L` to turn it off.
3. Open the oldest email and watch the parchment stains and trembling text.
4. Click **⏩ Let a day pass** a few times and watch messages rise.
5. Write a reply and click **Answer & lay to rest**.
6. Open the **Graveyard**.

## Controls
| Key | Action |
|---|---|
| `↑` `↓` or `j` `k` | Move between messages |
| `L` | Toggle candle |
| `Ctrl` + `Enter` | Send reply |

## How it works
- 1 real second = 1 in-world hour. Time also passes while the tab is closed.
- Each message has a decay value from 0 to 1. JavaScript writes it to a CSS variable
  (`--d`) and CSS turns it into every visual effect.
- Text corruption uses a seeded random generator per message, so damage grows steadily
  instead of flickering.
- Drone and heartbeat are generated live with the Web Audio API. There are no audio files.
- Built with plain HTML, CSS and JavaScript. Respects `prefers-reduced-motion`.

## Built with Kiro
- `.kiro/specs/cursed-inbox/`: requirements (EARS format), design and task list.
- `.kiro/steering/`: product tone and tech conventions loaded into every session.
- `.kiro/hooks/`: on-save checks for unsafe DOM writes and seed email tone.

## License
MIT
