import { z } from 'zod';
import { id } from '../registry/contracts.mjs';
import { fail, principal } from './admission.mjs';
const commandSchema = z.strictObject({
    nodeId: id, generation: z.uuid(), expectedRevision: z.number().int().positive(), commandKey: id, decision: z.enum(['approve', 'decline'])
});
/** T5 internal host mapping only; T6 owns HTTP/action receipts and their transaction. */
export async function review(store, resolveSaved, actor, scope, input) {
    principal(actor);
    if (actor.workspaceId !== scope.workspaceId || !z.uuid().safeParse(scope.runId).success)
        fail('NOT_FOUND');
    if (!actor.capabilities?.includes('review'))
        fail('FORBIDDEN');
    const parsed = commandSchema.safeParse(input);
    if (!parsed.success)
        fail('INVALID_COMMAND');
    const command = parsed.data, exact = await resolveSaved(scope);
    return store.submitSignal(scope, exact.profile, {
        nodeId: command.nodeId, generation: command.generation, expectedRevision: command.expectedRevision, commandKey: command.commandKey,
        actorId: actor.actorId, signalName: 'equipment-review', payload: {
            decision: command.decision
        },
    }, target => target.workspaceId === actor.workspaceId && target.runId === scope.runId && actor.capabilities.includes('review'));
}
