(() => {
  'use strict';

  // Demo mode: 1 real second = 1 hour. Gmail mode: real time since the message arrived.
  // Either way an email fully dies after 21 days.
  const STORE = 'cursed-inbox-v1';
  const PREFS = 'cursed-inbox-prefs-v1';
  const GRAVE = 'cursed-inbox-gmail-graveyard-v1';
  const HOURS_PER_SEC = 1;
  const DEATH_HOURS = 24 * 21;
  const SYNC_MS = 20000;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SEED = [
    { id: 'm1', from: 'Mortimer Vale', addr: 'mortimer@vale-and-sons.example', ageHours: 490,
      subject: 'Re: Re: Re: Re: the Q3 report',
      body: 'Just circling back on this.\n\nAnd back.\n\nAnd back again. I have been circling for some time now. The circle is getting smaller. I can see your read receipt from here.\n\nThe Q3 numbers are attached. They were attached. I think they are still attached. Something is attached.\n\nBest,\nMortimer' },
    { id: 'm2', from: 'Library of St. Agnes', addr: 'overdue@stagnes-library.example', ageHours: 520,
      subject: 'OVERDUE: The Necronomicon for Beginners (412 days)',
      body: "Dear patron,\n\nOur records show 'The Necronomicon for Beginners' (2nd ed., abridged) is 412 days overdue. Your fine is now 3 pounds, 14 pence and one (1) minor curse.\n\nPlease return the book before the next full moon. Do not read chapter 7 aloud. If you have read chapter 7 aloud, please disregard this notice and lock your doors.\n\nWarmly,\nThe Librarian" },
    { id: 'm3', from: 'Grandma Edith', addr: 'edith.knits@hollowmail.example', ageHours: 380,
      subject: 'did you get the sweater',
      body: 'hello dear\n\ndid you get the sweater. i knitted it with the good wool. the wool from the sheep that stares.\n\nit has three sleeves. you will grow into it.\n\nwrite back when you can. i am always awake now.\n\nlove,\ngran' },
    { id: 'm4', from: 'Unknown Sender', addr: 'no-reply@void.example', ageHours: 300,
      subject: "I know what you didn't reply to",
      body: "You opened this one too.\n\nThat's 2,113 messages you've read and never answered. I keep a list. The list keeps me.\n\nYou can make me go away. You know how. Just write back.\n\n—" },
    { id: 'm5', from: 'R. Grimsby', addr: 'management@ashgrove-flats.example', ageHours: 210,
      subject: 'About the noises in 4B',
      body: "Hi,\n\nSeveral tenants have reported scratching sounds coming from your apartment between 3:00 and 3:15 AM.\n\nI'm sure there is a reasonable explanation. Please reply with that explanation, because I have been inside 4B and nobody lives there.\n\nRegards,\nR. Grimsby\nBuilding Management" },
    { id: 'm6', from: 'Priya (Accounts)', addr: 'priya@finance.example', ageHours: 150,
      subject: 'Expense report #666 needs your signature',
      body: 'Hi! Quick one: expense report #666 is still waiting on your signature.\n\nLine items:\n• 13 black candles\n• 1 goat (rental)\n• Taxi to the crossroads, midnight\n\nFinance needs it by Friday. Finance always needs it by Friday.\n\nThanks!\nPriya' },
    { id: 'm7', from: 'Theo', addr: 'theo.b@oldfriends.example', ageHours: 96,
      subject: 'long time no talk',
      body: "hey!! it's been forever. i was going through old photos and you're in all of them. even the ones from before we met.\n\nweird right? anyway let's get coffee sometime. i'm free whenever. i'm free forever now actually.\n\n- t" },
    { id: 'm8', from: 'Vex Hollow, Talent Partner', addr: 'vex@underworld-careers.example', ageHours: 60,
      subject: 'Exciting opportunity in the Underworld',
      body: "Hi there,\n\nI came across your profile and was really impressed by your experience ignoring emails. We're hiring a Senior Inbox Haunter (remote, very remote).\n\n• Unlimited PTO (Perpetual Time Off)\n• Equity in your own soul\n• Free snacks (they scream a little)\n\nDo you have 15 minutes this week? I have eternity.\n\nVex" },
    { id: 'm9', from: 'Ossa Family Dentistry', addr: 'frontdesk@ossa-dental.example', ageHours: 30,
      subject: 'You missed your appointment',
      body: 'Hello,\n\nThis is a reminder that you missed your appointment with Dr. Ossa on Tuesday.\n\nThe doctor waited. The doctor is still waiting. The doctor has been sitting in the chair since Tuesday and will not move until you reschedule.\n\nPlease reply to book a new time.\n\nOssa Family Dentistry' },
    { id: 'm10', from: 'The Weekly Embalmer', addr: 'issues@weekly-embalmer.example', ageHours: 12,
      subject: "This week: 7 preservation tips the pros won't tell you",
      body: 'THE WEEKLY EMBALMER, Issue #312\n\n1. Salt is a love language.\n2. Never trust a mummy who says "just a quick one."\n3. Our reader of the week: you! We noticed you haven\'t opened us in a while. We\'re not mad. We\'re preserved.\n\nReply STAY to stay subscribed.\nReply LEAVE to stay subscribed.\n\nUnsubscribe (unavailable)' },
    { id: 'm11', from: 'Mom', addr: 'mom@family.example', ageHours: 3,
      subject: 'call me',
      body: "call me when you get this.\n\nnot urgent.\n\nok a little urgent. the house is making the sound again and your father says it's \"just the pipes\" but we don't have pipes in that wall.\n\nlove you\nmom" },
    { id: 'm12', from: 'Calendar', addr: 'calendar@noreply.example', ageHours: 1,
      subject: 'Reminder: Your funeral (optional)',
      body: "Event: Your funeral\nWhen: Saturday, 00:00 until forever\nWhere: The old chapel on the hill\nAttendees: Everyone you never replied to\n\nRSVP: Yes / No / Maybe\n\nThis event was added to your calendar by an organizer you don't recognize." },
  ];

  const WHISPERS = [
    'answer me', 'you read me. I know you did', 'I am still here', "why won't you write back",
    'it is cold in the inbox', 'just circling back', 'per my last email', 'hello? hello?',
  ];

  // ---------- helpers ----------
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const pad = (n) => String(n).padStart(2, '0');
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) { // mulberry32: same seed -> same sequence, so corruption is stable and only grows
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const MARKS = ['̶', '̷', '̸', '̴', '̵', '͒', '͓', '̾'];
  const GLYPHS = '▓▒░†‡¤ψ҉ʘ⸸';
  function corrupt(text, d, seed) {
    if (d < 0.15) return text;
    const r = rng(hash(seed));
    const p = (d - 0.15) * 0.45;
    let out = '';
    for (const ch of text) {
      const x = r(), y = r();
      if (ch === ' ' || ch === '\n') { out += ch; continue; }
      if (x < p * 0.35) out += GLYPHS[Math.floor(y * GLYPHS.length)];
      else if (x < p) out += ch + MARKS[Math.floor(y * MARKS.length)];
      else out += ch;
    }
    return out;
  }
  function fmtAge(h) {
    if (h < 1) return 'moments';
    if (h < 24) { const n = Math.floor(h); return `${n} hour${n === 1 ? '' : 's'}`; }
    const n = Math.floor(h / 24); return `${n} day${n === 1 ? '' : 's'}`;
  }
  const fmtShort = (h) => (h < 24 ? `${Math.floor(h)}h` : `${Math.floor(h / 24)}d`);
  function fmtDuration(sec) {
    if (sec < 3600) return `${Math.max(1, Math.round(sec / 60))} minutes`;
    if (sec < 86400) return `${Math.round(sec / 3600)} hours`;
    return `${Math.round(sec / 86400)} days`;
  }

  // Storage can be missing or throw (private windows, blocked site data). The app runs without it.
  function readJSON(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } }
  function writeJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* run without storage */ } }
  function removeKey(key) { try { localStorage.removeItem(key); } catch { /* ignore */ } }

  // ---------- state ----------
  function freshDemo() {
    return { mail: SEED.map((m) => ({ ...m, status: 'open' })), simHours: 0, savedAt: Date.now() };
  }
  function loadDemo() {
    const s = readJSON(STORE);
    return s && Array.isArray(s.mail) && s.mail.length ? s : null;
  }

  let mode = 'demo';
  let state = loadDemo() || freshDemo();
  const prefs = { candle: state.candle !== false, ...(readJSON(PREFS) || {}) };
  let view = 'inbox';
  let selectedId = null;
  let prevDead = new Set();
  let haunt = 0;
  let voiceOn = false;
  let tickCount = 0;

  // Gmail mode
  const G = window.GmailSource;
  let shiftHours = 0;     // "Let a day pass" in Gmail mode only ages things inside this page
  let profileEmail = '';
  let loading = false;
  let syncing = false;
  let authLost = false;
  let lastSync = 0;
  let liveStatus = '';
  let firstSyncDone = false;
  let syncTimer = 0;

  function save() {
    if (mode === 'demo') { state.savedAt = Date.now(); writeJSON(STORE, state); }
    else saveGrave();
  }
  function saveGrave() {
    const g = state.mail.filter((m) => m.status === 'buried')
      .sort((a, b) => b.buriedAt - a.buriedAt).slice(0, 200)
      .map(({ id, from, addr, subject, reply, waited, buriedAt, drafted }) =>
        ({ id, from, addr, subject, reply, waited, buriedAt, drafted }));
    writeJSON(GRAVE, g);
  }

  const byId = (id) => state.mail.find((m) => m.id === id);
  const decay = (m) => clamp(m.ageHours / DEATH_HOURS, 0, 1);
  const isDead = (m) => decay(m) >= 1;
  const openMail = () => state.mail.filter((m) => m.status === 'open')
    .sort((a, b) => (isDead(b) - isDead(a)) || (a.ageHours - b.ageHours));
  const buriedMail = () => state.mail.filter((m) => m.status === 'buried')
    .sort((a, b) => b.buriedAt - a.buriedAt);

  function advance(h) {
    state.simHours += h;
    for (const m of state.mail) if (m.status === 'open') m.ageHours += h;
  }
  function updateAges() {
    const now = Date.now();
    for (const m of state.mail) {
      if (m.status === 'open') m.ageHours = Math.max(0, (now - m.since) / 3.6e6 + shiftHours);
    }
  }
  function bury(m, reply, drafted) {
    m.status = 'buried';
    m.reply = reply;
    m.drafted = !!drafted;
    m.waited = m.ageHours;
    m.buriedAt = Date.now();
  }

  // Time keeps passing in the demo house while the tab is closed.
  const awaySec = (Date.now() - (state.savedAt || Date.now())) / 1000;
  const wasAway = awaySec > 30;

  // ---------- rendering ----------
  function renderAll() { renderNav(); renderList(); renderReader(); refresh(); }

  function renderNav() {
    document.querySelectorAll('.folder').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
    $('#reset').textContent = resetLabel();
  }

  function renderList(anim = {}) {
    const list = $('#list');
    list.replaceChildren();
    list.classList.toggle('yard', view === 'graveyard');
    if (view === 'inbox') {
      const mail = openMail();
      if (!mail.length) {
        list.append(el('p', 'empty', loading ? 'Summoning your inbox…' : 'No one is waiting. For now.'));
        return;
      }
      for (const m of mail) {
        const b = el('button', 'row');
        b.dataset.id = m.id;
        b.setAttribute('role', 'option');
        b.style.setProperty('--tilt', ((hash(m.id) % 7) - 3) / 3);
        b.append(el('span', 'row-from'), el('span', 'row-age'), el('span', 'row-subj'), el('span', 'row-snip'));
        b.addEventListener('click', () => select(m.id));
        list.append(b);
      }
      updateRows();
      for (const [cls, ids] of Object.entries(anim)) {
        ids.forEach((id) => document.querySelector(`.row[data-id="${CSS.escape(id)}"]`)?.classList.add(cls));
      }
    } else {
      const dead = buriedMail();
      if (!dead.length) { list.append(el('p', 'empty', 'The graveyard is empty. Answer someone.')); return; }
      dead.forEach((m, i) => {
        const s = el('button', 'stone');
        s.dataset.id = m.id;
        s.setAttribute('role', 'option');
        s.style.animationDelay = `${Math.min(i, 20) * 60}ms`;
        s.append(el('span', 'rip', 'R.I.P.'), el('span', 'stone-subj', m.subject),
          el('span', 'stone-from', m.from), el('span', 'stone-age', `ignored ${fmtAge(m.waited)}`));
        s.addEventListener('click', () => select(m.id));
        list.append(s);
      });
    }
    markSelected();
  }

  // Moves existing rows into the new order instead of rebuilding them,
  // so a click that is in progress when an email rises is not lost.
  function reorderRows(risen) {
    const list = $('#list');
    for (const m of openMail()) {
      const row = list.querySelector(`.row[data-id="${CSS.escape(m.id)}"]`);
      if (row) list.append(row);
    }
    risen.forEach((id) => list.querySelector(`.row[data-id="${CSS.escape(id)}"]`)?.classList.add('risen'));
  }

  function markSelected() {
    document.querySelectorAll('#list [data-id]').forEach((n) =>
      n.setAttribute('aria-selected', String(n.dataset.id === selectedId)));
  }

  function updateRows() {
    document.querySelectorAll('.row').forEach((row) => {
      const m = byId(row.dataset.id);
      if (!m) return;
      const d = decay(m);
      row.style.setProperty('--d', d.toFixed(3));
      row.classList.toggle('dead', d >= 1);
      const [from, age, subj, snip] = row.children;
      from.textContent = corrupt(m.from, d, m.id + 'f');
      age.textContent = d >= 1 ? 'RISEN' : fmtShort(m.ageHours);
      subj.textContent = corrupt(m.subject, d, m.id + 's');
      snip.textContent = corrupt((m.body || '').replace(/\s+/g, ' ').slice(0, 90), d, m.id + 'b');
    });
  }

  function gmailLink(id) {
    const a = el('a', 'l-link', 'Open in Gmail ↗');
    a.href = G.threadUrl(id);
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  function renderReader() {
    const r = $('#reader');
    r.replaceChildren();
    const m = byId(selectedId);
    const fits = m && ((view === 'inbox' && m.status === 'open') || (view === 'graveyard' && m.status === 'buried'));
    if (!fits) {
      const v = el('div', 'void');
      if (view === 'inbox' && loading) {
        v.append(el('p', null, 'The house is listening…'), el('p', null, 'Reading your inbox from Gmail.'));
      } else if (view === 'inbox' && !openMail().length) {
        v.append(el('p', null, 'The house is at peace.'), el('p', null, 'Every message has been answered. Visit the graveyard to see who you laid to rest.'));
      } else {
        v.append(el('p', null, view === 'inbox' ? 'Choose a soul to read.' : 'Choose a grave.'), el('p', null, 'They will not choose you. Not yet.'));
      }
      r.append(v);
      return;
    }

    const letter = el('article', 'letter');
    letter.id = 'letter';
    letter.dataset.id = m.id;
    const meta = el('div', 'meta');
    meta.append(el('div', 'l-from'), el('div', 'l-addr', m.addr ? `<${m.addr}>` : ''));
    if (mode === 'gmail') meta.append(gmailLink(m.id));
    meta.append(el('div', 'l-age'));
    letter.append(meta, el('h2', 'l-subj'), el('div', 'l-body'));

    if (m.status === 'open') {
      const form = el('form', 'reply');
      const ta = el('textarea');
      ta.id = 'replyText';
      ta.rows = 4;
      ta.placeholder = mode === 'gmail' ? 'Write your answer… (saved to Gmail as a draft)' : 'Write your answer…';
      ta.setAttribute('aria-label', 'Your reply');
      const err = el('p', 'err');
      err.id = 'replyErr';
      err.setAttribute('aria-live', 'polite');
      const btn = el('button', 'bury', 'Answer & lay to rest');
      btn.type = 'submit';
      form.append(ta, err, btn);
      form.addEventListener('submit', (e) => { e.preventDefault(); answer(m.id, ta.value, btn); });
      ta.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); }
      });
      letter.append(form);
    } else {
      letter.classList.add('healed');
      const ep = el('div', 'epitaph');
      ep.append(el('h3', null, 'Your answer'), el('p', null, m.reply || 'You answered them in Gmail.'));
      if (m.drafted) ep.append(el('p', 'l-note', 'Saved as a draft in Gmail. Send it to free them for good.'));
      ep.append(el('p', 'l-age', `Laid to rest after ${fmtAge(m.waited)} of waiting.`));
      letter.append(ep);
    }
    r.append(letter);
    updateReader();
  }

  function updateReader() {
    const m = byId(selectedId);
    const letter = $('#letter');
    if (!m || !letter || letter.dataset.id !== m.id) return;
    const open = m.status === 'open';
    const d = open ? decay(m) : 0;
    letter.style.setProperty('--d', d.toFixed(3));
    letter.classList.toggle('possessed', d > 0.7);
    letter.querySelector('.l-from').textContent = corrupt(m.from, d, m.id + 'f');
    letter.querySelector('.meta .l-age').textContent = open
      ? (d >= 1 ? `Unanswered ${fmtAge(m.ageHours)}. It has risen.` : `Unanswered for ${fmtAge(m.ageHours)}`)
      : 'At rest';
    letter.querySelector('.l-subj').textContent = corrupt(m.subject, d, m.id + 's');
    const body = open && mode === 'gmail' && !m.bodyLoaded ? `${m.body || ''}…` : (m.body || '');
    letter.querySelector('.l-body').textContent = corrupt(body, d, m.id + 'b');
    if (open) ensureBody(m);
  }

  const MOODS = [[0.15, 'The house is quiet'], [0.35, 'Something stirs'], [0.6, 'They are restless'],
    [0.85, 'The walls are listening'], [Infinity, 'THE DEAD WALK']];

  function updateHUD() {
    const root = document.documentElement;
    root.style.setProperty('--haunt', haunt.toFixed(3));
    $('#hauntPct').textContent = `${Math.round(haunt * 100)}%`;
    $('#mood').textContent = MOODS.find(([t]) => haunt < t)[1];
    if (mode === 'demo') {
      const day = Math.floor(state.simHours / 24) + 1;
      $('#clock').textContent = `Night ${day} · ${pad(Math.floor(state.simHours % 24))}:00`;
    } else {
      const now = new Date();
      const ahead = shiftHours ? ` (+${Math.round(shiftHours / 24)}d)` : '';
      $('#clock').textContent = `${profileEmail || 'Your Gmail'} · ${pad(now.getHours())}:${pad(now.getMinutes())}${ahead}`;
    }
    $('#countInbox').textContent = state.mail.filter((m) => m.status === 'open').length;
    $('#countGrave').textContent = state.mail.filter((m) => m.status === 'buried').length;
    renderLive();
  }

  // Runs after every change of time or data: recompute haunt, detect newly risen mail, repaint.
  function refresh() {
    const open = openMail();
    haunt = state.mail.length ? open.reduce((s, m) => s + decay(m), 0) / state.mail.length : 0;

    const deadNow = new Set(open.filter(isDead).map((m) => m.id));
    const risen = [...deadNow].filter((id) => !prevDead.has(id));
    prevDead = deadNow;
    if (risen.length) {
      if (view === 'inbox') reorderRows(risen);
      toast(`${byId(risen[0]).from} has risen.`);
    }

    updateRows();
    updateReader();
    updateHUD();
    maybeWhisper(open);
  }

  function tick() {
    if (mode === 'demo') advance(HOURS_PER_SEC);
    else updateAges();
    refresh();
    if (++tickCount % 5 === 0 && mode === 'demo') save();
  }

  // ---------- Gmail sync ----------
  function fromThread(t) {
    return {
      id: t.id, from: t.from, addr: t.addr, subject: t.subject,
      body: t.snippet, bodyLoaded: false, since: t.since, latestAt: t.latestAt,
      lastMsgId: t.lastMsgId, messageId: t.messageId, references: t.references, replyTo: t.replyTo,
    };
  }

  async function sync() {
    if (mode !== 'gmail' || syncing || authLost) return;
    if (firstSyncDone && document.hidden) return;
    syncing = true;
    if (!firstSyncDone) setLive('syncing');
    try {
      const { threads } = await G.listUnanswered();
      applySync(threads);
      lastSync = Date.now();
      setLive('ok');
    } catch (e) {
      if (e instanceof G.AuthError) authExpired();
      else { setLive('error'); console.warn('Gmail sync failed:', e); }
    } finally {
      syncing = false;
    }
  }

  function applySync(threads) {
    loading = false;
    const waiting = new Map();
    const answered = new Set();
    for (const t of threads) (t.answered ? answered.add(t.id) : waiting.set(t.id, t));
    const arrived = [], returned = [], rested = [];
    let changed = !firstSyncDone;

    // Open threads that stopped waiting: answered in Gmail -> graveyard; archived or deleted -> gone.
    for (const m of state.mail) {
      if (m.status !== 'open' || waiting.has(m.id)) continue;
      changed = true;
      if (answered.has(m.id)) { bury(m, null, false); rested.push(m); }
      else m.gone = true;
    }
    state.mail = state.mail.filter((m) => !m.gone);

    for (const t of waiting.values()) {
      const m = byId(t.id);
      if (m && m.status === 'buried') {
        // Buried here, but the sender wrote again afterwards: it comes back.
        if (t.latestAt > m.buriedAt) {
          Object.assign(m, fromThread(t), { status: 'open', reply: undefined, drafted: false });
          returned.push(m);
          changed = true;
        }
        continue;
      }
      if (m) {
        if (m.lastMsgId !== t.lastMsgId) { Object.assign(m, fromThread(t)); changed = true; }
        continue;
      }
      state.mail.push({ ...fromThread(t), status: 'open' });
      if (firstSyncDone) arrived.push(t.id);
      changed = true;
    }

    updateAges();
    if (!firstSyncDone) prevDead = new Set(openMail().filter(isDead).map((m) => m.id));
    if (rested.length || returned.length) saveGrave();

    const sel = byId(selectedId);
    if (view === 'inbox' && (!sel || sel.status !== 'open')) selectedId = openMail()[0]?.id ?? null;
    if (changed) {
      renderList({ arrived: [...arrived, ...returned.map((m) => m.id)] });
      const letter = $('#letter');
      if (!letter || letter.dataset.id !== selectedId) renderReader();
    }

    const n = openMail().length;
    if (!firstSyncDone) toast(n ? `${n} ${n === 1 ? 'soul is' : 'souls are'} waiting for you.` : 'No one is waiting. For now.');
    else if (rested.length) toast(`${rested[0].from} rests now. You answered in Gmail.`);
    else if (returned.length) toast(`${returned[0].from} has returned.`);
    else if (arrived.length) toast(`A new message from ${byId(arrived[0]).from}.`);
    firstSyncDone = true;
    refresh();
  }

  async function ensureBody(m) {
    if (mode !== 'gmail' || m.bodyLoaded || m.bodyLoading || m.status !== 'open' || authLost) return;
    m.bodyLoading = true;
    const msgId = m.lastMsgId;
    try {
      const body = await G.getBody(msgId);
      if (m.lastMsgId === msgId) { m.body = body || m.body; m.bodyLoaded = true; }
    } catch (e) {
      if (e instanceof G.AuthError) authExpired();
      else m.bodyLoaded = true; // keep the snippet rather than retrying every second
    } finally {
      m.bodyLoading = false;
      if (selectedId === m.id) updateReader();
    }
  }

  function authExpired() {
    authLost = true;
    setLive('expired');
  }

  function reconnect() {
    G.connect()
      .then(() => { authLost = false; setLive('ok'); sync(); })
      .catch((e) => toast(e.message));
  }

  function setLive(s) {
    liveStatus = s;
    const b = $('#live');
    b.hidden = mode !== 'gmail';
    b.className = `live ${s}`;
    renderLive();
  }
  function renderLive() {
    if (mode !== 'gmail') return;
    const t = $('#liveText');
    if (liveStatus === 'expired') t.textContent = 'Session expired · Reconnect';
    else if (liveStatus === 'error') t.textContent = 'Lost contact · retrying';
    else if (!lastSync) t.textContent = 'Summoning…';
    else {
      const s = Math.round((Date.now() - lastSync) / 1000);
      t.textContent = `Live · synced ${s < 5 ? 'just now' : `${s}s ago`}`;
    }
  }

  // ---------- interactions ----------
  function select(id) {
    selectedId = id;
    markSelected();
    renderReader();
    if (matchMedia('(max-width: 860px)').matches) $('#reader').scrollIntoView({ behavior: 'smooth' });
  }

  async function answer(id, text, btn) {
    const m = byId(id);
    if (!m || m.status !== 'open' || btn.disabled) return;
    const t = text.trim().slice(0, 2000);
    const err = $('#replyErr');
    if (!t) {
      err.textContent = 'The dead want words, not silence.';
      const f = $('.reply');
      f.classList.remove('shake');
      void f.offsetWidth; // restart the animation
      f.classList.add('shake');
      return;
    }

    let drafted = false;
    if (mode === 'gmail' && G.canDraft()) {
      btn.disabled = true;
      btn.textContent = 'Writing to Gmail…';
      try {
        await G.createDraft({
          threadId: m.id, to: m.replyTo || m.addr, subject: m.subject,
          messageId: m.messageId, references: m.references, body: t,
        });
        drafted = true;
      } catch (e) {
        btn.disabled = false;
        btn.textContent = 'Answer & lay to rest';
        if (e instanceof G.AuthError) {
          authExpired();
          err.textContent = 'Your Google session expired. Click Reconnect at the top, then try again.';
        } else {
          err.textContent = `Gmail refused the draft: ${e.message}`;
        }
        return;
      }
    }
    if (m.status !== 'open') return; // a sync buried it while the draft was saving
    if (!byId(m.id)) state.mail.push(m);

    const letter = $('#letter');
    const grave = document.querySelector('[data-view="graveyard"]');
    if (letter && letter.dataset.id === m.id) {
      const g = grave.getBoundingClientRect();
      burst(letter.getBoundingClientRect(), g.left + g.width / 2, g.top + g.height / 2);
      letter.classList.add('burning');
    }

    bury(m, t, drafted);
    save();

    const next = openMail()[0];
    setTimeout(() => {
      if (selectedId === m.id) selectedId = next ? next.id : null;
      renderAll();
      grave.classList.remove('pulse');
      void grave.offsetWidth;
      grave.classList.add('pulse');
      if (drafted) toast(`Draft saved in Gmail. Send it and ${m.from} rests for good.`);
      else if (mode === 'gmail') toast(`${m.from} rests here. No draft was saved (permission not granted).`);
      else toast(`${m.from} rests now.`);
    }, 650);
  }

  let toastTimer = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3600);
  }

  // ---------- whispers ----------
  let lastSpoke = 0;
  function speak(text, force) {
    if (!('speechSynthesis' in window)) return;
    if (!force && Date.now() - lastSpoke < 10000) return;
    lastSpoke = Date.now();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.6; u.pitch = 0.1; u.volume = 0.5;
    speechSynthesis.speak(u);
  }

  function maybeWhisper(open) {
    if ($('#whispers').childElementCount >= 4) return;
    for (const m of open) {
      const d = decay(m);
      if (d < 0.5 || Math.random() > (d - 0.4) * 0.12) continue;
      const name = (m.from.split(/[ ,(<@]/)[0] || 'Someone').slice(0, 24);
      const text = Math.random() < 0.4 ? `${name} has waited ${fmtAge(m.ageHours)}` : pick(WHISPERS);
      spawnWhisper(text, m.id);
      break;
    }
  }

  function spawnWhisper(text, id) {
    const w = el('div', 'whisper', text);
    let x = innerWidth * (0.1 + Math.random() * 0.6);
    let y = innerHeight * (0.2 + Math.random() * 0.6);
    const row = document.querySelector(`.row[data-id="${CSS.escape(id)}"]`);
    if (row) {
      const r = row.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) { x = r.left + r.width * 0.3; y = r.top; }
    }
    w.style.left = `${Math.max(8, Math.min(x, innerWidth - 320))}px`;
    w.style.top = `${y}px`;
    w.style.setProperty('--dx', `${Math.random() * 160 - 80}px`);
    $('#whispers').append(w);
    w.addEventListener('animationend', () => w.remove());
    if (reduceMotion) setTimeout(() => w.remove(), 4000);
    if (voiceOn) speak(text);
  }

  // ---------- candle ----------
  const candle = $('#candle');
  let mx = innerWidth / 2, my = innerHeight * 0.45, candleRaf = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
  addEventListener('pointerdown', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });

  function candleFrame(t) {
    const base = Math.max(170, 340 - haunt * 170);
    const flicker = reduceMotion ? 0 : Math.sin(t / 83) * 5 + Math.sin(t / 31) * 3 + (Math.random() - 0.5) * 5;
    candle.style.setProperty('--x', `${mx}px`);
    candle.style.setProperty('--y', `${my}px`);
    candle.style.setProperty('--r', `${base + flicker}px`);
    candleRaf = requestAnimationFrame(candleFrame);
  }
  function setCandle(on) {
    prefs.candle = on;
    candle.classList.toggle('off', !on);
    $('#tCandle').setAttribute('aria-pressed', String(on));
    cancelAnimationFrame(candleRaf);
    if (on) candleRaf = requestAnimationFrame(candleFrame);
    writeJSON(PREFS, prefs);
  }

  // ---------- particles (a reply turns the letter to embers that fly to the graveyard) ----------
  const fx = $('#fx');
  const ctx = fx.getContext('2d');
  let parts = [], fxRunning = false;
  function sizeFx() {
    const dpr = window.devicePixelRatio || 1;
    fx.width = innerWidth * dpr;
    fx.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', sizeFx);
  sizeFx();

  function burst(rect, tx, ty) {
    if (reduceMotion) return;
    for (let i = 0; i < 380; i++) {
      parts.push({
        x: rect.left + Math.random() * rect.width, y: rect.top + Math.random() * rect.height,
        vx: (Math.random() - 0.5) * 2.5, vy: -Math.random() * 2.5,
        life: 0, max: 80 + Math.random() * 60, tx, ty,
        hue: 15 + Math.random() * 35, s: 1 + Math.random() * 2.4,
      });
    }
    if (!fxRunning) { fxRunning = true; requestAnimationFrame(stepFx); }
  }
  function stepFx() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => p.life < p.max);
    for (const p of parts) {
      p.life++;
      const k = p.life / p.max;
      if (k > 0.25) { p.vx += (p.tx - p.x) * 0.003 * k; p.vy += (p.ty - p.y) * 0.003 * k; }
      p.vx *= 0.95; p.vy *= 0.95;
      p.vy -= 0.04 * (1 - k);
      p.x += p.vx; p.y += p.vy;
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = `hsl(${p.hue} 95% ${50 + 25 * (1 - k)}%)`;
      ctx.fillRect(p.x, p.y, p.s, p.s);
    }
    ctx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(stepFx);
    else { fxRunning = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  // ---------- sound: generated drone + heartbeat that speeds up with the haunt ----------
  let audio = null, beatTimer = 0;
  function startSound() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { toast('This browser cannot hear the dead.'); return false; }
    const ac = new AC();
    const master = ac.createGain();
    master.gain.setValueAtTime(0, ac.currentTime);
    master.gain.linearRampToValueAtTime(0.6, ac.currentTime + 2);
    master.connect(ac.destination);
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 180;
    lp.connect(master);
    const drone = ac.createGain();
    drone.gain.value = 0.07;
    drone.connect(lp);
    [55, 55.6, 82.4].forEach((f) => {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.connect(drone);
      o.start();
    });
    audio = { ac, master, nextBeat: ac.currentTime + 1 };
    beatTimer = setInterval(scheduleBeats, 200);
    return true;
  }
  function stopSound() {
    clearInterval(beatTimer);
    if (audio) audio.ac.close();
    audio = null;
  }
  function thump(t, vol) {
    const { ac, master } = audio;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(62, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.3);
  }
  function scheduleBeats() {
    if (!audio) return;
    const now = audio.ac.currentTime;
    if (audio.nextBeat < now) audio.nextBeat = now + 0.05; // tab was throttled
    while (audio.nextBeat < now + 0.4) {
      const vol = 0.25 + haunt * 0.6;
      thump(audio.nextBeat, vol);
      thump(audio.nextBeat + 0.18, vol * 0.6);
      audio.nextBeat += 1.5 - haunt * 0.85;
    }
  }
  function setSound(on) {
    if (on && !audio) on = startSound();
    if (!on) stopSound();
    $('#tSound').setAttribute('aria-pressed', String(on));
  }

  // ---------- wiring ----------
  document.querySelectorAll('.folder').forEach((b) => b.addEventListener('click', () => {
    view = b.dataset.view;
    const items = view === 'inbox' ? openMail() : buriedMail();
    selectedId = items[0]?.id ?? null;
    renderAll();
  }));
  $('#tCandle').addEventListener('click', () => setCandle(!prefs.candle));
  $('#tSound').addEventListener('click', () => setSound(!audio));
  $('#tVoice').addEventListener('click', () => {
    voiceOn = !voiceOn;
    $('#tVoice').setAttribute('aria-pressed', String(voiceOn));
    if (voiceOn) speak('we are listening', true);
    else if ('speechSynthesis' in window) speechSynthesis.cancel();
  });
  $('#hasten').addEventListener('click', () => {
    if (mode === 'demo') {
      advance(24);
      save();
      refresh();
      toast('A day passes. Nobody wrote back.');
    } else {
      shiftHours += 24;
      updateAges();
      refresh();
      toast('A day passes in here. Gmail does not notice.');
    }
  });
  $('#live').addEventListener('click', () => (authLost ? reconnect() : sync()));

  const resetLabel = () => (mode === 'gmail' ? '⏏ Disconnect Gmail' : '↺ Cleanse the house');
  const resetArmedLabel = () => (mode === 'gmail' ? '⏏ Click again to disconnect' : '↺ Click again to cleanse');
  let resetTimer = 0;
  $('#reset').addEventListener('click', (e) => {
    const b = e.currentTarget;
    if (!b.classList.contains('armed')) {
      b.classList.add('armed');
      b.textContent = resetArmedLabel();
      resetTimer = setTimeout(() => { b.classList.remove('armed'); b.textContent = resetLabel(); }, 3000);
      return;
    }
    clearTimeout(resetTimer);
    b.classList.remove('armed');
    if (mode === 'gmail') {
      clearInterval(syncTimer);
      removeKey(GRAVE);
      b.textContent = 'Disconnecting…';
      G.revoke(() => location.reload());
      setTimeout(() => location.reload(), 2000);
      return;
    }
    b.textContent = resetLabel();
    state = freshDemo();
    save();
    view = 'inbox';
    selectedId = openMail()[0].id;
    prevDead = new Set(openMail().filter(isDead).map((m) => m.id));
    renderAll();
    toast('The house is cleansed. They will return.');
  });

  addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('textarea, input')) return;
    if (!$('#gate').classList.contains('gone')) return;
    if (e.key === 'l' || e.key === 'L') { setCandle(!prefs.candle); return; }
    const down = e.key === 'ArrowDown' || e.key === 'j';
    const up = e.key === 'ArrowUp' || e.key === 'k';
    if (!down && !up) return;
    const items = view === 'inbox' ? openMail() : buriedMail();
    if (!items.length) return;
    e.preventDefault();
    let i = items.findIndex((m) => m.id === selectedId);
    i = clamp(i + (down ? 1 : -1), 0, items.length - 1);
    select(items[i].id);
    document.querySelector(`#list [data-id="${CSS.escape(items[i].id)}"]`)?.focus();
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && mode === 'gmail' && Date.now() - lastSync > 5000) sync();
  });

  // ---------- start ----------
  let started = false;
  function openHouse() {
    $('#gate').classList.add('gone');
    if (!started) { started = true; setInterval(tick, 1000); }
  }

  function enterDemo() {
    if ($('#gateSound').checked) setSound(true);
    if (wasAway) advance(awaySec * HOURS_PER_SEC);
    prevDead = new Set(openMail().filter(isDead).map((m) => m.id));
    selectedId = openMail()[0]?.id ?? null;
    renderAll();
    openHouse();
    if (wasAway) setTimeout(() => toast(`You were gone ${fmtDuration(awaySec)}. They kept waiting.`), 900);
  }

  function enterGmail() {
    const btn = $('#enterGmail');
    if (btn.disabled) return;
    const sound = $('#gateSound').checked;
    if (sound) setSound(true); // must start inside the click for autoplay rules
    btn.disabled = true;
    btn.textContent = 'Opening Google…';
    $('#gateNote').textContent = '';
    G.connect().then(() => {
      mode = 'gmail';
      const grave = readJSON(GRAVE);
      state = { mail: (Array.isArray(grave) ? grave : []).filter((g) => g && g.id).map((g) => ({ ...g, status: 'buried' })) };
      view = 'inbox';
      selectedId = null;
      loading = true;
      prevDead = new Set();
      setLive('syncing');
      renderAll();
      openHouse();
      G.profile().then((p) => { profileEmail = (p && p.emailAddress) || ''; }).catch(() => {});
      sync();
      syncTimer = setInterval(sync, SYNC_MS);
    }).catch((err) => {
      if (sound) setSound(false);
      btn.disabled = false;
      btn.textContent = 'Haunt my Gmail';
      $('#gateNote').textContent = err.message;
    });
  }

  function setupGmailButton() {
    const btn = $('#enterGmail');
    const note = $('#gateNote');
    const clientId = (window.CURSED_CONFIG || {}).googleClientId;
    const disable = (msg) => { btn.disabled = true; note.textContent = msg; };
    if (!G) return disable('Gmail support did not load.');
    if (location.protocol === 'file:') return disable('To haunt your real Gmail, run a local server (see README).');
    if (!clientId) return disable('To haunt your real Gmail, add a Google client ID to config.js.');
    G.prepare(clientId).catch((e) => disable(e.message));
  }

  setCandle(prefs.candle !== false);
  setupGmailButton();
  $('#enterGmail').addEventListener('click', enterGmail);
  $('#enterDemo').addEventListener('click', enterDemo, { once: true });
})();
