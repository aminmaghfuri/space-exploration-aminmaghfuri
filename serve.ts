// STARFALL DRIFT — a tiny static server for local play-testing.
// One job: serve game/ on http://localhost:8080, nothing else.

import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('./game', import.meta.url)));
const args = process.argv.slice(2);
const portIndex = args.indexOf('--port');
const port = portIndex >= 0 && Number.isInteger(Number(args[portIndex + 1]))
  ? Number(args[portIndex + 1])
  : 8080;

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const path = resolve(join(root, normalize(urlPath)));
  if (path !== root && !path.startsWith(root + sep)) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }
  let file = path;
  try {
    if (statSync(file).isDirectory()) file = join(file, 'index.html');
    const stream = createReadStream(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    stream.pipe(res);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
}).listen(port, () => console.log(`Starfall Drift at http://localhost:${port}/`));
