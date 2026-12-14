import fs from 'node:fs/promises';
import { join } from 'node:path';
import { configuration,host } from '../../lib/equipment/server';
import { EquipmentHome } from './view';
export const dynamic='force-dynamic';
export default async function EquipmentPage(){
  if(!configuration())return <main><h1>Equipment obligations</h1><p>This local fixture is not configured. No run is started by opening this page.</p><a href="https://github.com/SilverFox70/node-eventDispatcher/blob/master/examples/durable/equipment/environment/README.md">Owned fixture setup and custody instructions</a></main>;
  try{
    const instance=await host();
    const cases=instance.current().snapshot.scenarios.cases.filter(c=>c.fixtureId!=='equipment-reviewed-order-v1').map(c=>({id:c.id,expected:c.expected.businessOutcome,command:(c.inputs.command??c.inputs) as {sku:string;units:number;zone:string}}));
    const layout=JSON.parse(await fs.readFile(join(process.cwd(),'lib/equipment-source/graph/layout.json'),'utf8')) as {positions:Record<string,{x:number;y:number}>};
    return <EquipmentHome recipes={cases} positions={layout.positions}/>;
  }catch{return <main><h1>Equipment obligations</h1><p>The exact local equipment binding is unavailable. Restore the configured fixture before continuing.</p></main>;}
}
