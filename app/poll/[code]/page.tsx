import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { liveCode } from "@/lib/live";
import { findPoll, pollState, pollToken } from "@/lib/poll-server";
import { serverConfigured } from "@/lib/supabase";
import { PollStage } from "@/components/teaching/PollStage";
import "../poll.css";

export const metadata: Metadata = { title: "Phiếu bình chọn", robots: { index: false, follow: false } };

export default async function GuestPollPage({ params }: { params: Promise<{ code: string }> }) {
  const code = liveCode.safeParse((await params).code);
  const room = serverConfigured && code.success ? await findPoll("code", code.data) : null;
  if (!room) notFound();
  const initial = await pollState(room, false, await pollToken(room.code));
  return <div className="narrow stack"><h1>Phiếu bình chọn</h1>
    <PollStage code={room.code} requiresCode={Boolean(room.classroom_id)} initial={initial}/>
  </div>;
}
