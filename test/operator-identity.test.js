const {test}=require('node:test');
const assert=require('node:assert/strict');
const api=require('../dist/cjs');
const {runGraph}=require('../dist/cjs/testing');
const {namedOperators}=require('./operator-identity-fixture.cjs');
const {z}=require('zod');
const number=api.contract('identity-test-number@1',z.number());
const factories=[
 id=>api.broadcast(number,['a','b'],id),
 id=>api.filter(number,()=>true,id),
 id=>api.merge(number,['a','b'],id),
 id=>api.joinByKey({a:number,b:number},{outputId:'identity-test-join@1',identity:id}),
];
test('operator identity captures exact metadata and preserves default descriptors',()=>{
 for(const [i,make]of factories.entries()){
  const expected=['broadcast','filter','merge','join-by-key'][i];
  const original=make(undefined);assert.equal(original.id,expected);assert.equal(original.version,1);
  const identity={id:'distinct-'+i,version:3},component=make(identity);identity.id='edited';identity.version=9;
  const descriptor=api.describeRegistry({['distinct-'+i+'@3']:component}).components[0];
  assert.equal(descriptor.id,'distinct-'+i);assert.equal(descriptor.version,3);
  assert.deepEqual({...descriptor,id:expected,version:1},api.describeRegistry({[expected+'@1']:original}).components[0]);
 }
});
test('operator identity rejects malformed data, missing/extra fields and invalid metadata',()=>{
 for(const make of factories)for(const bad of [null,[],{},'alias',{id:'x'},{version:1},{id:'x',version:1,extra:true},{id:'',version:1},{id:'x'.repeat(129),version:1},{id:'x',version:0},{id:'x',version:1.5},{get id(){throw Error('GETTER');},version:1}])assert.throws(()=>make(bad),{code:'INVALID_ARGUMENT'});
});
test('distinct named forks, predicates, merges and joins execute together with actual lineage',async()=>{
 const f=namedOperators(api),compiled=api.compileGraph(f.graph,f.registry);assert.equal(compiled.ok,true,JSON.stringify(compiled));
 assert.equal(api.describeRegistry(f.registry).components.length,9);
 for(const n of [2,-1]){
  const root=api.packet(n,{jobId:'named-'+n,key:'root'});
  const result=await runGraph(compiled.graph,{inputs:{in:[root]},timeoutMs:2000});
  assert.equal(result.terminal.status,'completed');assert.equal(result.outputs.out.length,1);
  const output=result.outputs.out[0];assert.deepEqual(output.value,{left:{left:n,right:n},right:{left:n,right:n}});
  assert.equal(output.parentPacketIds.length,2);assert.equal(output.jobId,root.jobId);assert.equal(output.key,root.key);
 }
});
