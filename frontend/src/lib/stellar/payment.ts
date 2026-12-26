import { Asset, Horizon, Memo, Networks, Operation, StrKey, Transaction, TransactionBuilder } from "@stellar/stellar-sdk";
import { stellarConfig } from "./config";
import { friendlyStellarError } from "./errors";
import { getProfile } from "./read-client";
import { appreciationMemo } from "./appreciation-counts";

export type AppreciationAmount={stroops:bigint;display:string};
export type AppreciationPhase="preparing"|"awaiting-wallet"|"submitting"|"awaiting-confirmation"|"confirmed"|"rejected"|"failed"|"confirmation-unavailable";
export type AppreciationState={phase:AppreciationPhase;hash?:string;message?:string;explorerUrl?:string};
let paymentInFlight=false;
type PaymentStage="wallet validation"|"recipient lookup"|"recipient account lookup"|"sender account lookup"|"fee retrieval"|"transaction construction"|"wallet signing"|"transaction submission";
class PaymentStageError extends Error { constructor(readonly stage:PaymentStage, readonly cause:unknown){super(`${stage} failed: ${safePaymentError(cause)}`);} }
function safePaymentError(reason:unknown){if(reason instanceof Error)return reason.message;if(reason&&typeof reason==="object"&&"message" in reason)return String(reason.message);return "Unknown error";}
function diagnose(stage:PaymentStage,event:"started"|"passed"|"failed",reason?:unknown){if(process.env.NEXT_PUBLIC_FREEO_PAYMENT_DIAGNOSTICS==="true"){const detail=reason?{errorClass:reason instanceof Error?reason.constructor.name:typeof reason,error:safePaymentError(reason)}:{};console.info(`[Freeo Appreciate] ${stage} ${event}`,detail);}}
async function paymentStage<T>(stage:PaymentStage,work:()=>Promise<T>):Promise<T>{diagnose(stage,"started");try{const result=await work();diagnose(stage,"passed");return result;}catch(reason){diagnose(stage,"failed",reason);throw new PaymentStageError(stage,reason);}}

export function parseXlmAmount(input:string):AppreciationAmount {
  if(!/^\d+(?:\.\d{1,7})?$/.test(input.trim())) throw new Error("Enter a positive XLM amount with at most 7 decimal places.");
  const[whole,fraction=""]=input.trim().split("."); const stroops=BigInt(whole)*10000000n+BigInt(fraction.padEnd(7,"0"));
  if(stroops<=0n) throw new Error("The appreciation amount must be greater than zero.");
  if(stroops>9223372036854775807n) throw new Error("The appreciation amount is too large.");
  return {stroops,display:`${whole}.${fraction.padEnd(7,"0")}`.replace(/\.0+$/,"")};
}
export function stroopsToXlm(stroops:bigint):string { if(stroops<0n)throw new Error("Stroops cannot be negative.");const whole=stroops/10000000n;const fraction=(stroops%10000000n).toString().padStart(7,"0").replace(/0+$/,"");return fraction?`${whole}.${fraction}`:whole.toString(); }
export function assertPaymentRecipient(sender:string,recipient:string){if(!StrKey.isValidEd25519PublicKey(recipient))throw new Error("This profile does not have a valid Stellar account address.");if(sender===recipient)throw new Error("You cannot send appreciation to your own account.");}

