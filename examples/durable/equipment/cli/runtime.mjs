import { pathToFileURL } from 'node:url';
import { openHost } from '../host/index.mjs';
import { strictJson } from '../adoption/json.mjs';
import fs from 'node:fs/promises';
/** Runtime configuration is supplied by the trusted local facilitator, separately from adoption files. */
export async function runtimeMain(args, output = process.stdout) {
    if (args.length !== 3 || !['admit', 'confirm', 'view', 'node', 'command', 'status'].includes(args[0]) || !args[1].startsWith('/'))
        return 1;
    let host;
    try {
        const config = strictJson(await fs.readFile(args[1]), 'runtime-config', 16384);
        const command = strictJson(Buffer.from(args[2]), 'command', 65536);
        host = await openHost(config);
        let value;
        if(args[0]==='admit')value=await host.admit(config.principal,command);
        else if(args[0]==='confirm')value=await host.confirmResult(config.principal,command.scope,command.resultPacketId);
        else {
            const fields={view:['target','options'],node:['target','nodeId'],command:['target','command'],status:['target','commandKey']}[args[0]];
            if(!command||typeof command!=='object'||Array.isArray(command)||Object.keys(command).some(k=>!fields.includes(k)))throw Object.assign(Error('INVALID_COMMAND'),{code:'INVALID_COMMAND'});
            if(args[0]==='view')value=await host.readView(config.principal,command.target,command.options);
            else if(args[0]==='node')value=await host.readNode(config.principal,command.target,command.nodeId);
            else if(args[0]==='command')value=await host.command(config.principal,command.target,command.command);
            else value=await host.commandStatus(config.principal,command.target,command.commandKey);
        }
        output.write(JSON.stringify({
            ok: true, value
        }) + '\n');
        return 0;
    }
    catch (error) {
        output.write(JSON.stringify({
            ok: false, code: error.code ?? 'RUNTIME_UNAVAILABLE'
        }) + '\n');
        return 1;
    }
    finally {
        await host?.close();
    }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
    process.exitCode = await runtimeMain(process.argv.slice(2));
