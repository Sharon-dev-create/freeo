import { describe,expect,it,vi } from "vitest";
const { getPost }=vi.hoisted(()=>({getPost:vi.fn()}));
vi.mock("./read-client",()=>({getPost}));
vi.mock("./config",()=>({stellarConfig:{contractId:"C",network:"testnet",rpcUrl:"rpc"}}));
import { verifyPostRecord } from "./verification";
const post={id:9007199254740993n,author:"G",body:"hello",createdAt:12n,replyTo:null,retracted:false};
describe("independent post verification",()=>{it("matches lossless records",async()=>{getPost.mockResolvedValue(post);expect((await verifyPostRecord(post)).status).toBe("record-matches")});it("distinguishes mismatches and unavailable records",async()=>{getPost.mockResolvedValue({...post,body:"different"});expect((await verifyPostRecord(post)).status).toBe("record-differs");getPost.mockResolvedValue(null);expect((await verifyPostRecord(post)).status).toBe("record-unavailable")});it("reports RPC failures",async()=>{getPost.mockRejectedValue(new Error("RPC offline"));const result=await verifyPostRecord(post);expect(result.status).toBe("verification-failed");expect(result.message).toContain("RPC offline")})});
