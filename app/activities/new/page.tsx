import Link from "next/link";
import { BookOpen, FileUp, PencilLine, Sparkles } from "lucide-react";
import { account } from "@/lib/supabase";
import { Templates } from "@/components/Templates";
import { DeferredEditor as Editor } from "@/components/DeferredEditor";
import { isTemplate, templates } from "@/lib/game";
import { importDemo } from "../actions";
import { isAudioPractice, isPhonics, isReading, listeningModes, readingModes, practiceModeSchema, practiceTemplate } from "@/lib/games/practice";
import { practiceSample } from "@/lib/practice-samples";
import { readingSample } from "@/lib/reading-samples";
import { builtInMediaUrls } from "@/lib/media";
import { grammarSample, grammarTopics } from "@/lib/grammar-samples";
import { levels } from "@/lib/game";
import { isProductive, speakingModes, writingModes } from "@/lib/games/productive";
import { productiveSample } from "@/lib/productive-samples";
import { isLearningTask, learningTask, learningTasks } from "@/lib/english-learning";
import { studioProvider } from "@/lib/ai-studio-server";
export default async function Create({ searchParams }: { searchParams: Promise<{ template?: string; practice?: string; grammar?: string; open?: string; learning?: string }> }) {
  const { user } = await account(true);
  const { template, practice, grammar, open, learning } = await searchParams;
  const draftScope = `${user.id}:new:${JSON.stringify([template, practice, grammar, open, learning])}`;
  if (learning && isLearningTask(learning)) {
    const { items, template } = learningTask(learning);
    const { title, level, skill } = learningTasks[learning];
    return <div className="narrow wide stack">
      <Link className="back" href={`/samples/learning/${learning}`}>← Về bài luyện tiếng Anh</Link>
      <h1>{title}</h1>
      <Editor draftScope={draftScope} id={null} template={template} content={items} assets={builtInMediaUrls(items)}
        initial={{ title, subject: "English", description: "", grade: level, tags: skill, visibility: "private" }}/>
    </div>;
  }
  const grammarActivity = grammar ? grammarSample(grammar) : null;
  if (grammarActivity) return <div className="narrow wide stack">
    <Link className="back" href="/activities/new#grammar">← Chọn chủ điểm</Link><h1 lang="en">{grammarActivity.title}</h1>
    <Editor draftScope={draftScope} id={null} template={grammarActivity.template} practiceMode="grammar" content={grammarActivity.items}
      initial={{ title: grammarActivity.title, subject: "English", description: "", grade: grammarActivity.level, tags: "Grammar", visibility: "private" }}/>
  </div>;
  const mode = practiceModeSchema.safeParse(practice);
  if (mode.success && isProductive(mode.data)) {
    const sample = productiveSample(mode.data, open === "1" && mode.data === "short-answers");
    return <div className="narrow wide stack"><Link className="back" href="/activities/new#productive">← Chọn bài luyện</Link>
      <h1 lang="en">{sample.label}</h1>
      <Editor draftScope={draftScope} id={null} template={sample.template} practiceMode={mode.data} content={sample.items} assets={builtInMediaUrls(sample.items)}
        initial={{ title: sample.title, subject: "English", description: "", grade: sample.level, tags: sample.skill, visibility: "private" }}/>
    </div>;
  }
  if (mode.success && isReading(mode.data)) {
    const sample = readingSample(mode.data);
    return <div className="narrow wide stack"><Link className="back" href="/activities/new#reading">← Chọn bài đọc</Link>
      <h1 lang="en">{sample.modeTitle}</h1>
      <Editor draftScope={draftScope} id={null} template={sample.template} practiceMode={mode.data} content={sample.items} assets={builtInMediaUrls(sample.items)}
        initial={{ title: sample.title, subject: "English", description: "", grade: sample.level, tags: "Reading", visibility: "private" }}/>
    </div>;
  }
  if (mode.success && isAudioPractice(mode.data)) {
    const { title, item, items } = practiceSample(mode.data);
    return <div className="narrow wide stack"><Link className="back" href="/activities/new#english-practice">← Chọn bài luyện</Link>
      <h1 lang="en">{title}</h1>
      {isPhonics(mode.data) && <p className="notice">Nghe và xác nhận từng clip mẫu trước khi xuất bản. Có thể thay bằng audio của bạn.</p>}
      <Editor draftScope={draftScope} id={null} template={practiceTemplate(mode.data)} practiceMode={mode.data} content={items}
        assets={builtInMediaUrls(items)} initial={{ title, subject: "English", description: "", grade: item.english!.level!,
          tags: item.english!.skill!, visibility: "private" }}/></div>;
  }
  const provider = template && isTemplate(template) ? null : await studioProvider(user.id);
  return <div className={template ? "narrow wide" : "page"}><Link className="back" href={template ? "/activities/new" : "/activities"}>
    {template ? "← Tạo hoạt động" : "← Hoạt động của tôi"}</Link>
    {template && isTemplate(template) ? <><div className="section-head"><h1>{templates[template].title}</h1>
      <form action={importDemo}><input type="hidden" name="template" value={template}/><button className="button">Dùng nội dung mẫu</button></form></div>
      <Editor draftScope={draftScope} id={null} template={template}/></>
      : <div className="stack"><h1>Tạo hoạt động</h1>
        <nav className="creation-paths" aria-label="Cách tạo hoạt động">
          <a className="creation-path creation-manual" href="#manual"><PencilLine aria-hidden="true"/><strong>Tự soạn</strong><span>Chọn mẫu trò chơi và nhập câu hỏi.</span></a>
          <Link className="creation-path" href={provider ? "/activities/ai-studio" : "/activities/generate"}>
            <Sparkles aria-hidden="true"/><strong>{provider ? "AI Activity Studio" : "Tạo hoạt động nhanh"}</strong>
            <span>{provider ? `Duyệt gợi ý từ ${provider.label}.` : "AI đang tắt. Tạo câu từ học liệu theo quy tắc."}</span>
          </Link>
          <Link className="creation-path" href="/activities/import"><FileUp aria-hidden="true"/><strong>Nhập tài liệu</strong><span>Dùng tệp, bảng tính hoặc văn bản.</span></Link>
          <Link className="creation-path" href="/library"><BookOpen aria-hidden="true"/><strong>Thư viện tiếng Anh</strong><span>Dùng từ vựng và giáo án đã lưu.</span></Link>
        </nav>
        <section id="manual" className="stack" aria-labelledby="manual-title"><h2 id="manual-title">Chọn mẫu hoạt động</h2><Templates creator/></section>
        <section id="english-practice" className="panel stack"><h2>Luyện nghe và ngữ âm</h2>
          <div className="inline-actions">{Object.entries(listeningModes).map(([id, name]) =>
            <Link key={id} className="button" href={`/activities/new?practice=${id}`} lang="en">{name}</Link>)}</div>
        </section><section id="reading" className="panel stack"><h2>Luyện đọc</h2>
          <div className="inline-actions">{Object.entries(readingModes).map(([id, name]) =>
            <Link key={id} className="button" href={`/activities/new?practice=${id}`} lang="en">{name}</Link>)}</div>
        </section><section id="grammar" className="panel stack"><h2>Luyện ngữ pháp</h2>
          <p>Chủ điểm được Sân Chơi phân cấp cho lớp học.</p>
          {levels.map(level => <details key={level}><summary>{level}</summary><div className="inline-actions">
            {grammarTopics.filter(topic => topic.level === level).map(topic => <Link className="button" key={topic.key}
              href={`/activities/new?grammar=${topic.key}`} lang="en">{topic.title}</Link>)}
          </div></details>)}
        </section><section id="productive" className="panel stack"><h2>Luyện nói và viết</h2>
          {[speakingModes, writingModes].map((group, index) => <div className="stack" key={index}>
            <h3>{index === 0 ? "Speaking" : "Writing"}</h3><div className="inline-actions">{Object.entries(group).map(([id, name]) =>
              <Link key={id} className="button" href={`/activities/new?practice=${id}`} lang="en">{name}</Link>)}
              {index === 1 && <Link className="button" href="/activities/new?practice=short-answers&open=1">Short Answers · chấm thủ công</Link>}
            </div></div>)}
        </section></div>}</div>;
}
