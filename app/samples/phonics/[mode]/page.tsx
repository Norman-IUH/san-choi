import Link from "next/link";
import { notFound } from "next/navigation";
import { Player } from "@/components/Player";
import { isPhonics, practiceModeSchema } from "@/lib/games/practice";
import { localPlay } from "@/lib/local-play";
import { phonicsSample } from "@/lib/phonics-samples";

export default async function PhonicsLesson({ params }: { params: Promise<{ mode: string }> }) {
  const mode = practiceModeSchema.safeParse((await params).mode);
  if (!mode.success || !isPhonics(mode.data)) notFound();
  const { title, items } = phonicsSample(mode.data);
  return <div className="immersive-page stack">
    <Player {...localPlay("quiz", items)} title={title} description="Ngữ âm tiếng Anh · Audio tổng hợp"
      backHref="/samples/phonics"/>
    <div className="inline-actions"><Link className="button" href={`/activities/new?practice=${mode.data}`}>Dùng mẫu trong Editor</Link></div>
  </div>;
}
