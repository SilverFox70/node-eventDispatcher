/** Same graph fixture accepts one public API instance (CJS, ESM or installed). */
exports.namedOperators = api => {
  const { z } = require('zod');
  const number = api.contract('identity-number@1', z.number());
  const named = id => ({ id, version: 2 });
  const fork = api.broadcast(number, ['left','right'], named('numbers'));
  const first = api.joinByKey({ left:number, right:number }, { outputId:'identity-pair@1', identity:named('pair') });
  const pair = first.out.out;
  const routes = api.broadcast(pair, ['yes','no'], named('routes'));
  const yes = api.filter(pair, value => value.left > 0, named('positive'));
  const no = api.filter(pair, value => value.left <= 0, named('nonpositive'));
  const selected = api.merge(pair, ['yes','no'], named('selected'));
  const finalMerge = api.merge(pair, ['selected','other'], named('final-merge'));
  const again = api.broadcast(pair, ['left','right'], named('pairs'));
  const second = api.joinByKey({ left:pair, right:pair }, { outputId:'identity-product@1', identity:named('product') });
  const components = { fork,first,routes,yes,no,selected,finalMerge,again,second };
  const graph = api.createGraph(), registry = {}, handles = {};
  for (const [id, component] of Object.entries(components)) {
    handles[id] = graph.add(id,component);
    registry[component.id+'@'+component.version] = component;
  }
  const edge = (a,out,b,input) => graph.connect(handles[a],out,handles[b],input,8);
  for (const name of ['left','right']) edge('fork',name,'first',name);
  edge('first','out','routes','in');
  for (const name of ['yes','no']) { edge('routes',name,name,'in');edge(name,'out','selected',name); }
  edge('selected','out','finalMerge','selected');edge('finalMerge','out','again','in');
  for (const name of ['left','right']) edge('again',name,'second',name);
  graph.exposeInput('in',handles.fork,'in');graph.exposeInput('other',handles.finalMerge,'other');graph.exposeOutput('out',handles.second,'out');
  return {graph:graph.toSpec(),registry,components};
};
