import Link from "next/link";
import { Player } from "@/components/Player";
import { RandomizerWheel } from "@/components/randomizer/RandomizerWheel";
import { StudentPicker } from "@/components/randomizer/StudentPicker";
import { ClassroomTimer } from "@/components/teaching/ClassroomTimer";
import { LessonPresentation } from "@/components/teaching/LessonPresentation";
import { PollStage } from "@/components/teaching/PollStage";
import { TeamScoreboard } from "@/components/teaching/TeamScoreboard";
import { VirtualDice } from "@/components/teaching/VirtualDice";
import { classroomPages } from "@/lib/classroom-server";
import { contentSchema } from "@/lib/game";
import { lessonPhases, lessonTools, type LessonPlan, type LessonStep } from "@/lib/lesson-plan";
import { lessonActivity } from "@/lib/lesson-plan-server";
import { localPlay } from "@/lib/local-play";
import { mediaUrls } from "@/lib/media-server";
import { findPoll, pollState } from "@/lib/poll-server";
import { type database, serverConfigured } from "@/lib/supabase";
import "../../teaching/randomizer/randomizer.css";
import "../../teaching/randomizer/wheel/wheel.css";
import "../../teaching/randomizer/picker/picker.css";
import "../../teaching/tools/tools.css";
import "../../poll/poll.css";

export async function InteractiveLesson({ id, title, plan, stepId, db, owner }: {
  id: string; title: string; plan: LessonPlan; stepId?: string; db: Awaited<ReturnType<typeof database>>; owner: string;
}) {
  const needsRoster = plan.steps.some(step => step.kind === "tool" && ["wheel", "picker"].includes(step.source));
  const classrooms = needsRoster ? await classroomPages((start, end) => db.from("classrooms").select("id,name")
    .eq("owner_id", owner).is("archived_at", null).order("name").order("id").range(start, end)) : [];

  async function content(step: LessonStep) {
    if (step.kind === "tool") {
      if (step.source === "timer") return <ClassroomTimer standalone={false}/>;
      if (step.source === "wheel") return <div className="lesson-randomizer"><RandomizerWheel classrooms={classrooms} embedded/></div>;
      if (step.source === "picker") return <div className="lesson-randomizer"><StudentPicker classrooms={classrooms} embedded/></div>;
      if (step.source === "dice") return <VirtualDice standalone={false}/>;
      if (step.source === "scoreboard") return <TeamScoreboard standalone={false}/>;
      const poll = serverConfigured && step.pollId ? await findPoll("id", step.pollId, owner) : null;
      return poll ? <div className="stack"><Link className="button" href={`/teaching/tools/poll/${poll.id}`} target="_blank">Mở mã và QR bình chọn</Link>
        <PollStage host={poll.id} code={poll.code} initial={await pollState(poll, true)}/></div> :
        <p className="notice">Bình chọn không còn khả dụng.</p>;
    }
    const activity = await lessonActivity(db, owner, step);
    if (!activity || !contentSchema(activity.template).safeParse(activity.items).success) return <p>Hoạt động chưa có nội dung dùng được.</p>;
    return <Player title={activity.title} mediaScope={activity.activityId ? { source: "activity", id: activity.activityId } : undefined}
      {...localPlay(activity.template, activity.items, await mediaUrls(activity.items, owner))}/>;
  }

  const steps = await Promise.all(plan.steps.map(async step => ({
    id: step.id, label: `${step.kind === "tool" ? lessonTools[step.source] : lessonPhases[step.phase]} · ${step.minutes} phút`,
    persistent: step.kind === "tool", content: await content(step),
  })));
  const index = Math.max(0, steps.findIndex(step => step.id === stepId));
  return <div className="page stack classroom-tool">
    <header className="randomizer-heading"><Link href={`/library/${id}`}>← Giáo án</Link><h1>{title}</h1></header>
    <LessonPresentation initial={index} steps={steps}/>
  </div>;
}
