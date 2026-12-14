/** Passive definitions shared by descriptor generation and trusted runtime construction. */
const fn = (id, input, output, handler = id.split('.').at(-1)) => ({
    id, input, output, handler
});
const op = (id, operator, input, ports) => ({
    id, operator, input, ports
});
export const graphComponents = [
    op('broadcast', 'broadcast', 'equipment-request@1', ['policy', 'stock', 'capacity']),
    ...['policy', 'stock', 'capacity'].map(n => fn('equipment.' + n, 'equipment-request@1', 'equipment-checked@1', n)),
    {
        id: 'join-by-key', operator: 'join-by-key', inputs: {
            policy: 'equipment-checked@1', stock: 'equipment-checked@1', capacity: 'equipment-checked@1'
        }, output: 'equipment-joined@1'
    },
    fn('equipment.classify', 'equipment-joined@1', 'equipment-classified@1'),
    op('equipment.routes', 'broadcast', 'equipment-classified@1', ['automatic', 'rejected', 'review']),
    ...['automatic', 'rejected', 'review'].map(route => ({
        ...op('equipment.' + route + '-only', 'filter', 'equipment-classified@1'), route
    })),
    fn('equipment.automatic', 'equipment-classified@1', 'equipment-accepted@1', 'acceptAutomatic'),
    fn('equipment.reject', 'equipment-classified@1', 'equipment-business@1', 'reject'),
    fn('equipment.context', 'equipment-classified@1', 'equipment-context@1', 'reviewContext'),
    op('equipment.review-fork', 'broadcast', 'equipment-context@1', ['context', 'trigger']),
    {
        id: 'durable-wait', operator: 'wait', input: 'equipment-context@1', output: 'equipment-decision@1'
    },
    {
        id: 'equipment.review-join', operator: 'join-by-key', inputs: {
            context: 'equipment-context@1', decision: 'equipment-decision@1'
        }, output: 'equipment-reviewed@1'
    },
    op('equipment.decisions', 'broadcast', 'equipment-reviewed@1', ['approve', 'decline']),
    ...['approve', 'decline'].map(decision => ({
        ...op('equipment.' + decision + '-only', 'filter', 'equipment-reviewed@1'), decision
    })),
    fn('equipment.approve', 'equipment-reviewed@1', 'equipment-accepted@1', 'approve'),
    fn('equipment.decline', 'equipment-reviewed@1', 'equipment-business@1', 'decline'),
    op('equipment.accepted', 'merge', 'equipment-accepted@1', ['automatic', 'approved']),
    {
        id: 'equipment.dispatch', external: true, input: 'equipment-accepted@1', output: 'equipment-envelope@1'
    },
    fn('equipment.summarize', 'equipment-envelope@1', 'equipment-business@1'),
    op('equipment.results', 'merge', 'equipment-business@1', ['fulfilled', 'rejected', 'declined']),
];
