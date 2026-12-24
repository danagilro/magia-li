// הרצה מקומית לבדיקות: node server/local.mjs --mock
// במצב mock אין קריאה ל-Kotama. התשובה היא test-forms/mock-output.json
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { handle, Desk } from './handler.mjs';
const mock = process.argv.includes('--mock');
// המוקד במצב mock: זיכרון בלבד, סוכנים מדומים, והסיסמה mock-password-1
const PAGE = 'https://example.com/miluim', Q = '15% הנחה למשרתי מילואים בכל הסניפים', OK = { real: 'pass', for_reservists: 'pass', active: 'pass', terms_match: 'pass', safe: 'pass' };
const fakeKotama = async (u, o = {}) => {
  if (!u.includes('kotama.run')) return new Response('', { status: 403 });
  if (u.endsWith('/start')) return Response.json({ rid: (u.includes('scout') ? 's' : 'c') + Math.random() });
  if (u.endsWith('/status')) return Response.json({ status: 'completed' });
  return Response.json({ status: 'completed', actions: [{ output: { result: JSON.stringify({ status: 'ok', url: PAGE, text: Q }) } }], output: JSON.stringify(u.includes('/s0')
    ? { benefits: [{ id: 'mock_miluim', title: '15% הנחה (בדיקה מקומית)', provider: 'גוף לבדיקה', summary: '15% הנחה בכל הסניפים.', eligibility: 'משרתי מילואים, בהצגת תעודה.', how_to_claim: 'מציגים תעודה.', audience: ['reservist'], source_url: PAGE, quotes: [Q], status: 'new' }] }
    : { reviews: [{ id: 'mock_miluim', verdict: 'pass', checks: OK, quotes: [Q], reason: 'התנאים בדף זהים.' }] }) });
};
const mem = new Map(), storage = { get: async k => structuredClone(mem.get(k)), put: async (k, v) => { mem.set(k, structuredClone(v)); }, delete: async k => mem.delete(k), setAlarm: async () => {}, list: async ({ prefix }) => new Map([...mem].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)])) };
const env = mock ? { KOTAMA_SLUG: 'mock', KOTAMA_RUNTIME_KEY: 'mock', KOTAMA_AGENT: 'mock' } : { ...process.env };
if (mock) {
  const desk = new Desk({ storage }, { ...env, KOTAMA_SCOUT_AGENT: 'scout', KOTAMA_CRITIC_AGENT: 'critic' }, { fetchImpl: fakeKotama });
  env.DESK_ADMIN_KEY = 'mock-password-1'; env.DESK = { idFromName: x => x, get: () => ({ fetch: (u, o) => desk.fetch(new Request(u, o)) }) };
  setInterval(() => desk.alarm(), 4000);
}
env.ALLOWED_ORIGINS ||= 'http://127.0.0.1:8123,http://localhost:8123';
const fetchImpl = mock ? async () => Response.json({ status: 'completed', output: readFileSync(new URL('../test-forms/mock-output.json', import.meta.url), 'utf8') }) : fetch;
http.createServer(async (q, s) => {
  try {
    const body = ['GET', 'HEAD', 'OPTIONS'].includes(q.method) ? undefined : Readable.toWeb(q);
    const r = await handle(new Request('http://127.0.0.1:8787' + q.url, { method: q.method, headers: q.headers, body, duplex: 'half' }), env, { ip: q.socket.remoteAddress, fetchImpl });
    s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { console.error(e.name); s.writeHead(500); s.end(); }
}).listen(8787, '127.0.0.1', () => console.log('http://127.0.0.1:8787' + (mock ? ' (mock)' : '')));
