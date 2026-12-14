import { transactionOwner as transactionScope } from './read-transaction.js';
import { FlowError } from 'event-driven-design';
import type { Pool } from 'pg';
import type { Submission } from '../submission/input.js';
import { validIdentifier } from '../submission/input.js';
import type { DurableProfile, StepScope } from '../steps/model.js';
import { checkScope } from '../steps/model.js';
import type { SignalAuthorization, SignalCommand } from '../signals/model.js';
import type { ReconciliationCommand } from '../reconciliation/model.js';
import type { ProgressAuthorization } from '../query/progress-model.js';
import type { CancellationCommand, CommandIdentity } from '../commands/native-model.js';
import { nativeSignal } from '../commands/submit-signal.js';
import { nativeCancel } from '../commands/native-cancel.js';
import { nativeReconcile } from './routed-reconcile.js';
import { readCommandOutcome } from './command-outcome.js';
import { stageInTransaction } from './stage.js';
import { stageRoutedInTransaction } from './stage-routed.js';
import type { RoutedSubmission } from './stage-routed.js';
import { inTransaction } from './transaction.js';
import type { DurableTransaction } from '../commands/native-model.js';
const domainStatement = /^\s*(?:SELECT|INSERT|UPDATE|DELETE|WITH)\b/i;
export async function withDurableTransaction<T>(pool: Pool, workspaceId: string, work: (tx: DurableTransaction) => T | Promise<T>) {
  if (!validIdentifier(workspaceId))
    throw new FlowError('INVALID_WORKSPACE');
  if (transactionScope.getStore())
    throw new FlowError('TRANSACTION_NESTED');
  return inTransaction(pool, async (client) => {
    const owner = {};
    let active = true, failed = false, staged = false, commandFailed = false, mode: StepScope | undefined;
    const pending = new Set<Promise<unknown>>();
    function operation<R>(kind: 'query' | 'read' | 'stage' | 'native', scope: StepScope | undefined, start: () => Promise<R>): Promise<R> {
      const refuse = (code: string) => { failed = true; if (code === 'TRANSACTION_COMMAND_CONFLICT')
        commandFailed = true; return Promise.reject<R>(new FlowError(code)); };
      if (!active || transactionScope.getStore() !== owner)
        throw new FlowError('TRANSACTION_SCOPE');
      if (commandFailed || (mode && failed))
        return refuse('TRANSACTION_ABORTED');
      if (kind === 'native') {
        if (mode || staged || pending.size)
          return refuse('TRANSACTION_COMMAND_CONFLICT');
        mode = scope!;
      }
      else if (mode && (pending.size || kind === 'stage' || (scope && (scope.workspaceId !== mode.workspaceId || scope.runId !== mode.runId)))) {
        return refuse('TRANSACTION_COMMAND_CONFLICT');
      }
      if (kind === 'stage')
        staged = true;
      const promise = Promise.resolve().then(start);
      pending.add(promise);
      void promise.then(() => pending.delete(promise), () => { failed = true; pending.delete(promise); });
      return promise;
    }
    function scoped<R>(kind: 'native' | 'read', input: StepScope, start: (scope: StepScope) => Promise<R>): Promise<R> {
      if (commandFailed || (mode && failed))
        return Promise.reject(new FlowError('TRANSACTION_ABORTED'));
      let scope: StepScope;
      try {
        scope = Object.freeze(checkScope(input));
      }
      catch (error) {
        failed = true;
        return Promise.reject(error);
      }
      // Reserve mode synchronously; the body rejects foreign-workspace targets before SQL.
      return operation(kind, scope, async () => {
        if (scope.workspaceId !== workspaceId)
          throw new FlowError('INVALID_WORKSPACE');
        return start(scope);
      });
    }
    const tx: DurableTransaction = Object.freeze({
      query<Row extends Record<string, unknown>>(sql: string, values: readonly unknown[] = []) {
        return operation('query', undefined, async () => {
          if (typeof sql !== 'string' || !domainStatement.test(sql))
            throw new FlowError('DOMAIN_STATEMENT_REFUSED');
          const statement = { text: sql, values: [...values], queryMode: 'extended' };
          const { rows, rowCount } = await client.query<Row>(statement);
          return { rows, rowCount };
        });
      },
      stage: (input: Submission) => operation('stage', undefined, () => stageInTransaction((sql, values) => client.query(sql, [...values]), workspaceId, input)),
      stageRouted: (input: RoutedSubmission, profile: DurableProfile) => operation('stage', undefined, () => stageRoutedInTransaction((sql, values) => client.query(sql, [...values]), workspaceId, input, profile)),
      submitSignal: (scope: StepScope, profile: DurableProfile, command: SignalCommand, authorize: SignalAuthorization) => scoped('native', scope, s => nativeSignal(client, s, profile, command, authorize)),
      cancelRunCommand: (scope: StepScope, command: CancellationCommand, authorize: ProgressAuthorization) => scoped('native', scope, s => nativeCancel(client, s, command, authorize)),
      reconcileExternalOperation: (scope: StepScope, profile: DurableProfile, command: ReconciliationCommand, evidence: unknown, authorize: (scope: StepScope, command: ReconciliationCommand) => boolean) => scoped('native', scope, s => nativeReconcile(client, s, profile, command, evidence, authorize)),
      readCommandOutcome: (scope: StepScope, command: CommandIdentity, authorize: ProgressAuthorization) => scoped('read', scope, s => readCommandOutcome(client, s, command, authorize)),
    });
    try {
      const result = await transactionScope.run(owner, () => work(tx));
      if (pending.size)
        throw new FlowError('TRANSACTION_WORK_PENDING');
      if (failed)
        throw new FlowError('TRANSACTION_ABORTED');
      return result;
    }
    finally {
      active = false;
      await Promise.allSettled([...pending]);
    }
  });
}
