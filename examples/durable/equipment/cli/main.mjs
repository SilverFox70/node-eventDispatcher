import { pathToFileURL } from 'node:url';
import { validateAdoption } from '../adoption/loader.mjs';
/** Offline is a separate dependency path: no host/provider/SQL import. */
export async function main(args, output = process.stdout) {
    if (args.length !== 3 || args[0] !== 'validate-adoption' || args[1] !== '--directory') {
        output.write(JSON.stringify({
            ok: false, issues: [{
                    code: 'INVALID_BUNDLE'
                }]
        }) + '\n');
        return 1;
    }
    const result = await validateAdoption(args[2]);
    output.write(JSON.stringify(result.ok ? {
        ok: true, semanticBundleDigest: result.snapshot.semanticBundleDigest, descriptorDigest: result.snapshot.index.descriptorDigest
    } : result) + '\n');
    return result.exit;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
    process.exitCode = await main(process.argv.slice(2));
