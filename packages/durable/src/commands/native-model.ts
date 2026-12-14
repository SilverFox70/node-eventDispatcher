import type { Submission, StagedRun } from '../submission/input.js';
import type { DurableProfile, StepScope } from '../steps/model.js';
import type { SignalAuthorization, SignalCommand, SignalReceipt } from '../signals/model.js';
import type { ReconciliationCommand } from '../reconciliation/model.js';
import type { ProgressAuthorization } from '../query/progress-model.js';
import type { RoutedSubmission } from '../postgres/stage-routed.js';
import type { Json } from 'event-driven-design';
import type { RoutedEffectReceipt } from '../steps/model.js';
export const nativeRefusals = ['INPUT_CONFLICT', 'SIGNAL_CONFLICT', 'SIGNAL_FORBIDDEN', 'SIGNAL_CAPACITY', 'PROGRESS_CONFLICT', 'RUN_TERMINATED',
  'ALREADY_RESOLVED', 'STALE_RECONCILIATION', 'DUPLICATE_RESOLUTION', 'EXTERNAL_OPERATION_HELD', 'INVALID_PROVIDER_EVIDENCE',
  'VERSION_UNAVAILABLE', 'RECONCILIATION_FORBIDDEN', 'PROFILE_INELIGIBLE'] as const;
export type NativeCommandRefusal = typeof nativeRefusals[number];
export type CommandApplication<T> = Readonly<{
  status: 'applied';
  receipt: T;
} | {
  status: 'refused';
  code: NativeCommandRefusal;
}>;
export type CommandIdentity = Readonly<{
  kind: 'signal' | 'cancel' | 'reconcile';
  actorId: string;
  commandKey: string;
  targetId: string;
  fingerprint: string;
}>;
export type CommandOutcome = Readonly<{
  state: 'absent';
} | {
  state: 'recorded';
  result: Json;
}>;
export type RoutedReconciliationResult = Readonly<{
  status: 'succeeded';
  revision: number;
  receipt: RoutedEffectReceipt;
} | {
  status: 'mismatch';
  revision: number;
  receipt: RoutedEffectReceipt;
} | {
  status: 'inconclusive';
  revision: number;
  reason: 'ABSENT' | 'UNAVAILABLE' | 'PENDING';
  nextReviewAt: string;
}>;
export type CancellationCommand = Readonly<{
  actorId: string;
  commandKey: string;
  expectedRevision: string;
}>;

export type DurableTransaction = Readonly<{
  query<Row extends Record<string, unknown> = Record<string, unknown>>(sql: string, values?: readonly unknown[]): Promise<Readonly<{
    rows: Row[];
    rowCount: number | null;
  }>>;
  stage(input: Submission): Promise<StagedRun>;
  stageRouted(input: RoutedSubmission, profile: DurableProfile): Promise<StagedRun & {
    orderPositionId: string;
  }>;
  submitSignal(scope: StepScope, profile: DurableProfile, command: SignalCommand, authorize: SignalAuthorization): Promise<CommandApplication<SignalReceipt>>;
  cancelRunCommand(scope: StepScope, command: CancellationCommand, authorize: ProgressAuthorization): Promise<CommandApplication<{
    status: 'cancelled';
  }>>;
  reconcileExternalOperation(scope: StepScope, profile: DurableProfile, command: ReconciliationCommand, evidence: unknown, authorize: (scope: StepScope, command: ReconciliationCommand) => boolean): Promise<CommandApplication<RoutedReconciliationResult>>;
  readCommandOutcome(scope: StepScope, command: CommandIdentity, authorize: ProgressAuthorization): Promise<CommandOutcome>;
}>;
