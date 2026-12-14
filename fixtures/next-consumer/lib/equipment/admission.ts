import 'server-only';
import { equipmentResponse } from './server';
/** Admission shares the strict session/CSRF boundary without accepting route context as a target. */
export function admissionResponse(request:Request):Promise<Response>{return equipmentResponse(request);}
