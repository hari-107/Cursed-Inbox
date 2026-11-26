// Gmail source for Cursed Inbox. Runs entirely in the browser: the OAuth token lives
// in memory only and message data never leaves this page.
(() => {
  'use strict';

  const API = 'https://gmail.googleapis.com/gmail/v1/users/me';
  const READONLY = 'https://www.googleapis.com/auth/gmail.readonly';
  const COMPOSE = 'https://www.googleapis.com/auth/gmail.compose';
  const QUERY = 'in:inbox -from:me newer_than:90d -category:promotions -category:social '
    + '-category:updates -category:forums -in:chats';
  const MAX_THREADS = 30;

  let tokenClient = null;
  let pending = null;
  let token = null;
  let expiresAt = 0;
  let canDraft = false;
  const cache = new Map(); // threadId -> { historyId, info }

  class AuthError extends Error {}

  // ---------- auth ----------
  function waitForGis(timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const start = Date.now();
      (function check() {
        if (window.google && google.accounts && google.accounts.oauth2) return resolve();
        if (Date.now() - start > timeoutMs) {
          return reject(new Error('Google sign-in did not load. Check your connection or ad blocker.'));
        }
        setTimeout(check, 100);
      })();
    });
  }

  // Called at page load so that connect() can open the popup directly inside the click.
  function prepare(clientId) {
    return waitForGis().then(() => {
      tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: `${READONLY} ${COMPOSE}`,
        callback: (resp) => {
          const p = pending;
          pending = null;
          if (!p) return;
          if (resp.error) return p.reject(new Error(resp.error_description || resp.error));
          if (!google.accounts.oauth2.hasGrantedAllScopes(resp, READONLY)) {
            return p.reject(new Error('Cursed Inbox needs permission to read your Gmail.'));
          }
          canDraft = google.accounts.oauth2.hasGrantedAllScopes(resp, COMPOSE);
          token = resp.access_token;
          expiresAt = Date.now() + Number(resp.expires_in || 3600) * 1000;
          p.resolve();
        },
        error_callback: (err) => {
          const p = pending;
          pending = null;
          if (!p) return;
          p.reject(new Error(err && err.type === 'popup_closed'
            ? 'The sign-in window was closed.'
            : 'Google sign-in could not open. Allow pop-ups for this page and try again.'));
        },
      });
    });
  }

  function connect() {
    if (!tokenClient) return Promise.reject(new Error('Google sign-in is still loading. Try again in a moment.'));
    return new Promise((resolve, reject) => {
      pending = { resolve, reject };
      tokenClient.requestAccessToken();
    });
  }

  function revoke(done) {
    const t = token;
    token = null;
    cache.clear();
    if (t && window.google) google.accounts.oauth2.revoke(t, () => done && done());
    else if (done) done();
  }

  async function api(path, opts = {}) {
    if (!token || Date.now() > expiresAt - 30000) throw new AuthError('Token expired');
    const headers = { Authorization: `Bearer ${token}` };
    if (opts.body) headers['Content-Type'] = 'application/json';
    const res = await fetch(API + path, { ...opts, headers });
    if (res.status === 401) { token = null; throw new AuthError('Token rejected'); }
    if (res.status === 404) return null;
    if (!res.ok) {
      const j = await res.json().catch(() => null);
      throw new Error((j && j.error && j.error.message) || `Gmail API error ${res.status}`);
    }
    return res.json();
  }

  // ---------- parsing ----------
  const hasLabel = (m, l) => (m.labelIds || []).includes(l);

  function header(msg, name) {
    const h = ((msg.payload && msg.payload.headers) || []).find((x) => x.name.toLowerCase() === name.toLowerCase());
    return h ? h.value : '';
  }

  function parseFrom(raw) {
    const m = /^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/.exec(raw || '');
    if (m) return { name: m[1].trim(), addr: m[2].trim() };
    return { name: '', addr: (raw || '').trim() };
  }

  function decodeEntities(s) {
    return new DOMParser().parseFromString(s, 'text/html').documentElement.textContent || '';
  }

  // A thread is waiting on you if any non-draft message arrived after your last sent one.
  // `since` is the first of those, so a sender writing again does not reset the clock.
  function parseThread(t) {
    const msgs = (t.messages || []).filter((m) => !hasLabel(m, 'DRAFT'));
    if (!msgs.length) return null;
    let lastSent = -1;
    msgs.forEach((m, i) => { if (hasLabel(m, 'SENT')) lastSent = i; });
    const waiting = msgs.slice(lastSent + 1);
    if (!waiting.length) return { id: t.id, answered: true };
    const first = waiting[0];
    const latest = waiting[waiting.length - 1];
    const from = parseFrom(header(latest, 'From'));
    return {
      id: t.id,
      answered: false,
      from: from.name || from.addr || 'Unknown sender',
      addr: from.addr,
      subject: header(latest, 'Subject') || header(first, 'Subject') || '(no subject)',
      snippet: decodeEntities(latest.snippet || ''),
      since: Number(first.internalDate) || Date.now(),
      latestAt: Number(latest.internalDate) || Date.now(),
      lastMsgId: latest.id,
      messageId: header(latest, 'Message-ID'),
      references: header(latest, 'References'),
      replyTo: header(latest, 'Reply-To') || header(latest, 'From'),
    };
  }

  const THREAD_FIELDS = ['From', 'Subject', 'Message-ID', 'Reply-To', 'References']
    .map((h) => `metadataHeaders=${h}`).join('&');

  async function fetchThread(id) {
    const t = await api(`/threads/${encodeURIComponent(id)}?format=metadata&${THREAD_FIELDS}`);
    return t ? parseThread({ ...t, id }) : null;
  }

  async function pool(items, size, fn) {
    const out = new Array(items.length);
    let i = 0;
    const worker = async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } };
    await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
    return out;
  }

  // Lists recent inbox threads. Threads whose historyId has not changed come from cache,
  // so a quiet inbox costs one list call per sync.
  async function listUnanswered() {
    const list = await api(`/threads?maxResults=${MAX_THREADS}&q=${encodeURIComponent(QUERY)}`);
    const threads = (list && list.threads) || [];
    const infos = await pool(threads, 6, async (t) => {
      const c = cache.get(t.id);
      if (c && c.historyId === t.historyId) return c.info;
      const info = await fetchThread(t.id);
      cache.set(t.id, { historyId: t.historyId, info });
      return info;
    });
    return { threads: infos.filter(Boolean) };
  }

  // ---------- bodies ----------
  function decodeB64(data) {
    const bin = atob(data.replace(/-/g, '+').replace(/_/g, '/'));
    return new TextDecoder('utf-8').decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  }

  function findPart(p, type) {
    if (!p) return null;
    if (p.mimeType === type && !p.filename && p.body && p.body.data) return p;
    for (const c of p.parts || []) { const f = findPart(c, type); if (f) return f; }
    return null;
  }

  // DOMParser documents are inert: no scripts run and no images load.
  function htmlToText(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script, style, head, title').forEach((n) => n.remove());
    doc.querySelectorAll('br').forEach((n) => n.replaceWith('\n'));
    doc.querySelectorAll('p, div, tr, li, h1, h2, h3, h4, blockquote').forEach((n) => n.append('\n'));
    return (doc.body ? doc.body.textContent : '').replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n');
  }

  async function getBody(msgId) {
    const msg = await api(`/messages/${encodeURIComponent(msgId)}?format=full`);
    if (!msg) return null;
    const plain = findPart(msg.payload, 'text/plain');
    const html = plain ? null : findPart(msg.payload, 'text/html');
    let text = plain ? decodeB64(plain.body.data) : html ? htmlToText(decodeB64(html.body.data)) : '';
    text = text.replace(/\r\n/g, '\n');
    const quote = text.search(/\n\s*(On .{4,200}wrote:|-{2,}\s*Original Message\s*-{2,}|From: .+\nSent: )/i);
    if (quote > 0) text = text.slice(0, quote);
    text = text.replace(/\n{3,}/g, '\n\n').trim();
    return text ? text.slice(0, 4000) : null;
  }

  // ---------- drafts ----------
  const utf8 = (s) => new TextEncoder().encode(s);
  function bytesToB64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  const toUrlSafe = (b64) => b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const oneLine = (s) => String(s || '').replace(/[\r\n]+/g, ' ').trim(); // blocks header injection
  const encodeHeader = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${bytesToB64(utf8(s))}?=`);

  // Saves a threaded reply as a Gmail draft. It is never sent from here.
  async function createDraft({ threadId, to, subject, messageId, references, body }) {
    const subj = /^re:/i.test(subject) ? subject : `Re: ${subject}`;
    const lines = [`To: ${oneLine(to)}`, `Subject: ${encodeHeader(oneLine(subj))}`];
    if (messageId) {
      lines.push(`In-Reply-To: ${oneLine(messageId)}`);
      lines.push(`References: ${oneLine(`${references || ''} ${messageId}`)}`);
    }
    const text = bytesToB64(utf8(body.replace(/\r?\n/g, '\r\n'))).replace(/.{76}/g, '$&\r\n');
    lines.push('MIME-Version: 1.0', 'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: base64', '', text);
    const raw = toUrlSafe(btoa(lines.join('\r\n')));
    return api('/drafts', { method: 'POST', body: JSON.stringify({ message: { raw, threadId } }) });
  }

  window.GmailSource = {
    AuthError,
    prepare,
    connect,
    revoke,
    listUnanswered,
    profile: () => api('/profile'),
    checkThread: fetchThread,
    getBody,
    createDraft,
    canDraft: () => canDraft,
    threadUrl: (id) => `https://mail.google.com/mail/u/0/#all/${encodeURIComponent(id)}`,
  };
})();
