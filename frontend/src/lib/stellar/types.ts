export type ContractProfile = { owner:string; handle:string; bio:string };
export type ContractPost = { id:bigint; author:string; body:string; createdAt:bigint; replyTo:bigint|null; retracted:boolean };
export type ContractPage = { posts:ContractPost[]; nextBefore:bigint|null };
