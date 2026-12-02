import React from 'react';

export function Declaration({ item, data, open }) {
  if (!item) return <p>Select a function to inspect its implementation.</p>;
  return (
    <article className="declaration">
      <header>
        <h3>{item.name}</h3>
        <small>
          {item.file}:{item.line}
        </small>
      </header>
      {item.parameters.length > 0 && (
        <section>
          <h4>Parameters as declared</h4>
          {item.parameters.map((parameter, i) => (
            <pre key={i}>{parameter}</pre>
          ))}
          <div className="chips">
            {(item.types ?? []).map(id => (
              <button key={id} onClick={() => open(id)}>
                Type: {data.declarations[id].name}
              </button>
            ))}
          </div>
        </section>
      )}
      <details open>
        <summary>Implementation · exact source</summary>
        <pre className="source-code">
          <code>{item.code}</code>
        </pre>
      </details>
      {item.guards.length > 0 && (
        <details>
          <summary>Conditions in this function ({item.guards.length})</summary>
          <ul>
            {item.guards.map((guard, i) => (
              <li key={i}>
                <small>Line {guard.line}</small>
                <pre>{guard.condition}</pre>
              </li>
            ))}
          </ul>
        </details>
      )}
      {item.calls.length > 0 && (
        <section>
          <h4>Calls and argument expressions</h4>
          <p className="muted">
            Conditional alternatives and nested callbacks are included. This is not an execution
            trace.
          </p>
          {item.calls.map((call, i) => (
            <details className="call" key={i}>
              <summary>
                <span>{call.expression}</span> <small>line {call.line}</small>
              </summary>
              <pre>{call.code ?? call.expression + '(' + call.arguments.join(',\n') + ')'}</pre>
              {call.target ? (
                <button onClick={() => open(call.target)}>
                  Open {data.declarations[call.target].name} implementation →
                </button>
              ) : (
                <p className="muted">
                  Dependency method, dynamic dispatch, or declaration outside the indexed call
                  depth. See its exact call arguments above; a target is not inferred.
                </p>
              )}
            </details>
          ))}
        </section>
      )}
    </article>
  );
}
