import http from 'http'; import fs from 'fs'; import path from 'path';
const roots = { '/three/': '/home/user/FM1975/node_modules/three/', '/up/': '/mnt/user-data/uploads/', '/rt/': '/tmp/rt/', '/repo/': '/home/user/FM1975/' };
http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  for (const [k, v] of Object.entries(roots)) if (u.startsWith(k)) { const f = path.join(v, u.slice(k.length)); if (fs.existsSync(f)) { r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); return fs.createReadStream(f).pipe(r); } }
  r.writeHead(404); r.end();
}).listen(8765);
