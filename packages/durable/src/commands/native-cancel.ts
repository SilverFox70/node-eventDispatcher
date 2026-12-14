import { lockCancellation, applyCancellation } from './cancel-progress.js';
import { FlowError } from 'event-driven-design';
import type { PoolClient } from 'pg';
import type { StepScope } from '../steps/model.js';
import { serialize } from '../steps/model.js';
import { sha } from '../profile/effect.js';
import type { CancellationCommand, CommandApplication, CommandIdentity } from './native-model.js';
import { commandSavepoint } from '../postgres/command-savepoint.js';
import { authorizeProgress } from '../query/progress-model.js';
import type { ProgressAuthorization } from '../query/progress-model.js';
import { remainingBudget } from '../postgres/run-timing.js';
import { validIdentifier } from '../submission/input.js';
export async function nativeCancel(client: PoolClient, scope: StepScope, input: CancellationCommand, authorize: ProgressAuthorization): Promise<CommandApplication<{
  status: 'cancelled';
}>> {
  const command = JSON.parse(serialize(input)) as CancellationCommand;
  if (!command || Object.keys(command).length !== 3 || !validIdentifier(command.actorId) || !validIdentifier(command.commandKey) ||
    typeof command.expectedRevision !== 'string' || !/^[0-9a-f]{64}$/.test(command.expectedRevision))
    throw new FlowError('INVALID_ARGUMENT');
  await authorizeProgress(scope, command.actorId, authorize);
  const identity: CommandIdentity = { kind: 'cancel', actorId: command.actorId, commandKey: command.commandKey, targetId: scope.runId, fingerprint: sha(command) };
  return commandSavepoint(client, scope, identity, () => lockCancellation(client, scope), async (run) => {
    const receipt = await applyCancellation(client, scope, command, run);
    await client.query('INSERT INTO nodeflow_durable.cancellation_receipts VALUES($1,$2,$3,$4,$5,$6)', [scope.workspaceId, scope.runId, command.commandKey, command.actorId, identity.fingerprint, serialize(receipt)]);
    if (await remainingBudget(client, scope.runId) === 0)
      throw new FlowError('PROGRESS_CONFLICT');
    return receipt;
  });
}
