import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { directory, readFile, verify, writeReport } from './files.mjs';
import { strictJson } from './json.mjs';
import { fixedFiles } from './documents.mjs';
import { validateIndex } from './index.mjs';
import { assemble } from './assemble.mjs';
import { AdoptionIssue, refuse, freeze } from './issues.mjs';
const indexDirectory = fileURLToPath(new URL('../registry', import.meta.url));
export async function readIndex() {
    let root;
    try {
        root = await directory(indexDirectory);
        const bytes = await readFile(root, 'descriptor-index.json', 4 * 1024 * 1024);
        const index = validateIndex(strictJson(bytes, 'descriptor-index.json', 4 * 1024 * 1024));
        return {
            index, root
        };
    }
    catch (error) {
        await root?.handle.close();
        if (error.code === 'IO_UNAVAILABLE') {
            try {
                await fs.access(indexDirectory + '/descriptor-index.json');
            }
            catch (e) {
                if (e.code === 'ENOENT')
                    refuse('REFERENCE_UNAVAILABLE', 'descriptor-index.json');
            }
        }
        throw error;
    }
}
function report(result) {
    const lines = ['# Adoption alignment', '', 'format: nodeflow.adoption-alignment / version 1', '', 'Level: offline structural alignment only. This report grants no runtime authority.', ''];
    if (!result.ok)
        return lines.concat('INVALID', ...result.issues.map(i => `${i.file} ${i.jsonPath}: ${i.code}`), '').join('\n');
    const { snapshot } = result;
    return lines.concat(`Bundle: ${snapshot.bundle.manifest.id} / ${snapshot.bundle.manifest.revision}`, `semanticBundleDigest: ${snapshot.semanticBundleDigest}`, `descriptorDigest: ${snapshot.index.descriptorDigest}`, '', 'Manifest/scenarios version2; rules/identities/provider version1.', 'Resource order meanings:', snapshot.bundle.identities.description, snapshot.bundle.identities.revisionAllocation, '', ...snapshot.fileHashes.map(f => `${f.file}: ${f.sha256}`), '', ...snapshot.mapping.map(r => `${r.ruleId} → ${r.component} → ${r.nodes.join(',')} → ${r.cases.join(',')}`), '', 'Limits: one external delivery; no runtime, provider truth or business confirmation proof.', '').join('\n');
}
export async function validateAdoption(path, { write = true } = {}) {
    let root, indexed, result;
    try {
        root = await directory(path);
        const names = await fs.readdir(root.path), allowed = ['manifest.json', ...Object.values(fixedFiles), 'INSTRUCTIONS.md', 'alignment.md'];
        if (names.length > 8 || names.some(n => !allowed.includes(n)))
            refuse('INVALID_BUNDLE');
        for (const name of names)
            if (!(await fs.lstat(root.path + '/' + name)).isFile())
                refuse('UNSAFE_PATH', name);
        const documents = {}, files = [['manifest', 'manifest.json'], ...Object.entries(fixedFiles)];
        let total = 0;
        for (const [key, name] of files) {
            const bytes = await readFile(root, name);
            total += bytes.length;
            if (total > 1024 * 1024)
                refuse('INPUT_TOO_LARGE', name);
            documents[key] = strictJson(bytes, name);
            if (key !== 'graph') {
                const version = ['manifest', 'scenarios'].includes(key) ? 2 : 1;
                if (documents[key]?.version !== version)
                    refuse('UNSUPPORTED_VERSION', name);
            }
        }
        indexed = await readIndex();
        const assembled = assemble(documents, indexed.index);
        await verify(root);
        await verify(indexed.root);
        result = {
            ok: true, exit: 0, issues: [], snapshot: freeze({
                ...assembled, index: indexed.index, fileHashes: [...root.files].map(([file, f]) => ({
                    file, sha256: f.hash
                }))
            })
        };
        if (write) {
            await verify(indexed.root);
            await writeReport(root, report(result));
        }
    }
    catch (error) {
        const issue = error instanceof AdoptionIssue ? error : new AdoptionIssue('IO_UNAVAILABLE');
        result = {
            ok: false, exit: issue.code === 'IO_UNAVAILABLE' ? 2 : 1, issues: [{
                    file: issue.file, jsonPath: issue.jsonPath, code: issue.code, message: issue.nativeCode ? issue.code + ': ' + issue.nativeCode : issue.code
                }]
        };
        // No stale valid output survives a validation failure when safe output remains possible.
        if (write && root && issue.code !== 'UNSAFE_PATH') {
            try {
                await writeReport({
                    ...root, files: new Map()
                }, report(result));
            }
            catch { /* Return the original sanitized failure; never claim a report was written. */ }
        }
    }
    finally {
        await root?.handle.close();
        await indexed?.root.handle.close();
    }
    return result;
}
