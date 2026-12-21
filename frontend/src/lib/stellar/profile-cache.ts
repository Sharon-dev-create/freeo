import { getProfile } from "./read-client";
import type { ContractProfile } from "./types";
const cache=new Map<string,Promise<ContractProfile|null>>();
export function profileForAddress(address:string){let pending=cache.get(address);if(!pending){pending=getProfile(address).catch(error=>{cache.delete(address);throw error;});cache.set(address,pending);}return pending;}
export function clearProfileCache(address?:string){if(address)cache.delete(address);else cache.clear();}
