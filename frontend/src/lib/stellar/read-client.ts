import { Address, Contract, Networks, TransactionBuilder, nativeToScVal, rpc, scValToNative, xdr } from "@stellar/stellar-sdk";
import { stellarConfig } from "./config";
import type { ContractPage, ContractPost, ContractProfile } from "./types";

const server=new rpc.Server(stellarConfig.rpcUrl);
const passphrase=stellarConfig.networkPassphrase||Networks.TESTNET;
function source(){if(!stellarConfig.readSourceAccount)throw new Error("A public read source account is required for Soroban simulation.");return stellarConfig.readSourceAccount;}
async function call(method:string,...args:xdr.ScVal[]){const account=await server.getAccount(source());const tx=new TransactionBuilder(account,{fee:"100",networkPassphrase:passphrase}).addOperation(new Contract(stellarConfig.contractId).call(method,...args)).setTimeout(30).build();const sim=await server.simulateTransaction(tx);if(rpc.Api.isSimulationError(sim))throw new Error(sim.error);if(!sim.result)throw new Error("Simulation returned no contract result.");return scValToNative(sim.result.retval);}
export async function getProfile(owner:string):Promise<ContractProfile|null>{const value=await call("get_profile",Address.fromString(owner).toScVal());return value?{owner:String(value.owner),handle:String(value.handle),bio:String(value.bio)}:null;}
export async function resolveHandle(handle:string):Promise<string|null>{const value=await call("resolve",nativeToScVal(handle,{type:"string"}));return value?String(value):null;}
export async function getPost(id:bigint):Promise<ContractPost|null>{const value=await call("get_post",nativeToScVal(id,{type:"u64"}));return value?decodePost(value):null;}
export async function getTimeline(before?:bigint,limit=10):Promise<ContractPage>{const cursor=before==null?xdr.ScVal.scvVoid():nativeToScVal(before,{type:"u64"});const value=await call("timeline",cursor,nativeToScVal(limit,{type:"u32"}));return {posts:(value.posts??[]).map(decodePost),nextBefore:value.next_before==null?null:BigInt(value.next_before)};}
function decodePost(value:unknown):ContractPost{const post=value as Record<string,unknown>;return {id:BigInt(String(post.id)),author:String(post.author),body:String(post.body),createdAt:BigInt(String(post.created_at)),replyTo:post.reply_to==null?null:BigInt(String(post.reply_to)),retracted:Boolean(post.retracted)};}
