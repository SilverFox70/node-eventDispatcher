import type { NodeChange } from '@xyflow/react';
type Measurements=Readonly<Record<string,Readonly<{width:number;height:number}>>>;
/** Retain measured sizes across controlled saved-view refreshes; never edit positions or selection. */
export function equipmentMeasurements(previous:Measurements,changes:readonly NodeChange[]):Measurements {
  let next=previous;
  for(const change of changes){
    if(change.type!=='dimensions'||!change.dimensions)continue;
    const size=change.dimensions,old=next[change.id];
    if(old?.width===size.width&&old?.height===size.height)continue;
    next={...next,[change.id]:size};
  }
  return next;
}
