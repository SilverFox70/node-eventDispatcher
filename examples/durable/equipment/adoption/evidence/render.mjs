/** Both renderers consume the same allowlisted projection; no raw artifact is rendered. */
export function renderJson(summary) { return JSON.stringify(summary, null, 2) + '\n'; }

export function renderText(summary) {
  const lines = ['Equipment retained evidence — ' + summary.evidenceStatus + ' (tool exit ' + summary.exit + ')'];
  for (const [field, status] of Object.entries(summary.verification)) lines.push('Verification ' + field + ': ' + status);
  for (const artifact of summary.artifacts) {
    lines.push('', artifact.case + '/' + artifact.subject + (artifact.group ? '/' + artifact.group : '') +
      ' ' + artifact.role + ' [' + artifact.id + ']: ' + artifact.status);
    lines.push('  Source: ' + artifact.source);
    for (const fact of artifact.facts) {
      const value = fact.value && typeof fact.value === 'object' && 'reference' in fact.value
        ? fact.value.reference + ' (reference only)' : JSON.stringify(fact.value);
      const suffix = fact.representation === 'count' ? '.count' : fact.representation === 'presence' ? '.recorded' : '';
      lines.push('  #' + fact.field + suffix + '=' + value + ' [' + fact.status + ']');
    }
  }
  for (const issue of summary.issues) lines.push('Issue ' + issue.code + ' ' +
    (issue.input ?? issue.inputs?.join(',') ?? '-') + (issue.field ? '#' + issue.field : ''));
  lines.push('', ...summary.limitations);
  return lines.join('\n') + '\n';
}
