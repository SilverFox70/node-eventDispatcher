import type { GraphSpec } from 'event-driven-design/model';
/** Saved exposed and internal ports share the graph's actual names, including terminal ports. */
export function equipmentPorts(graph:GraphSpec,nodeId:string){
  return {
    inputs:[...new Set([...graph.edges.filter(edge=>edge.to.node===nodeId).map(edge=>edge.to.port),...Object.values(graph.inputs).filter(endpoint=>endpoint.node===nodeId).map(endpoint=>endpoint.port)])],
    outputs:[...new Set([...graph.edges.filter(edge=>edge.from.node===nodeId).map(edge=>edge.from.port),...Object.values(graph.outputs).filter(endpoint=>endpoint.node===nodeId).map(endpoint=>endpoint.port)])],
  };
}
