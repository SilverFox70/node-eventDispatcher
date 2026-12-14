import { randomUUID } from 'node:crypto';
import { FlowError } from 'event-driven-design';
import type { PoolClient } from 'pg';
import { nativeRefusals } from '../commands/native-model.js';
import type { CommandApplication, CommandIdentity, NativeCommandRefusal } from '../commands/native-model.js';
import type { StepScope } from '../steps/model.js';
import { acceptedCommandOutcome } from './command-outcome.js';
/** Own one command's logical rollback; SQL, parser and unknown failures always escape. */
export async function commandSavepoint<T, C>(client: PoolClient, scope: StepScope, identity: CommandIdentity, locks: () => Promise<C>, apply: (context: C) => Promise<T>, refusalAudit?: (code: NativeCommandRefusal, context: C) => Promise<void>): Promise<CommandApplication<T>> {
  let context: C | undefined, savepoint: string | undefined;
  try {
    context = await locks();
    const accepted = await acceptedCommandOutcome(client, scope, identity);
    if (accepted.state === 'recorded')
      return { status: 'applied', receipt: accepted.result as T };
    savepoint = 'nd_command_' + randomUUID().replaceAll('-', '');
    await client.query('SAVEPOINT ' + savepoint);
    const receipt = await apply(context);
    await client.query('RELEASE SAVEPOINT ' + savepoint);
    savepoint = undefined;
    return { status: 'applied', receipt };
  }
  catch (error) {
    if (!(error instanceof FlowError) || !(nativeRefusals as readonly string[]).includes(error.code))
      throw error;
    if (savepoint) {
      await client.query('ROLLBACK TO SAVEPOINT ' + savepoint);
      await client.query('RELEASE SAVEPOINT ' + savepoint);
    }
    // The prefix was acquired before the savepoint and is still owned after rollback.
    if (context) {
      try {
        const accepted = await acceptedCommandOutcome(client, scope, identity);
        if (accepted.state === 'recorded')
          return { status: 'applied', receipt: accepted.result as T };
      }
      catch (lookupError) {
        if (lookupError instanceof FlowError && lookupError.code === 'INPUT_CONFLICT') {
          if (refusalAudit)
            await refusalAudit('INPUT_CONFLICT', context);
          return { status: 'refused', code: 'INPUT_CONFLICT' };
        }
        throw lookupError;
      }
      if (refusalAudit)
        await refusalAudit(error.code as NativeCommandRefusal, context);
    }
    return { status: 'refused', code: error.code as NativeCommandRefusal };
  }
}
