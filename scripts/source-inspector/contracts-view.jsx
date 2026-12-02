import React from 'react';

/** Display declared graph ports separately from application-supplied business validators. */
export function Contracts({ data, flow, node, info, open }) {
  const component = flow.source.catalog.components.find(item => item.id + '@' + item.version === node.component);
  return <div className="contracts">
    <section className="notice"><h3>Declared graph ports</h3>
      <p>These are the graph's actual port contracts. An empty schema imposes no object fields. Related business validators are listed separately.</p>
      {['in', 'out'].map(side => <details key={side}><summary>{side === 'in' ? 'Input ports' : 'Output ports'}</summary><pre>{JSON.stringify(component[side], null, 2)}</pre></details>)}
      <p>{info.output}</p>
    </section>
    {[...new Set(info.contracts ?? [])].map(name => <section key={name}>
      <h3>{name}</h3><p>{info.contractRoles?.[name] ?? data.schemas[name].description ?? 'Application-supplied business validator'}</p>
      {data.schemas[name].declaration && <button onClick={() => open(data.schemas[name].declaration)}>Open validator source</button>}
      <pre>{JSON.stringify(data.schemas[name].json, null, 2)}</pre>
    </section>)}
    {(info.notes ?? []).map(note => <section key={note.title}>
      <h3>{note.title}</h3>{note.text && <p>{note.text}</p>}
      {note.declaration && <><pre>{data.declarations[note.declaration].code}</pre><button onClick={() => open(note.declaration)}>Open declaration</button></>}
    </section>)}
  </div>;
}
