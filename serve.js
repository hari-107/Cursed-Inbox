// Minimal static server for local Gmail mode (Google sign-in does not work from file://).
// Usage: node serve.js   then open http://localhost:3666
// Another port: PowerShell  $env:PORT=4000; node serve.js   |   bash  PORT=4000 node serve.js
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3666;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};

http.createServer((req, res) => {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
  if (rel === '/') rel = '/index.html';
  const file = path.join(ROOT, path.normalize(rel));
  if (!file.startsWith(ROOT + path.sep) || rel.includes('/.')) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
})
  .on('error', (err) => {
    if (err.code === 'EADDRINUSE' || err.code === 'EACCES') {
      console.error(`Port ${PORT} is already in use or blocked by another program.`);
      console.error('Pick another port, for example:');
      console.error('  PowerShell:  $env:PORT=4000; node serve.js');
      console.error('  bash:        PORT=4000 node serve.js');
      console.error(`Then add http://localhost:<port> to "Authorized JavaScript origins" in Google Cloud.`);
    } else {
      console.error(err.message);
    }
    process.exit(1);
  })
  .listen(PORT, '127.0.0.1', () => console.log(`Cursed Inbox at http://localhost:${PORT}`));
