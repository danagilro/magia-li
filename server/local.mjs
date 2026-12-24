// הרצה מקומית לבדיקות: node server/local.mjs --mock
// במצב mock אין קריאה ל-Kotama. התשובה היא test-forms/mock-output.json
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { handle } from './handler.mjs';
const mock = process.argv.includes('--mock');
const env = mock ? { KOTAMA_SLUG: 'mock', KOTAMA_RUNTIME_KEY: 'mock', KOTAMA_AGENT: 'mock' } : { ...process.env };
env.ALLOWED_ORIGINS ||= 'http://127.0.0.1:8123,http://localhost:8123';
const fetchImpl = mock ? async () => Response.json({ status: 'completed', output: readFileSync(new URL('../test-forms/mock-output.json', import.meta.url), 'utf8') }) : fetch;
http.createServer(async (q, s) => {
  try {
    const body = ['GET', 'HEAD', 'OPTIONS'].includes(q.method) ? undefined : Readable.toWeb(q);
    const r = await handle(new Request('http://127.0.0.1:8787' + q.url, { method: q.method, headers: q.headers, body, duplex: 'half' }), env, { ip: q.socket.remoteAddress, fetchImpl });
    s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { console.error(e.name); s.writeHead(500); s.end(); }
}).listen(8787, '127.0.0.1', () => console.log('http://127.0.0.1:8787' + (mock ? ' (mock)' : '')));
