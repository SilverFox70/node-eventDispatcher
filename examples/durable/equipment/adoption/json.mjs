import { refuse } from './issues.mjs';
/** Scan JSON grammar before JSON.parse so duplicate keys and unsafe numeric tokens cannot disappear. */
export function strictJson(bytes, file = '', limit = 256 * 1024) {
    if (bytes.length > limit)
        refuse('INPUT_TOO_LARGE', file);
    let text;
    try {
        text = new TextDecoder('utf-8', {
            fatal: true
        }).decode(bytes);
    }
    catch {
        refuse('INVALID_BUNDLE', file);
    }
    let pos = 0;
    const ws = () => { while (/\s/.test(text[pos] ?? '') && pos < text.length)
        pos++; };
    function string() {
        const start = pos++;
        while (pos < text.length) {
            if (text[pos] === '\\') {
                pos += 2;
                continue;
            }
            if (text[pos++] === '"')
                return JSON.parse(text.slice(start, pos));
        }
        throw Error('syntax');
    }
    function value(depth = 0) {
        if (depth > 128)
            refuse('INVALID_BUNDLE', file);
        ws();
        const token = text[pos];
        if (token === '{' || token === '[') {
            const object = token === '{', end = object ? '}' : ']', keys = new Set();
            pos++;
            ws();
            if (text[pos] === end) {
                pos++;
                return;
            }
            while (true) {
                if (object) {
                    ws();
                    if (text[pos] !== '"')
                        throw Error('syntax');
                    const key = string();
                    if (keys.has(key))
                        refuse('DUPLICATE_KEY', file);
                    keys.add(key);
                    ws();
                    if (text[pos++] !== ':')
                        throw Error('syntax');
                }
                value(depth + 1);
                ws();
                if (text[pos] === end) {
                    pos++;
                    return;
                }
                if (text[pos++] !== ',')
                    throw Error('syntax');
            }
        }
        if (token === '"') {
            string();
            return;
        }
        const match = /^(?:-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)/.exec(text.slice(pos));
        if (!match)
            throw Error('syntax');
        if (!['true', 'false', 'null'].includes(match[0])) {
            const number = Number(match[0]);
            if (!Number.isFinite(number) || (Number.isInteger(number) && !Number.isSafeInteger(number)))
                refuse('INVALID_BUNDLE', file);
        }
        pos += match[0].length;
    }
    try {
        value();
        ws();
        if (pos !== text.length)
            throw Error('syntax');
        return JSON.parse(text);
    }
    catch (error) {
        if (error.code)
            throw error;
        refuse('INVALID_BUNDLE', file);
    }
}
