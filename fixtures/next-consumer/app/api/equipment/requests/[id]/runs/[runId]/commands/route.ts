import { equipmentResponse } from '../../../../../../../../lib/equipment/server';
type Context={params:Promise<{id:string;runId:string}>};
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(request:Request,context:Context){const p=await context.params;return equipmentResponse(request,{requestId:p.id,runId:p.runId});}
