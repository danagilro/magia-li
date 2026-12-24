const h=require('http'),f=require('fs'),p=require('path');const R=p.resolve(process.argv[2]);
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
h.createServer((q,s)=>{const path=decodeURIComponent(q.url.split('?')[0]);
if(q.method==='POST'){const m=/^\/save\/([a-z0-9-]+)$/.exec(path);if(!m||!/^http:\/\/127\.0\.0\.1:8124$/.test(q.headers.origin||''))return s.writeHead(403).end();const c=[];q.on('data',d=>c.push(d));return q.on('end',()=>{f.mkdirSync(p.join(R,'ui/icons'),{recursive:true});f.writeFileSync(p.join(R,'ui/icons',m[1]+'.webp'),Buffer.concat(c));s.writeHead(200).end('ok')})}
let u=p.join(R,path);if(!u.startsWith(R))return s.writeHead(403).end();if(path.endsWith('/'))u=p.join(u,'index.html');if(path==='/_icons.html')u=p.join(__dirname,'icons.html');
f.readFile(u,(e,d)=>e?s.writeHead(404).end():s.writeHead(200,{'content-type':T[p.extname(u)]||'text/plain','cache-control':'no-store'}).end(d))}).listen(8124,'127.0.0.1');
