import React, { useState } from 'react';
import DiagramView from '../../fixtures/next-consumer/app/inspector/diagram.tsx';
import { inspectionDiagram } from '../../fixtures/next-consumer/lib/inspection-diagram.ts';
import { Declaration } from './source-view.jsx';
import { Contracts } from './contracts-view.jsx';

const title = value =>
  value
    .split('-')
    .map(word => word[0].toUpperCase() + word.slice(1))
    .join(' ');

export function SourceInspector({ data, initialSection = 'implementation', onFlowChange }) {
  const [flowId, setFlowId] = useState(data.initialFlowId ?? data.flows[0].id);
  const flow = data.flows.find(f => f.id === flowId) ?? data.flows[0];
  const [nodeId, setNodeId] = useState(data.initialNodeId ?? flow.source.spec.nodes[0].id);
  const [zoom, setZoom] = useState('100');
  const selected = flow.source.spec.nodes.find(n => n.id === nodeId) ?? flow.source.spec.nodes[0];
  const info = flow.nodes[selected.id];
  const [activeTab, setActiveTab] = useState(initialSection);
  const nodeKey = flow.id + ':' + selected.id;
  const [selection, setSelection] = useState({
    key: nodeKey,
    id: info.functionIds[0],
    history: [],
  });
  const declarationId = selection.key === nodeKey ? selection.id : info.functionIds[0];
  const history = selection.key === nodeKey ? selection.history : [];
  function selectDeclaration(id, trail = []) {
    setSelection({ key: nodeKey, id, history: trail });
  }
  function open(id) {
    selectDeclaration(id, [...history, declarationId]);
    setActiveTab('implementation');
  }
  const diagram = inspectionDiagram(flow.source);
  if (!diagram) throw new Error('Invalid definition');
  diagram.vertices = diagram.vertices.map(v => ({
    ...v,
    label: v.nodeId ? flow.nodes[v.nodeId].label ?? title(v.nodeId) : v.label,
    lines: v.nodeId
      ? [data.declarations[flow.nodes[v.nodeId].functionIds[0]].name, v.nodeId]
      : v.lines,
  }));
  const vertex = diagram.vertices.find(v => v.nodeId === selected.id);
  return (
    <>
      <header className="page-header">
        <div>
          <small>{data.caption ?? 'NODEDISPATCHER'}</small>
          <h1>{data.title ?? 'Inside nodes'}</h1>
        </div>
        <span className="badge">Source-backed definition view</span>
      </header>
      <div className="workspace">
        <aside className="flows">
          <h2>Flows</h2>
          {data.flows.map(f => (
            <button
              className={f.id === flow.id ? 'chosen' : ''}
              key={f.id}
              aria-pressed={f.id === flow.id}
              onClick={() => {
                setFlowId(f.id);
                onFlowChange?.(f.id);
              }}
            >
              {f.title}
            </button>
          ))}
          <p>{data.notice}</p>
          <a href="/graphs.json" download>
            Download definitions + source index
          </a>
        </aside>
        <main>
          <header className="flow-header">
            <h2>{flow.title}</h2>
            <p>
              {flow.source.spec.nodes.length} checkpoints · {flow.source.spec.edges.length} wires
              {flow.subtitle && ' · ' + flow.subtitle}
            </p>
          </header>
          <label className="zoom">
            Graph zoom{' '}
            <select
              aria-label="Graph zoom"
              value={zoom}
              onChange={event => setZoom(event.target.value)}
            >
              <option value="fit">Fit all</option>
              <option value="100">100%</option>
              <option value="150">150%</option>
              <option value="200">200%</option>
            </select>
          </label>
          <div
            className={'diagram-area ' + (zoom === 'fit' ? 'fit' : '')}
            style={{ '--zoom': zoom === 'fit' ? 1 : Number(zoom) / 100 }}
          >
            <DiagramView
              diagram={diagram}
              selected={vertex.id}
              select={id => {
                const n = diagram.vertices.find(v => v.id === id)?.nodeId;
                if (n) setNodeId(n);
              }}
            />
          </div>
          <nav className="checkpoints" aria-label="Checkpoint order">
            {flow.source.spec.nodes.map(n => (
              <button
                key={n.id}
                aria-pressed={n.id === selected.id}
                onClick={() => setNodeId(n.id)}
              >
                {flow.nodes[n.id].label ?? title(n.id)}
              </button>
            ))}
          </nav>
          <section className="inspection" aria-label="Checkpoint implementation">
            <header className="node-header">
              <div>
                <small>CHECKPOINT / {selected.id}</small>
                <h2>{info.label ?? title(selected.id)}</h2>
              </div>
              {flow.pollDeclaration && <button onClick={() => open(flow.pollDeclaration)}>Open entry point</button>}
            </header>
            <p>{info.context}</p>
            {info.bindings?.length > 0 && <section className="binding"><h3>Source bindings</h3><dl>{info.bindings.map(binding => <div key={binding.label}><dt>{binding.label}</dt><dd><code>{binding.expression}</code></dd></div>)}</dl><p>These are source expressions, not captured runtime values.</p></section>}
            <nav className="tabs" aria-label="Node detail sections">
              {['implementation', 'contracts', 'definition'].map(name => (
                <button
                  key={name}
                  aria-pressed={activeTab === name}
                  onClick={() => setActiveTab(name)}
                >
                  {name === 'implementation'
                    ? 'Functions & parameters'
                    : name === 'contracts'
                      ? 'Contracts & schemas'
                      : 'Graph definition'}
                </button>
              ))}
            </nav>
            {activeTab === 'implementation' && (
              <div className="implementation">
                <aside className="function-list">
                  <h3>Implementation paths</h3>
                  {info.functionIds.map(id => (
                    <button
                      aria-pressed={declarationId === id}
                      key={id}
                      onClick={() => {
                        selectDeclaration(id);
                      }}
                    >
                      {data.declarations[id].name}
                    </button>
                  ))}
                  {history.length > 0 && (
                    <button
                      onClick={() => {
                        selectDeclaration(history.at(-1), history.slice(0, -1));
                      }}
                    >
                      ← Back to caller
                    </button>
                  )}
                  <p>
                    No concrete argument values are captured. Parameters and call arguments below
                    are exact source expressions.
                  </p>
                </aside>
                <Declaration
                  key={declarationId}
                  item={data.declarations[declarationId]}
                  data={data}
                  open={open}
                />
              </div>
            )}
            {activeTab === 'contracts' && <Contracts data={data} flow={flow} node={selected} info={info} open={open} />}
            {activeTab === 'definition' && (
              <section>
                <p>This is the unchanged graph metadata, not the host implementation.</p>
                <pre>{vertex.details}</pre>
                <details>
                  <summary>Source identities at export</summary>
                  <pre>{JSON.stringify(data.files, null, 2)}</pre>
                </details>
              </section>
            )}
          </section>
          <footer>
            Existing DiagramView + inspectionDiagram renderer · source snapshot {data.generatedAt} ·
            no execution captured
          </footer>
        </main>
      </div>
    </>
  );
}
