import fs from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';
import { definition, sourceManifest } from './definition.mjs';
import { fixtures } from './fixtures.mjs';
import { digest, hash } from '../adoption/issues.mjs';
import { validateIndex } from '../adoption/index.mjs';
export const equipmentRoot = fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, '');
export async function buildIndex(root = equipmentRoot) {
    const sourceUnits = [];
    for (const unit of sourceManifest) {
        const files = [];
        for (const path of [...unit.files].sort()) {
            const target = join(root, path);
            if (await fs.realpath(target) !== target || !(await fs.lstat(target)).isFile())
                throw Error('UNSAFE_SOURCE');
            files.push({
                path, sha256: hash(await fs.readFile(target))
            });
        }
        sourceUnits.push({
            id: unit.id, files, codeDigest: digest({
                files
            })
        });
    }
    sourceUnits.sort((a, b) => a.id.localeCompare(b.id));
    const body = {
        ...definition(), fixtures, sourceUnits, sourceDigest: digest(sourceUnits)
    };
    const index = validateIndex({
        ...body, descriptorDigest: digest(body)
    });
    await fs.writeFile(join(root, 'registry/descriptor-index.json'), JSON.stringify(index, null, 2) + '\n');
    return index;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
    buildIndex().then(index => process.stdout.write(index.descriptorDigest + '\n')).catch(() => { process.stderr.write('INDEX_BUILD_FAILED\n'); process.exitCode = 2; });
}
