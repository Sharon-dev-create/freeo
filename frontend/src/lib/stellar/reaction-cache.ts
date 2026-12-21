import { isLiked } from "./read-client";
import { stellarConfig } from "./config";
const cache=new Map<string,Promise<boolean>>();
function key(viewer:string,id:bigint){return [stellarConfig.network,stellarConfig.contractId,viewer,id.toString()].join(":");}
export function reactionFor(viewer:string,id:bigint){const k=key(viewer,id);let pending=cache.get(k);if(!pending){pending=isLiked(viewer,id);cache.set(k,pending);}return pending;}
export function invalidateReaction(viewer:string,id:bigint){cache.delete(key(viewer,id));}
export function clearReactionCache(viewer?:string){if(!viewer)cache.clear();else for(const k of cache.keys())if(k.includes(`:${viewer}:`))cache.delete(k);}
