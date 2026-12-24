// המוקד: עובד לבד לפי לוח זמנים. סייר מחפש, מבקר בודק פעמיים, קוד קבוע משווה לדף, ואדם מאשר.
// בנוסף, בלי AI ובלי עלות, המוקד פותח כל יום את הדף של כל הטבה שבאתר ובודק שהציטוט עדיין שם.
import * as R from './desk-rules.mjs';
import '../data/benefits.js';

export const LIMITS = { every: 3 * 3600e3, runsDay: 30, manualDay: 6, runMax: 20 * 60e3, poll: 30e3, pageEvery: 24 * 3600e3, remember: 14 * 86400e3, pending: 60 };
const iso = t => new Date(t).toISOString(), short = (s, n = 200) => String(s ?? '').slice(0, n);
const ENDED = new Set(['completed', 'failed', 'error', 'cancelled', 'canceled', 'timeout', 'timed_out', 'interrupted']);

export class Desk {
  constructor(state, env, { fetchImpl = (...a) => fetch(...a), clock = Date.now, base = globalThis.BENEFITS_DB.benefits } = {}) {
    this.s = state.storage; this.env = env; this.fetchImpl = fetchImpl; this.clock = clock; this.base = base; this.lock = Promise.resolve();
  }
  // פעולה אחת בכל רגע, כדי שלא יתחילו שתי הרצות במקביל
  once(f) { const p = this.lock.then(f); this.lock = p.catch(() => {}); return p; }
  async get(k, d) { return (await this.s.get(k)) ?? d; }
  async list(prefix) { return [...(await this.s.list({ prefix })).values()]; }

  async fetch(req) {
    const { op, ...a } = await req.json();
    if (op === 'tick') { await this.once(() => this.tick()); return Response.json({ ok: true }); }
    if (op === 'public') return Response.json(await this.view());
    if (op === 'admin') return Response.json(await this.once(() => this.admin(a)));
    return Response.json({ ok: false }, { status: 400 });
  }
  async alarm() { await this.once(() => this.tick()); }

  async tick() {
    let job = await this.get('job', null);
    if (job) await this.advance(job);
    else {
      const m = await this.get('meta', {});
      if (!m.paused) { await this.checkPage(); if (this.clock() >= (m.nextAt || 0)) await this.begin(m); }
    }
    if (await this.get('job', null)) await this.s.setAlarm(this.clock() + LIMITS.poll);
  }

