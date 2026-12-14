import { canonical,digest } from '../adoption/issues.mjs';
/** Capture passive node attribution in the same transaction as its admission, never handler source. */
export function captureDefinition(runtime,revisionId) {
  const pin=runtime.profile.pin;
  const body={format:'nodeflow.equipment-definition',version:1,descriptorDigest:runtime.index.descriptorDigest,
    graphDigest:digest(runtime.snapshot.graph),semanticBundleDigest:runtime.semanticBundleDigest,
    origin:{revisionId,profileVersion:pin.version,executionDigest:pin.executionDigest,adapterDigest:pin.adapterDigest,effectDigest:pin.effectDigest??null},
    nodes:runtime.snapshot.graph.nodes.map(node=>{
      const declaration=runtime.index.components.find(c=>c.component===node.component),adapter=runtime.adapters.find(a=>a.component===node.component);
      return {nodeId:node.id,component:node.component,execution:declaration.execution==='external'?'external':declaration.operator??'pure',
        purpose:runtime.index.catalog.components.find(c=>c.id+'@'+c.version===node.component).title,
        source:{status:'exact',component:node.component,implementationDigest:adapter.implementationDigest,referenceId:declaration.sourceUnitId}};
    })};
  return {...body,manifestDigest:digest(body)};
}
export function savedDefinition(admitted){
  const saved=admitted.source_manifest;
  if(!saved||saved.format!=='nodeflow.equipment-definition'||saved.version!==1)return null;
  const {manifestDigest,...body}=saved;
  if(digest(body)!==manifestDigest||saved.descriptorDigest!==admitted.bundle.manifest.registry.descriptorDigest||saved.graphDigest!==digest(admitted.bundle.graph)||saved.semanticBundleDigest!==admitted.semantic_digest||!Array.isArray(saved.nodes))return null;
  return saved;
}
export function sameOrigin(saved,origin){return canonical(saved)===canonical(origin);}
