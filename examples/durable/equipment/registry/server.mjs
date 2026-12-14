import { assertInstalledGeneration } from './installation.mjs';
import { fileURLToPath } from 'node:url';
import { describeRegistry } from 'event-driven-design';
import { prepareDurableProfile, resumeDurableProfile } from 'event-driven-design-durable';
import { assemble } from '../adoption/assemble.mjs';
import { validateIndex, verifySources } from '../adoption/index.mjs';
import { canonical, digest, freeze } from '../adoption/issues.mjs';
import { definition, sourceManifest } from './definition.mjs';
import { fixtures } from './fixtures.mjs';
export async function prepareRuntime(snapshot, service) {
    try {
        const index = validateIndex(snapshot.index), expected = definition();
        assertInstalledGeneration(index.descriptorDigest);
        for (const key of Object.keys(expected))
            if (canonical(index[key]) !== canonical(expected[key]))
                throw Error();
        if (canonical(index.fixtures) !== canonical(fixtures) || canonical(index.sourceUnits.map(u => ({
            id: u.id, files: u.files.map(f => f.path)
        })).sort((a, b) => a.id.localeCompare(b.id))) !== canonical(sourceManifest.map(u => ({
            ...u, files: [...u.files].sort()
        })).sort((a, b) => a.id.localeCompare(b.id))))
            throw Error();
        await verifySources(index, fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, ''));
        const data = assemble(snapshot.bundle, index);
        if (data.semanticBundleDigest !== snapshot.semanticBundleDigest)
            throw Error();
        const { graphRegistry } = await import('../graph/runtime.mjs');
        const { externalAdapter } = await import('../provider/adapter.mjs');
        await verifySources(index, fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, ''));
        const live = graphRegistry(data.bundle.rules.parameters);
        if (canonical(describeRegistry(live.registry)) !== canonical(index.catalog))
            throw Error();
        const external = data.adapters.find(a => a.execution === 'external');
        const executable = externalAdapter({
            ...service, implementationDigest: external.binding.adapterImplementationDigest, contracts: live.contracts, parameters: data.bundle.rules.parameters
        });
        const options = {
            graph: data.bundle.graph, registry: live.registry, adapters: data.adapters, externalAdapters: {
                [external.component]: executable
            }, identity: {
                bindings: data.bindings, runtimeVersion: 'equipment-native-v1', policyVersion: data.bundle.rules.policyId, serviceProfileDigest: digest({
                    descriptorDigest: index.descriptorDigest, origin: service.origin
                })
            }
        };
        const profile = prepareDurableProfile(options);
        return freeze({
            profile, index, adapters:data.adapters, readEvidence: binding => executable.readEvidence(binding), snapshot: data.bundle, semanticBundleDigest: data.semanticBundleDigest, policyId: data.bundle.rules.policyId, resume: pin => resumeDurableProfile(pin, options)
        });
    }
    catch {
        throw Object.assign(Error('VERSION_UNAVAILABLE'), {
            code: 'VERSION_UNAVAILABLE'
        });
    }
}
