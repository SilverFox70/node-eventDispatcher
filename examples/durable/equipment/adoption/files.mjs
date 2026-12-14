import fs from 'node:fs/promises';
import { constants } from 'node:fs';
import { isAbsolute, resolve, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { hash, refuse } from './issues.mjs';
const same = (a, b) => a.dev === b.dev && a.ino === b.ino && a.size === b.size && a.mtimeMs === b.mtimeMs && a.ctimeMs === b.ctimeMs;
export async function directory(path) {
    if (typeof path !== 'string' || !isAbsolute(path) || resolve(path) !== path)
        refuse('UNSAFE_PATH');
    let handle;
    try {
        if (await fs.realpath(path) !== path)
            refuse('UNSAFE_PATH');
        handle = await fs.open(path, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW);
        const stat = await handle.stat();
        return {
            path, handle, stat, files: new Map()
        };
    }
    catch (error) {
        await handle?.close();
        if (error.code === 'UNSAFE_PATH')
            throw error;
        refuse(['ELOOP', 'ENOTDIR'].includes(error.code) ? 'UNSAFE_PATH' : 'IO_UNAVAILABLE');
    }
}
async function current(root) {
    const stat = await fs.lstat(root.path);
    if (stat.isSymbolicLink() || stat.dev !== root.stat.dev || stat.ino !== root.stat.ino)
        refuse('INPUT_CHANGED');
}
export async function readFile(root, name, limit = 256 * 1024) {
    if (!/^[A-Za-z0-9._-]+$/.test(name) || name === '.' || name === '..')
        refuse('UNSAFE_PATH', name);
    let handle;
    try {
        await current(root);
        handle = await fs.open(join(root.path, name), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
        await current(root);
        const stat = await handle.stat();
        if (!stat.isFile())
            refuse('UNSAFE_PATH', name);
        if (stat.size > limit)
            refuse('INPUT_TOO_LARGE', name);
        const bytes = Buffer.alloc(stat.size + 1);
        let bytesRead = 0;
        while (bytesRead < bytes.length) {
            const chunk = await handle.read(bytes, bytesRead, bytes.length - bytesRead, bytesRead);
            if (!chunk.bytesRead)
                break;
            bytesRead += chunk.bytesRead;
        }
        if (!same(stat, await handle.stat()) || bytesRead !== stat.size)
            refuse('INPUT_CHANGED', name);
        const data = bytes.subarray(0, bytesRead);
        root.files.set(name, {
            stat, hash: hash(data)
        });
        return data;
    }
    catch (error) {
        if (error.file !== undefined)
            throw error;
        refuse(error.code === 'ELOOP' ? 'UNSAFE_PATH' : 'IO_UNAVAILABLE', name);
    }
    finally {
        await handle?.close();
    }
}
export async function verify(root) {
    await current(root);
    for (const [name, before] of [...root.files]) {
        let data;
        try {
            data = await readFile(root, name, Math.max(before.stat.size, 1));
        }
        catch {
            refuse('INPUT_CHANGED', name);
        }
        const after = root.files.get(name);
        if (!same(before.stat, after.stat) || hash(data) !== before.hash)
            refuse('INPUT_CHANGED', name);
    }
}
export async function writeReport(root, text) {
    const path = join(root.path, 'alignment.md'), temp = join(root.path, '.alignment-' + randomUUID());
    try {
        try {
            if (!(await fs.lstat(path)).isFile())
                refuse('UNSAFE_PATH', 'alignment.md');
        }
        catch (error) {
            if (error.code !== 'ENOENT')
                throw error;
        }
        await verify(root);
        const handle = await fs.open(temp, 'wx', 0o600);
        try {
            await handle.writeFile(text);
            await handle.sync();
        }
        finally {
            await handle.close();
        }
        await verify(root);
        await fs.rename(temp, path);
    }
    catch (error) {
        await fs.rm(temp, {
            force: true
        });
        if (error.code === 'INPUT_CHANGED' || error.code === 'UNSAFE_PATH')
            throw error;
        refuse('IO_UNAVAILABLE', 'alignment.md');
    }
}
