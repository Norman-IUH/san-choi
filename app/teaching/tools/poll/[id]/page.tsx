import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AssignmentShare } from "@/components/AssignmentShare";
import { PollStage } from "@/components/teaching/PollStage";
import { findPoll, pollState } from "@/lib/poll-server";
import { account, serverConfigured, urlFor } from "@/lib/supabase";
import "../../../../poll/poll.css";

export const metadata: Metadata = { title: "Điều khiển bình chọn", robots: { index: false, follow: false } };

export default async function PollHostPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { user }] = await Promise.all([params, account(true)]);
  const room = serverConfigured && z.uuid().safeParse(id).success ? await findPoll("id", id, user.id) : null;
  if (!room) notFound();
  const path = `/poll/${room.code}`;
  return <div className="page stack classroom-tool">
    <header className="randomizer-heading"><Link href="/teaching/tools/poll">← Bình chọn trực tiếp</Link><h1>Điều khiển bình chọn</h1></header>
    <section className="panel stack"><p>Mã tham gia <strong>{room.code}</strong></p>
      <AssignmentShare path={path} fallback={urlFor(path)} title={room.question}/>
    </section>
    <PollStage host={id} code={room.code} initial={await pollState(room, true)}/>
  </div>;
}
