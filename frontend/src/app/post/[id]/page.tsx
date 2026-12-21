"use client";
import { useCallback,useEffect,useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Composer } from "@/components/posts/composer";
import { Identicon } from "@/components/ui/identicon";
import { RetractControl } from "@/components/social/retract-control";
import { useWallet } from "@/providers/wallet-provider";
import { formatPublicationTime,getConversation,getPost,profileForAddress } from "@/lib/stellar";
import type { ContractPost,ContractProfile } from "@/lib/stellar";
export default function PostDetail({ params }: { params: Promise<{ id: string }> }) {
  const wallet = useWallet();
  const [post, setPost] = useState<ContractPost | null>(null);
  const [profile, setProfile] = useState<ContractProfile | null>(null);
  const [replies, setReplies] = useState<Array<{ post: ContractPost; profile: ContractProfile | null }>>([]);
  const [error, setError] = useState("");
  const [replyTo, setReplyTo] = useState<bigint | null>(null);
  const [incomplete, setIncomplete] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const { id } = await params;
    let postId: bigint;

    try {
      postId = BigInt(id);
      if (postId < BigInt(1)) {
        throw new Error();
      }
    } catch {
      setError("This post ID is invalid.");
      return;
    }

    try {
      const value = await getPost(postId);
      if (!value) {
        setError("This post does not exist.");
        return;
      }

      const thread = await getConversation(postId);
      const author = await profileForAddress(value.author);
      const resolved = await Promise.all(
        thread.posts
          .filter((item) => item.id !== value.id)
          .map(async (item) => ({
            post: item,
            profile: await profileForAddress(item.author),
          })),
      );

      setPost(value);
      setProfile(author);
      setReplies(resolved);
      setIncomplete(!thread.complete);
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load this post.");
    }
  }, [params]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl">
          <Link href="/square">← Back to The Open Square</Link>
          <div role="alert" className="mt-8 rounded-card border border-line p-6">
            {error}
          </div>
        </div>
      </AppShell>
    );
  }

  if (!post) {
    return (
      <AppShell>
        <div className="mx-auto max-w-2xl">
          <Link href="/square">← Back to The Open Square</Link>
          <div className="mt-8 rounded-card border border-line p-6 text-muted">
            Loading post from Stellar Testnet…
          </div>
        </div>
      </AppShell>
    );
  }

  const time = formatPublicationTime(post.createdAt);
  const canRetract = wallet.address === post.author && !post.retracted;

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl">
        <Link href="/square" className="text-sm text-muted">
          ← Back to The Open Square
        </Link>
        <article className="mt-8 rounded-card border border-line bg-[var(--color-card)] p-6">
          <div className="flex items-center gap-3">
            <Identicon seed={post.author} label="Author identicon" />
            <div>
              <Link href={profile ? "/profile/" + profile.handle : "#"} className="font-semibold">
                {profile ? "@" + profile.handle : post.author.slice(0, 8) + "…"}
              </Link>
              <p className="text-sm text-muted">
                <time dateTime={time.full} title={time.full}>
                  {time.relative}
                </time>
              </p>
            </div>
          </div>
          <p className="mt-6 whitespace-pre-wrap break-words text-lg leading-8">
            {post.retracted
              ? "This post was retracted. Historical blockchain records may remain accessible."
              : post.body}
          </p>
          {post.replyTo !== null && (
            <p className="mt-5 text-sm text-muted">
              Reply to{" "}
              <Link className="underline" href={"/post/" + post.replyTo.toString()}>
                post {post.replyTo.toString()}
              </Link>
            </p>
          )}
          <p className="mt-6 border-t border-line pt-4 font-mono text-xs text-muted">
            Public on-chain record · post ID {post.id.toString()}
          </p>
          {canRetract && (
            <div className="mt-5">
              <RetractControl
                id={post.id.toString()}
                author={post.author}
                onRetracted={async () => {
                  setRefreshing(true);
                  await load();
                  setRefreshing(false);
                }}
              />
            </div>
          )}
          {!post.retracted && (
            <Button onClick={() => setReplyTo(post.id)} className="mt-5">
              Reply
            </Button>
          )}
          {refreshing && (
            <p role="status" className="mt-2 text-sm text-muted">
              Refreshing post and conversation…
            </p>
          )}
        </article>

        <section className="mt-10">
          <h2 className="font-display text-2xl font-bold">Conversation</h2>
          {incomplete && (
            <p className="mt-2 text-sm text-muted">
              This conversation is based on a bounded timeline scan and may be incomplete.
            </p>
          )}
          {!replies.length && (
            <p className="mt-5 text-sm text-muted">
              No replies yet. Start the conversation.
            </p>
          )}
          <div className="mt-6 space-y-7">
            {replies.map(({ post: item, profile: itemProfile }) => {
              const itemTime = formatPublicationTime(item.createdAt);
              const canRetractReply = wallet.address === item.author && !item.retracted;

              return (
                <article key={item.id.toString()} className="border-l-2 border-line pl-5">
                  <div className="flex items-center gap-3">
                    <Identicon seed={item.author} label="Reply author identicon" size="sm" />
                    <div>
                      <Link
                        href={itemProfile ? "/profile/" + itemProfile.handle : "#"}
                        className="font-semibold"
                      >
                        {itemProfile
                          ? "@" + itemProfile.handle
                          : item.author.slice(0, 8) + "…"}
                      </Link>
                      <p className="text-xs text-muted">
                        <time dateTime={itemTime.full} title={itemTime.full}>
                          {itemTime.relative}
                        </time>
                      </p>
                    </div>
                  </div>
                  <Link
                    href={"/post/" + item.id.toString()}
                    className="mt-3 block whitespace-pre-wrap break-words leading-7"
                  >
                    {item.retracted
                      ? "This reply was retracted. Historical blockchain records may remain accessible."
                      : item.body}
                  </Link>
                  <div className="mt-3 flex items-center gap-4 text-xs text-muted">
                    <button
                      onClick={() => setReplyTo(item.id)}
                      disabled={item.retracted}
                      className="font-semibold disabled:opacity-40"
                    >
                      Reply
                    </button>
                    <Link href={"/post/" + item.id.toString()}>
                      Open post
                    </Link>
                    {canRetractReply && (
                      <RetractControl
                        id={item.id.toString()}
                        author={item.author}
                        onRetracted={async () => {
                          setRefreshing(true);
                          await load();
                          setRefreshing(false);
                        }}
                      />
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <Composer
          open={replyTo !== null}
          onClose={() => setReplyTo(null)}
          onPublished={() => {
            setReplyTo(null);
            void load();
          }}
          replyTo={replyTo ?? undefined}
        />
      </div>
    </AppShell>
  );
}
