import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

export function barrier() {
  let release;
  const promise = new Promise(resolve => { release = resolve; });
  return { promise, release };
}

/** Observe an actual PostgreSQL wait while both transactions are open. */
export async function waitForBlock(observer, ownerPid, waitingPid) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const { rows: [row] } = waitingPid === undefined
      ? await observer.query('SELECT pid FROM pg_stat_activity WHERE datname=current_database() AND $1=ANY(pg_blocking_pids(pid))', [ownerPid])
      : await observer.query('SELECT pid FROM pg_stat_activity WHERE pid=$2 AND $1=ANY(pg_blocking_pids(pid))', [ownerPid, waitingPid]);
    if (row) return row.pid;
    await delay(5);
  }
  assert.fail('the second transaction must wait on the observed owner lock');
}
