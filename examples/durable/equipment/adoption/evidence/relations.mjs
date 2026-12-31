const fact = (artifact, field) => artifact.facts.find(fact => fact.field === field && fact.status === 'recorded')?.value;
const usable = value => value !== undefined && value !== null;

function compare(artifacts, selectors, code, issue) {
  const values = artifacts.flatMap(artifact => selectors(artifact).map(field => ({artifact, field, value: fact(artifact, field)}))).filter(item => usable(item.value));
  if (new Set(values.map(item => item.value)).size > 1) issue(code, values.map(item => item.artifact.id));
}

/** Declared relationships only. Display labels, timestamps and ready flags are not precedence rules. */
export function relationships(links, artifacts) {
  const issues = [];
  const issue = (code, inputs) => issues.push({code, inputs: [...new Set(inputs)]});
  for (const link of links) {
    const members = link.inputs.map(id => artifacts.find(artifact => artifact.id === id));
    if (members.some(member => member.status !== 'summarized')) {
      issue('RELATIONSHIP_INCOMPLETE', link.inputs);
      continue;
    }
    if (new Set(members.map(member => member.case)).size !== 1) {
      issue('RELATIONSHIP_INCOMPATIBLE', link.inputs);
      continue;
    }
    if (link.kind === 'confirmation') {
      if (members.some(member => (!member.role.startsWith('confirmation-') && member.role !== 'execution-observation') || !member.group) ||
          new Set(members.map(member => member.group)).size !== 1 ||
          new Set(members.map(member => member.role)).size !== members.length) {
        issue('RELATIONSHIP_INCOMPATIBLE', link.inputs);
        continue;
      }
      compare(members, () => ['request.requestId', 'target.requestId', 'output.requestId', 'response.requestId'], 'IDENTITY_MISMATCH', issue);
      compare(members, () => ['execution.runId', 'scope.runId', 'target.runId', 'response.runId'], 'IDENTITY_MISMATCH', issue);
      compare(members, () => ['execution.jobId', 'output.jobId'], 'IDENTITY_MISMATCH', issue);
      compare(members, () => ['resultPacketId', 'response.resultPacketId'], 'IDENTITY_MISMATCH', issue);
      compare(members, () => ['request.admittedRevision', 'output.businessRevision', 'response.revision'], 'BUSINESS_REVISION_MISMATCH', issue);
      // A separate successful marker/receipt never rewrites a failure's unknown acknowledgment.
      const failure = members.find(member => member.role === 'confirmation-failure');
      if (failure && fact(failure, 'acknowledgment') === 'unknown') issue('ACKNOWLEDGMENT_UNKNOWN', [failure.id]);
      const before = members.find(member => member.role === 'confirmation-before');
      const after = members.find(member => member.role === 'confirmation-after');
      if (before && after && ['request.requestId', 'execution.runId', 'request.domainReadVersion'].every(field =>
        usable(fact(before, field)) && fact(before, field) === fact(after, field))) {
        for (const field of ['request.currentRevision', 'request.admittedRevision', 'request.confirmedRevision']) {
          const left = before.facts.find(item => item.field === field && item.status === 'recorded');
          const right = after.facts.find(item => item.field === field && item.status === 'recorded');
          if (left && right && left.value !== right.value) issue('CONTRADICTORY_EVIDENCE', [before.id, after.id]);
        }
      }
    } else if (link.kind === 'binding') {
      if (!members.every(member => ['runtime-binding', 'view', 'blocked-view', 'node'].includes(member.role)) ||
          !members.some(member => member.role === 'runtime-binding')) {
        issue('RELATIONSHIP_INCOMPATIBLE', link.inputs);
        continue;
      }
      for (const key of ['executionDigest', 'adapterDigest', 'effectDigest']) {
        compare(members, member => member.role === 'runtime-binding' ? ['pin.' + key] :
          [member.role === 'node' ? 'origin.' + key : 'execution.origin.' + key], 'BINDING_MISMATCH', issue);
      }
      compare(members, member => member.role === 'runtime-binding' ? ['pin.version'] :
        [member.role === 'node' ? 'origin.profileVersion' : 'execution.origin.profileVersion'], 'BINDING_MISMATCH', issue);
      compare(members, member => member.role === 'node' ? ['origin.revisionId'] :
        member.role === 'runtime-binding' ? [] : ['execution.origin.revisionId'], 'BINDING_MISMATCH', issue);
      for (const key of ['descriptorDigest', 'semanticBundleDigest']) compare(members, () => [key], 'BINDING_MISMATCH', issue);
    } else if (link.kind === 'review') {
      if (members.length !== 2 || !members.some(member => member.role === 'review-intent') ||
          !members.some(member => member.role === 'review-acknowledgment')) {
        issue('RELATIONSHIP_INCOMPATIBLE', link.inputs);
        continue;
      }
      for (const fields of [['command.commandKey', 'commandKey', 'receipt.commandKey'],
        ['target.requestId', 'receipt.requestId'], ['target.runId', 'receipt.runId'],
        ['command.generation', 'receipt.result.referenceId']]) compare(members, () => fields, 'REVIEW_IDENTITY_MISMATCH', issue);
    } else {
      if (!members.every(member => ['fixture', 'custody-i01', 'custody-i03'].includes(member.role))) {
        issue('RELATIONSHIP_INCOMPATIBLE', link.inputs);
        continue;
      }
      for (const field of ['container', 'volume']) compare(members, () => [field], 'CUSTODY_IDENTITY_MISMATCH', issue);
    }
  }
  return issues;
}