export class AppreciationService {
  private readonly horizon=new Horizon.Server(stellarConfig.horizonUrl);
  private readonly passphrase=stellarConfig.networkPassphrase||Networks.TESTNET;
  async execute(sender:string,recipient:string,amount:AppreciationAmount,onState:(state:AppreciationState)=>void,postId?:bigint):Promise<AppreciationState>{
    if(paymentInFlight)throw new Error("An appreciation payment is already pending."); paymentInFlight=true;
    const run=()=>this.executeUnlocked(sender,recipient,amount,onState,postId);
    try {
      const locks=typeof navigator!=="undefined"?navigator.locks:undefined;
      if(locks)return await locks.request(`freeo:appreciation:${stellarConfig.network}:${sender}`,{ifAvailable:true},lock=>lock?run():Promise.reject(new Error("An appreciation payment is already pending in another Freeo tab.")));
      return await run();
    } finally { paymentInFlight=false; }
  }
  private async executeUnlocked(sender:string,recipient:string,amount:AppreciationAmount,onState:(state:AppreciationState)=>void,postId?:bigint):Promise<AppreciationState>{
    try {
      assertPaymentRecipient(sender,recipient); diagnose("wallet validation","passed");
      const profile=await paymentStage("recipient lookup",()=>getProfile(recipient)); if(!profile||profile.owner!==recipient)throw new Error("The recipient profile could not be verified from Stellar.");
      onState({phase:"preparing"}); const wallet=await import("@stellar/varial-sdk"); const network=await paymentStage("wallet validation",()=>wallet.getNetworkDetails());
      if(network.error)throw new Error(network.error.message); if(!network.networkPassphrase)throw new Error("Varial network information is unavailable. Retry the wallet connection."); if(network.networkPassphrase!==this.passphrase)throw new Error("Varial is not connected to Stellar Testnet.");
      const account=await paymentStage("sender account lookup",()=>this.horizon.loadAccount(sender)); await paymentStage("recipient account lookup",()=>this.horizon.loadAccount(recipient)); const fee=await paymentStage("fee retrieval",()=>this.horizon.fetchBaseFee());
      const operation=Operation.payment({destination:recipient,asset:Asset.native(),amount:stroopsToXlm(amount.stroops)});
      const builder=new TransactionBuilder(account,{fee:String(fee),networkPassphrase:this.passphrase}).addOperation(operation); if(postId!==undefined)builder.addMemo(Memo.text(appreciationMemo(postId))); const prepared=await paymentStage("transaction construction",async()=>builder.setTimeout(30).build()); const preparedHash=prepared.hash().toString("hex");
      onState({phase:"awaiting-wallet"}); diagnose("wallet signing","started"); const signed=await paymentStage("wallet signing",()=>wallet.signTransaction(prepared.toXDR(),{address:sender,networkPassphrase:this.passphrase}));
      if(signed.error)throw new Error(signed.error.message); if(!signed.signedTxXdr||signed.signerAddress!==sender)throw new Error("The wallet signer does not match the connected account.");
      const signedTransaction=TransactionBuilder.fromXDR(signed.signedTxXdr,this.passphrase) as Transaction; if(signedTransaction.hash().toString("hex")!==preparedHash)throw new Error("The wallet returned a modified payment transaction.");
      onState({phase:"submitting"}); const submitted=await paymentStage("transaction submission",()=>this.horizon.submitTransaction(signedTransaction)); const hash=submitted.hash; const explorerUrl=`https://stellar.expert/explorer/${stellarConfig.network}/tx/${encodeURIComponent(hash)}`;
      onState({phase:"awaiting-confirmation",hash,explorerUrl});
      for(let attempt=0;attempt<10;attempt++) { try { const result=await this.horizon.transactions().transaction(hash).call(); if(result.successful){const state={phase:"confirmed" as const,hash,explorerUrl};onState(state);return state;} throw new Error("The payment failed during ledger execution."); } catch { if(attempt===9){const state={phase:"confirmation-unavailable" as const,hash,explorerUrl,message:"The payment was submitted, but confirmation is temporarily unavailable. Check the transaction before trying again."};onState(state);return state;} await new Promise(resolve=>setTimeout(resolve,1000)); } }
      throw new Error("Confirmation was not available.");
    } catch(reason) { const message=reason instanceof PaymentStageError?reason.message:(reason instanceof Error?reason.message:"Appreciation payment failed.");const rejected=/reject|declin|denied|cancel/i.test(message);const userMessage=rejected?"Wallet authorization was declined.":reason instanceof PaymentStageError?message:friendlyStellarError(reason);const state={phase:rejected?"rejected" as const:"failed" as const,message:userMessage};onState(state);return state; }
  }
}
