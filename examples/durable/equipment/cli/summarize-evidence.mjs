import {summarizeEvidence} from '../adoption/evidence/summary.mjs';
import {renderJson, renderText} from '../adoption/evidence/render.mjs';

const args = process.argv.slice(2), roots = [];
let inventory, json = false, invalid = false;
while (args.length) {
  const value = args.shift();
  if (value === '--root' && args.length && !args[0].startsWith('-')) roots.push(args.shift());
  else if (value === '--json') json = true;
  else if (value.startsWith('-') || inventory) invalid = true;
  else inventory = value;
}
const summary = invalid || !inventory ? {
  format: 'nodeflow.equipment-evidence-summary', version: 1, exit: 1,
  evidenceStatus: 'partial', artifacts: [], issues: [{code: 'USAGE_INVALID', input: null}],
  verification: {currentServiceState: 'not-reverified-now', backupPayloads: 'not-reverified-now', restoreRehearsal: 'not-evidenced'},
  limitations: ['Usage: summarize-evidence.mjs --root <canonical-owned-root> <canonical-inventory.json> [--json]. No runtime operations.']
} : summarizeEvidence({roots, inventory});
process.stdout.write(json ? renderJson(summary) : renderText(summary));
process.exitCode = summary.exit;
