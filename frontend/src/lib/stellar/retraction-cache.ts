const retracted=new Set<string>();
const listeners=new Set<(id:string)=>void>();
export function markRetracted(id:string){retracted.add(id);for(const listener of listeners)listener(id);}
export function isRetracted(id:string){return retracted.has(id);}
export function subscribeRetractions(listener:(id:string)=>void){listeners.add(listener);return()=>listeners.delete(listener);}
