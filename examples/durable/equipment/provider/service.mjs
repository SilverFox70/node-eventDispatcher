import http from 'node:http';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { payload, id } from '../registry/contracts.mjs';
import { canonical } from '../adoption/issues.mjs';
/** Local owned provider. Its journal survives worker/provider restarts; dedupe is not a resend policy. */
export async function startProvider({ journal, token, disconnectFirstEffect = false, redirectRequestNumber = 0, redirectStatus = 307 }) {
    if (typeof token !== 'string' || token.length < 16 || !journal.startsWith('/'))
        throw Error('INVALID_PROVIDER_CONFIGURATION');
    if (!Number.isInteger(redirectRequestNumber) || redirectRequestNumber < 0 || redirectRequestNumber > 100 || ![307, 308].includes(redirectStatus))
        throw Error('INVALID_PROVIDER_CONFIGURATION');
    let requestNumber = 0;
    let disconnect = disconnectFirstEffect;
    const events = fs.existsSync(journal) ? fs.readFileSync(journal, 'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)) : [];
    const append = event => { const fd = fs.openSync(journal, 'a', 0o600); try {
        fs.writeSync(fd, JSON.stringify(event) + '\n');
        fs.fsyncSync(fd);
    }
    finally {
        fs.closeSync(fd);
    } events.push(event); };
    const effects = () => events.filter(e => e.kind === 'effect');
    const server = http.createServer(async (req, res) => {
        const reply = (status, value) => { res.writeHead(status, {
            'content-type': 'application/json'
        }); res.end(JSON.stringify(value)); };
        if (req.headers.authorization !== 'Bearer ' + token)
            return reply(403, {
                code: 'FORBIDDEN'
            });
        if (req.method === 'GET' && req.url.startsWith('/evidence/')) {
            let key;
            try {
                key = decodeURIComponent(req.url.slice('/evidence/'.length));
            }
            catch {
                return reply(400, {
                    code: 'INVALID_REQUEST'
                });
            }
            const effect = effects().find(e => e.payload.businessKey === key);
            return effect ? reply(200, {
                payload: effect.payload, value: effect.value
            }) : reply(404, {
                code: 'ABSENT'
            });
        }
        if (req.method !== 'POST' || req.url !== '/dispatch')
            return reply(404, {
                code: 'NOT_FOUND'
            });
        try {
            let bytes = 0, text = '';
            for await (const chunk of req) {
                bytes += chunk.length;
                if (bytes > 8192)
                    return reply(413, {
                        code: 'INVALID_REQUEST'
                    });
                text += chunk;
            }
            const parsed = payload.safeParse(JSON.parse(text));
            if (!parsed.success || !['workspaceId', 'requestId', 'businessKey'].every(key => id.safeParse(parsed.data[key]).success))
                return reply(400, {
                    code: 'INVALID_REQUEST'
                });
            const input = parsed.data;
            append({
                kind: 'request', payload: input
            });
            const old = effects().find(e => e.payload.workspaceId === input.workspaceId && e.payload.businessKey === input.businessKey);
            if (old && canonical(old.payload) !== canonical(input))
                return reply(409, {
                    code: 'INPUT_CONFLICT'
                });
            const value = old?.value ?? {
                accepted: true, workspaceId: input.workspaceId, requestId: input.requestId, revision: input.revision, businessKey: input.businessKey, receiptId: randomUUID()
            };
            if (!old)
                append({
                    kind: 'effect', payload: input, value
                });
            // Private constructor fault only; request/bundle JSON cannot select it.
            if (++requestNumber === redirectRequestNumber) {
                res.writeHead(redirectStatus, { location: '/dispatch' });
                res.end();
                return;
            }
            if (disconnect) {
                disconnect = false;
                req.socket.destroy();
                return;
            }
            reply(200, value);
        }
        catch {
            reply(400, {
                code: 'INVALID_REQUEST'
            });
        }
    });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    return {
        origin: 'http://127.0.0.1:' + server.address().port, observations: () => structuredClone(events), stop: () => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()))
    };
}
