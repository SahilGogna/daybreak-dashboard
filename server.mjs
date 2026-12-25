// Optional localhost server. The app also works by opening index.html directly.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const port = Number(process.env.PORT || 4173);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.woff2': 'font/woff2'
};
const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  const name = path === '/' ? 'index.html' : path.substring(1);
  const type = types[extname(name)];
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
  if (!type || !/^(index\.html|(?:src|assets|assets\/fonts)\/[\w-]+\.\w+)$/.test(name)) {
    return res.writeHead(404).end();
  }
  try {
    const body = await readFile(new URL(name, import.meta.url));
    res.writeHead(200, {
      'Content-Type': type, 'Content-Length': body.length, 'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer'
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404).end();
  }
});
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Port in use. Set PORT to a free port and try again.' : error.message);
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => console.log('Daybreak is running at http://127.0.0.1:' + port));
