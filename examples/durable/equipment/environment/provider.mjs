import { createServer } from 'node:http';
import { writeFileSync } from 'node:fs';
import { load } from './custody.mjs';
const m = load(process.argv[2]);
// T0 reserves only a health/lifecycle service. No equipment effect API exists yet.
const server = createServer((request, response) => {
  response.setHeader('content-type', 'application/json');
  if (request.url === '/health' && request.method === 'GET') {
    response.end(JSON.stringify({ owner: m.id, kind: 't0-health-only', effects: 0 }));
  } else if (request.url === '/stop' && request.method === 'POST' && request.headers['x-owner'] === m.id) {
    response.end(JSON.stringify({ stopped: true }));
    server.close(() => process.exit(0));
    server.closeIdleConnections();
  } else response.writeHead(404).end('{}');
});
server.listen(0, '127.0.0.1', () => {
  writeFileSync(m.resources + '/provider.json', JSON.stringify({ owner: m.id, pid: process.pid,
    url: 'http://127.0.0.1:' + server.address().port }), { flag: 'wx', mode: 0o600 });
});
