import { equipmentResponse } from '../../../../../../../../../lib/equipment/server';
type Context={params:Promise<{id:string;runId:string;key:string}>};
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(request:Request,context:Context){const p=await context.params;return equipmentResponse(request,{requestId:p.id,runId:p.runId},undefined,p.key);}
