import { Contract, Networks, Transaction, TransactionBuilder, nativeToScVal, rpc, xdr } from "@stellar/stellar-sdk";
import { stellarConfig } from "./config";
import { friendlyStellarError } from "./errors";

export type TransactionPhase="preparing"|"simulating"|"awaiting-wallet"|"submitting"|"awaiting-confirmation"|"confirmed"|"rejected"|"failed"|"confirmation-unavailable";
export type TransactionState={phase:TransactionPhase;hash?:string;message?:string;explorerUrl?:string};
export type ContractArg={value:unknown;type:"address"|"string"|"u64"|"u32"|"bool"|"void"};
export type MutationRequest={method:string;args?:ContractArg[]};
let transactionInFlight=false;
export type TransactionResult=TransactionState;
export class TransactionService{
  private readonly server=new rpc.Server(stellarConfig.rpcUrl);
  private readonly passphrase=stellarConfig.networkPassphrase||Networks.TESTNET;
  async execute(request:MutationRequest,address:string,onState:(state:TransactionState)=>void):Promise<TransactionState>{
    if(transactionInFlight)throw new Error("A wallet transaction is already pending.");
    transactionInFlight=true;
    try{
      onState({phase:"preparing"});
      if(!address)throw new Error("Connect a wallet before continuing.");
      const freighter=await import("@stellar/freighter-api");
      const network=await freighter.getNetworkDetails();
      if(network.error)throw new Error(network.error.message);
      if(network.networkPassphrase!==this.passphrase)throw new Error("Freighter is not connected to Stellar Testnet.");
      const account=await this.server.getAccount(address);
      const args=(request.args??[]).map(toScVal);
      const operation=new Contract(stellarConfig.contractId).call(request.method,...args);
      const transaction=new TransactionBuilder(account,{fee:"100",networkPassphrase:this.passphrase}).addOperation(operation).setTimeout(30).build();
      onState({phase:"simulating"});
      const simulation=await this.server.simulateTransaction(transaction);
      if(rpc.Api.isSimulationError(simulation))throw new Error(simulation.error);
      const prepared=await this.server.prepareTransaction(transaction);
      const preparedHash=prepared.hash().toString("hex");
      onState({phase:"awaiting-wallet"});
      const signed=await freighter.signTransaction(prepared.toXDR(),{networkPassphrase:this.passphrase,address});
      if(signed.error)throw new Error(signed.error.message);
      const signedTransaction=TransactionBuilder.fromXDR(signed.signedTxXdr,this.passphrase) as Transaction;
      const signedSource=(signedTransaction as Transaction & {source?:string}).source;
      if(signedSource && signedSource!==address)throw new Error("The signed transaction account does not match the connected wallet.");
      if(signedTransaction.hash().toString("hex")!==preparedHash)throw new Error("The wallet returned a modified transaction.");
      onState({phase:"submitting"});
      const submitted=await this.server.sendTransaction(signedTransaction);
      if(submitted.status==="ERROR")throw new Error(typeof submitted.errorResult==="string"?submitted.errorResult:"Stellar rejected the transaction.");
      const hash=submitted.hash;
      onState({phase:"awaiting-confirmation",hash,explorerUrl:explorerUrl(hash)});
      const confirmed=await this.server.pollTransaction(hash,{attempts:10});
      if(confirmed.status==="SUCCESS"){const state={phase:"confirmed" as const,hash,explorerUrl:explorerUrl(hash)};onState(state);return state;}
      if(confirmed.status==="NOT_FOUND"){const state={phase:"confirmation-unavailable" as const,hash,message:"The transaction was submitted, but confirmation is temporarily unavailable.",explorerUrl:explorerUrl(hash)};onState(state);return state;}
      throw new Error("The transaction failed during ledger execution.");
    }catch(error){const message=error instanceof Error?error.message:"Wallet transaction failed.";const rejected=/reject|declin|denied|cancel/i.test(message);const state={phase:rejected?"rejected":"failed" as TransactionPhase,message:rejected?"Wallet authorization was declined.":friendlyStellarError(error)};onState(state);return state;}
    finally{transactionInFlight=false;}
  }
}
function toScVal(arg:ContractArg):xdr.ScVal{if(arg.type==="void")return xdr.ScVal.scvVoid();return nativeToScVal(arg.value,{type:arg.type});}
function explorerUrl(hash:string){return `https://stellar.expert/explorer/testnet/tx/${encodeURIComponent(hash)}`;}
