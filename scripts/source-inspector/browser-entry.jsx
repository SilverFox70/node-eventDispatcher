import React from 'react';
import { createRoot } from 'react-dom/client';
import { SourceInspector } from './viewer.jsx';

fetch('/graphs.json')
  .then(response => {
    if (!response.ok) throw new Error('Definition load failed');
    return response.json();
  })
  .then(data => {
    const requested = location.hash.slice(1);
    if (data.flows.some(flow => flow.id === requested)) data.initialFlowId = requested;
    createRoot(document.getElementById('root')).render(
      <SourceInspector data={data} onFlowChange={id => { location.hash = id; }} />
    );
  })
  .catch(error => { document.getElementById('root').textContent = error.message; });
