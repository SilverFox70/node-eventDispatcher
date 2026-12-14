import { AsyncLocalStorage } from 'node:async_hooks';
import { FlowError } from 'event-driven-design';
import type { Pool, PoolClient } from 'pg';
import { validIdentifier } from '../submission/input.js';
import { inTransaction } from './transaction.js';

// Both public transaction APIs share one async ownership boundary across stores.
export const transactionOwner = new AsyncLocalStorage<object>();
declare const readTransactionBrand: unique symbol;
export type DurableReadTransaction = Readonly<{
  readonly [readTransactionBrand]: true;
  workspaceId: string;
  query<Row extends Record<string, unknown> = Record<string, unknown>>(
    sql: string, values?: readonly unknown[]
  ): Promise<Readonly<{ rows: Row[]; rowCount: number | null }>>;
}>;
type Owner = { client: PoolClient; workspaceId: string; active: boolean; failed: boolean; pending: Set<Promise<unknown>> };
const capabilities = new WeakMap<object, Owner>();

/** Reserve the entire public operation, including authorization/mapping, before any await. */
export function readOperation<T>(tx: DurableReadTransaction, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const owner = tx && capabilities.get(tx);
  if (!owner) return Promise.reject(new FlowError('READ_TRANSACTION_REQUIRED'));
  if (!owner.active || transactionOwner.getStore() !== owner) return Promise.reject(new FlowError('TRANSACTION_SCOPE'));
  if (owner.pending.size || owner.failed) {
    owner.failed = true;
    return Promise.reject(new FlowError(owner.pending.size ? 'TRANSACTION_READ_CONFLICT' : 'TRANSACTION_ABORTED'));
  }
  const promise = Promise.resolve().then(() => work(owner.client));
  owner.pending.add(promise);
  void promise.then(() => owner.pending.delete(promise), () => { owner.failed = true; owner.pending.delete(promise); });
  return promise;
}

/** Own one repeatable, read-only connection; capabilities expire before client release. */
export async function withReadOnlyTransaction<T>(pool: Pool, workspaceId: string, work: (tx: DurableReadTransaction) => T | Promise<T>): Promise<T> {
  if (!validIdentifier(workspaceId)) throw new FlowError('INVALID_WORKSPACE');
  if (typeof work !== 'function') throw new FlowError('READ_TRANSACTION_REQUIRED');
  if (transactionOwner.getStore()) throw new FlowError('TRANSACTION_NESTED');
  return inTransaction(pool, async client => {
    await client.query("SELECT set_config('statement_timeout','5000',true),set_config('lock_timeout','1000',true),set_config('idle_in_transaction_session_timeout','5000',true)");
    const owner: Owner = { client, workspaceId, active: true, failed: false, pending: new Set() };
    const tx = Object.freeze({ workspaceId,
      query<Row extends Record<string, unknown>>(sql: string, values: readonly unknown[] = []) {
        return readOperation(tx, async db => {
          if (typeof sql !== 'string' || !/^\s*(?:SELECT|WITH)\b/i.test(sql)) throw new FlowError('DOMAIN_STATEMENT_REFUSED');
          const statement = { text: sql, values: [...values], queryMode: 'extended' };
          const { rows, rowCount } = await db.query<Row>(statement);
          return { rows, rowCount };
        });
      },
    }) as DurableReadTransaction;
    capabilities.set(tx, owner);
    try {
      const result = await transactionOwner.run(owner, () => work(tx));
      if (owner.pending.size) throw new FlowError('TRANSACTION_WORK_PENDING');
      if (owner.failed) throw new FlowError('TRANSACTION_ABORTED');
      return result;
    } finally {
      owner.active = false;
      await Promise.allSettled([...owner.pending]);
    }
  }, 'repeatable-read-only');
}
