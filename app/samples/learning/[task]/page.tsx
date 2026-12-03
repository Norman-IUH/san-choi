import { notFound } from "next/navigation";
import Link from "next/link";
import { Player } from "@/components/Player";
import { isLearningTask, learningTask, learningTasks } from "@/lib/english-learning";
import { localPlay } from "@/lib/local-play";

export default async function EnglishTask({ params }: { params: Promise<{ task: string }> }) {
  const { task } = await params;
  if (!isLearningTask(task)) notFound();
  const { template, items } = learningTask(task);
  const { title, level } = learningTasks[task];
  return <div className="immersive-page stack">
    <Player {...localPlay(template, items)} title={title} description={level} backHref="/samples/learning"/>
    <div className="inline-actions"><Link className="button" href={`/activities/new?learning=${task}`}>Soạn từ bài mẫu</Link></div>
  </div>;
}
