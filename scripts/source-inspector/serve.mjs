import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { URL, pathToFileURL } from 'node:url';

export function createInspectorServer(root) {
  const files = new Map([
    ['/', ['index.html', 'text/html']], ['/app.js', ['app.js', 'text/javascript']],
    ['/style.css', ['style.css', 'text/css']], ['/graphs.json', ['graphs.json', 'application/json']],
  ]);
  return http.createServer((request, response) => {
    const file = files.get(new URL(request.url, 'http://localhost').pathname);
    if (request.method !== 'GET' || !file) { response.writeHead(404).end(); return; }
    fs.readFile(path.join(root, file[0]), (error, body) => {
      if (error) { response.writeHead(404).end(); return; }
      response.writeHead(200, { 'content-type': file[1], 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
      response.end(body);
    });
  });
}

export function serveInspector({ root, port = 54546 }) {
  const server = createInspectorServer(path.resolve(root));
  server.listen(port, '127.0.0.1', () => console.info('Source inspector: http://127.0.0.1:' + server.address().port));
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const index = process.argv.indexOf('--dir'), port = process.argv.indexOf('--port');
  if (index < 0 || !process.argv[index + 1]) throw new Error('Pass --dir containing a built source inspector');
  serveInspector({ root: process.argv[index + 1], port: port < 0 ? 54546 : Number(process.argv[port + 1]) });
}