  // ---------- סבב ----------
  async begin(m, manual = false) {
    const now = this.clock(), again = await this.get('recheck', []), last = m.last || {};
    m.nextAt = now + LIMITS.every; await this.s.put('meta', m);
    if (again.length && !manual) {
      const id = again.shift(), b = (await this.live()).find(x => x.id === id); await this.s.put('recheck', again);
      if (b) return this.start({ kind: 'recheck', phase: 'critic1', topic: b.category, startedAt: now, items: [{ id: b.id, title: b.title, provider: b.provider, summary: b.summary, eligibility: b.eligibility, how_to_claim: b.how_to_claim, valid_until: b.valid_until, source_url: b.source_url, quotes: [b.source_quote], audience: [], passes: [] }] });
    }
    const retry = await this.get('retry', []);
    if (retry.length) {
      const [{ topic, title, url }, ...rest] = retry; await this.s.put('retry', rest);
      return this.start({ kind: 'search', phase: 'scout', topic, startedAt: now, items: [], found: 0, check: [{ title, url }] });
    }
    const topic = [...R.TOPICS].sort((a, b) => (last[a] || 0) - (last[b] || 0))[0];
    m.last = { ...last, [topic]: now }; await this.s.put('meta', m);
    return this.start({ kind: 'search', phase: 'scout', topic, startedAt: now, items: [], found: 0 });
  }
  async kotama(path, body) {
    const e = this.env;
    if (!/^[a-z0-9-]+$/.test(e.KOTAMA_SLUG || '') || !e.KOTAMA_RUNTIME_KEY) throw new Error('not_configured');
    const r = await this.fetchImpl(`https://${e.KOTAMA_SLUG}.kotama.run/api/v1/prod/${path}`, { method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(45000),
      headers: { 'X-API-Key': e.KOTAMA_RUNTIME_KEY, 'X-Kotama-Auth': 'api_key', ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (!r.ok) throw new Error('http_' + r.status);
    return r.json();
  }
  async start(job) {
    const now = this.clock(), day = iso(now).slice(0, 10), c = await this.get('count', {}), n = c.day === day ? c.n : 0;
    if (n >= LIMITS.runsDay) return this.finish(job, 'daily_limit');
    // סופרים לפני ההפעלה, כדי שגם תקלה לא תעבור את התקרה
    await this.s.put('count', { day, n: n + 1, manual: c.day === day ? c.manual || 0 : 0 });
    const today = iso(now).slice(0, 10), scout = job.phase === 'scout';
    const live = scout ? await this.live() : [];
    const prompt = scout ? JSON.stringify({ category: job.topic, today, existing: [], ...(job.check ? { check: job.check } : {}), already_on_site_do_not_return: live.filter(b => b.category === R.CATEGORY[job.topic]).map(b => `${b.provider}: ${b.title}`).slice(0, 40) })
      : R.criticPrompt(job.items, today);
    try {
      const r = await this.kotama(`agents/${encodeURIComponent(scout ? this.env.KOTAMA_SCOUT_AGENT : this.env.KOTAMA_CRITIC_AGENT)}/run/start`, { user_prompt: prompt, timeout: 900 });
      if (!r.rid) throw new Error('no_rid');
      job.rid = String(r.rid); job.runAt = now; job.errors = 0; await this.s.put('job', job);
    } catch (e) { await this.finish(job, e.message === 'http_404' ? 'agent_missing' : short(e.message, 40)); }
  }
  async advance(job) {
    const id = encodeURIComponent(job.rid), old = this.clock() - job.runAt > LIMITS.runMax; let run;
    try {
      const st = await this.kotama(`runs/${id}/status`);
      if (!ENDED.has(st.status)) { if (!old) return; try { await this.kotama(`runs/${id}/cancel`, {}); } catch {} return this.finish(job, 'too_long'); }
      run = st.status === 'completed' ? await this.kotama(`runs/${id}`) : null;
    } catch (e) { job.errors = (job.errors || 0) + 1; if (old || job.errors >= 5) return this.finish(job, short(e.message, 40)); return this.s.put('job', job); }
    const { answer, pages } = R.readRun(run), scout = job.phase === 'scout', list = scout ? answer?.benefits : answer?.reviews;
    // לפעמים המודל מחזיר תשובה ריקה. מנסים כל שלב פעם אחת נוספת
    if (!Array.isArray(list)) { if (job.retried === job.phase) return this.finish(job, 'empty_answer'); job.retried = job.phase; return this.start(job); }
    return scout ? this.scouted(job, list) : this.reviewed(job, list, pages);
  }
  async scouted(job, list) {
    const now = this.clock(), live = await this.live(), wait = await this.list('pending:'), known = [...live, ...wait.map(p => p.item)], ids = new Set([...this.base, ...known].map(b => b.id)), urls = new Set(known.map(b => R.key(b.source_url)));
    const items = [];
    for (const raw of list.slice(0, 8)) {
      const b = R.cleanItem(raw, job.topic); if (!b || !['new', 'same', 'changed'].includes(b.status)) continue;
      const k = R.key(b.source_url), seen = await this.get('seen:' + k.slice(0, 400), null);
      if (urls.has(k) || (seen && now - seen.at < LIMITS.remember)) continue;
      while (ids.has(b.id)) b.id += '_2';
      ids.add(b.id); urls.add(k); items.push({ ...b, passes: [] });
    }
    job.found = items.length; job.items = items;
    if (!items.length) return this.finish(job);
    job.phase = 'critic1'; return this.start(job);
  }
  async reviewed(job, list, pages) {
    const today = iso(this.clock()).slice(0, 10), keep = [];
    for (const b of job.items) {
      const r = list.find(x => x?.id === b.id), why = R.judge(b, r, pages, today);
      const quote = (Array.isArray(r?.quotes) ? r.quotes : []).find(q => typeof q === 'string' && /מילואי|reserv/i.test(q));
      b.passes.push({ rid: job.rid, why: why.slice(0, 8).map(w => short(w, 320)), active: r?.checks?.active || null, reason: short(r?.reason, 300), quote: quote ? short(quote, 300) : null, until: R.isDate(r?.valid_until_in_source) ? r.valid_until_in_source : null });
      if (why.length && job.kind === 'search') await this.reject(b, why); else keep.push(b);
    }
    job.items = keep;
    if (job.phase === 'critic1' && keep.length) { job.phase = 'critic2'; return this.start(job); }
    if (job.kind === 'recheck') for (const b of keep) await this.rechecked(b);
    else for (const b of keep) if (new Set(b.passes.map(p => p.rid)).size === 2) { await this.s.put('pending:' + b.id, { item: b, at: iso(this.clock()) }); await this.seen(b, 'pending'); }
    return this.finish(job, null, job.kind === 'search' ? keep.length : 0);
  }
  async seen(b, state) { await this.s.put('seen:' + R.key(b.source_url).slice(0, 400), { at: this.clock(), state }); }
  async reject(b, why) {
    await this.seen(b, 'rejected'); const l = await this.get('rejected', []);
    await this.s.put('rejected', [{ title: b.title, provider: b.provider, topic: b.topic, url: b.source_url, why: why.slice(0, 3).map(w => short(w, 300)), at: iso(this.clock()) }, ...l].slice(0, 30));
  }
  // הטבה שכבר באתר: מסתירים רק כששני סבבים נפרדים אמרו שהיא לא פעילה. כל ספק אחר מגיע לאדם
  async rechecked(b) {
    const p = await this.get('page:' + b.id, {});
    if (b.passes.every(x => !x.why.length)) { await this.s.put('page:' + b.id, { ...p, state: 'ok', miss: 0, quote: b.passes[1].quote || p.quote }); return this.s.delete('attention:' + b.id); }
    const ended = b.passes.length === 2 && b.passes.every(x => x.active === 'fail');
    await this.flag(b, ended ? 'שני סבבי בדיקה אמרו שההטבה כבר לא פעילה' : 'הדף השתנה, ולא ברור אם התנאים אותו דבר', b.passes.flatMap(x => x.why).slice(0, 4), ended);
  }
  async flag(b, reason, why, hide) {
    const a = { id: b.id, title: b.title, provider: b.provider, url: b.source_url, reason, why, hidden: hide, at: iso(this.clock()) };
    await this.s.put('attention:' + b.id, a); if (hide) await this.s.put('hidden:' + b.id, b.id);
  }
  async finish(job, error = null, passed = 0) {
    await this.s.delete('job');
    const m = await this.get('meta', {}), log = await this.get('log', []);
    m.error = error; await this.s.put('meta', m);
    await this.s.put('log', [{ at: iso(this.clock()), kind: job.kind, topic: job.topic, found: job.found || 0, passed, error }, ...log].slice(0, 60));
    if (error) console.warn('desk', job.phase, error);
  }

  // ---------- בדיקה יומית של דף אחד בכל פעם, בלי AI ----------
  async checkPage() {
    const now = this.clock(), pages = await this.s.list({ prefix: 'page:' }), at = b => pages.get('page:' + b.id)?.at || 0;
    const b = (await this.live()).sort((x, y) => at(x) - at(y))[0]; if (!b || now - at(b) < LIMITS.pageEvery) return;
    const p = { ...(pages.get('page:' + b.id) || {}) }, first = !p.at; p.at = now; let state = 'unreadable';
    try {
      const r = await this.fetchImpl(b.source_url, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; BenefitsReader/1.0)', accept: 'text/html' } });
      if (r.status === 404 || r.status === 410) state = 'gone';
      else if (r.ok && /html/i.test(r.headers.get('content-type') || '')) { const h = await r.text(); if (h.length < 6e6) state = R.quoteIn(p.quote || b.source_quote, h) ? 'ok' : 'missing'; }
    } catch {}
    // אתר שמעולם לא הצלחנו לקרוא נשאר לבדיקה של אדם, ולא נחשב שינוי
    if (state === 'ok') { p.seen = true; p.miss = 0; } else if (state === 'gone' || (state === 'missing' && p.seen)) p.miss = (p.miss || 0) + 1;
    p.state = state === 'missing' && !p.seen ? 'unreadable' : state; await this.s.put('page:' + b.id, p);
    if (p.miss !== 2) return;
    if (state === 'gone') return this.flag(b, 'הדף של ההטבה הוסר מהאתר של הגוף', [], true);
    const q = await this.get('recheck', []); if (!q.includes(b.id)) await this.s.put('recheck', [...q, b.id]);
  }

  // ---------- מה רואים ----------
  async live() {
    const today = iso(this.clock()).slice(0, 10), hidden = new Set(await this.list('hidden:')), mine = await this.list('item:');
    return [...this.base.filter(b => b.status === 'approved'), ...mine].filter(b => b.source_url && !hidden.has(b.id) && (!b.valid_until || b.valid_until >= today));
  }
  async view() {
    const now = this.clock(), m = await this.get('meta', {}), log = await this.get('log', []), job = await this.get('job', null), hidden = await this.list('hidden:'), entries = [...await this.s.list({ prefix: 'page:' })], pages = entries.map(e => e[1]), live = await this.live();
    const liveIds = new Set(live.map(b => b.id)), day = entries.filter(([k, p]) => liveIds.has(k.slice(5)) && p.state === 'ok' && now - p.at < 2 * LIMITS.pageEvery).length;
    return { ok: true, items: await this.list('item:'), hidden, desk: { working: job ? { kind: job.kind, phase: job.phase, topic: job.topic } : null, paused: !!m.paused, next_at: m.nextAt ? iso(m.nextAt) : null,
      page_at: pages.length ? iso(Math.max(...pages.map(p => p.at))) : null, pages_ok: day, live: live.length, waiting: (await this.s.list({ prefix: 'pending:' })).size,
      log: log.filter(l => !l.error).slice(0, 6).map(({ at, kind, topic, found, passed }) => ({ at, kind, topic, found, passed })) } };
  }
  async admin({ action, id, category }) {
    const p = id ? await this.get('pending:' + id, null) : null, m = await this.get('meta', {}), today = iso(this.clock()).slice(0, 10);
    if (action === 'approve') {
      if (!p) return { ok: false, code: 'not_found' };
      if (!R.SITE_CATEGORIES.includes(category)) return { ok: false, code: 'category' };
      const b = R.publish(p.item, p.item.passes, category, today);
      if (b.valid_until && b.valid_until < today) return { ok: false, code: 'expired' };
      await this.s.put('item:' + id, b); await this.s.delete('pending:' + id); await this.seen(p.item, 'approved');
    } else if (action === 'reject') { if (!p) return { ok: false, code: 'not_found' }; await this.s.delete('pending:' + id); await this.reject(p.item, ['נדחתה על ידי אדם']); }
    else if (action === 'retry') {
      // הסייר מקבל את הקישור כרמז, ואז שוב שני סבבים של המבקר
      const l = await this.get('rejected', []), x = l.find(r => r.url === id), q = await this.get('retry', []); if (!x) return { ok: false, code: 'not_found' };
      const topic = x.topic || [...R.TOPICS].sort((a, b) => (m.last?.[b] || 0) - (m.last?.[a] || 0))[0];
      await this.s.put('retry', [...q, { topic, title: x.title, url: x.url }].slice(-10)); await this.s.put('rejected', l.filter(r => r !== x)); await this.s.delete('seen:' + R.key(x.url).slice(0, 400));
    } else if (action === 'hide') { const b = (await this.live()).find(x => x.id === id); if (!b) return { ok: false, code: 'not_found' }; await this.flag(b, 'הוסתרה על ידי אדם', [], true); }
    else if (action === 'restore') { await this.s.delete('hidden:' + id); await this.s.delete('attention:' + id); const g = await this.get('page:' + id, null); if (g) await this.s.put('page:' + id, { ...g, miss: 0, seen: false }); }
    else if (action === 'pause' || action === 'resume') { m.paused = action === 'pause'; await this.s.put('meta', m); }
    else if (action === 'run') {
      const day = today, c = await this.get('count', {}), used = c.day === day ? c.manual || 0 : 0;
      if (await this.get('job', null)) return { ok: false, code: 'working' };
      if (used >= LIMITS.manualDay) return { ok: false, code: 'daily_limit' };
      await this.s.put('count', { day, n: c.day === day ? c.n : 0, manual: used + 1 }); await this.begin(m, true);
      if (await this.get('job', null)) await this.s.setAlarm(this.clock() + LIMITS.poll);
    } else if (action !== 'list') return { ok: false, code: 'action' };
    const v = await this.view(), pages = await this.s.list({ prefix: 'page:' }), live = await this.live(), c = await this.get('count', {});
    const error = (await this.get('meta', {})).error || null;
    return { ...v, error, runs_today: c.day === today ? c.n : 0, runs_max: LIMITS.runsDay, categories: R.SITE_CATEGORIES,
      pending: (await this.list('pending:')).slice(0, LIMITS.pending).map(({ item: b, at }) => ({ ...b, at, category: R.CATEGORY[b.topic], same_provider: live.filter(x => R.hostOf(x.source_url) === R.hostOf(b.source_url)).map(x => x.title) })),
      attention: await this.list('attention:'), retry: (await this.get('retry', [])).map(r => r.title), rejected: await this.get('rejected', []),
      by_hand: live.filter(b => pages.get('page:' + b.id)?.state === 'unreadable').map(b => ({ id: b.id, title: b.title, url: b.source_url, checked_at: b.checked_at })) };
  }
}
