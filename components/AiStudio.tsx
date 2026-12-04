"use client";

import { useState, useTransition } from "react";
import { listStudioLessons, loadStudioLesson, suggestStudioQuestions } from "@/app/activities/ai-studio/actions";
import { generatorSkills } from "@/lib/activity-generator";
import { studioCount, studioItems, studioLevels, studioOperations, studioPromptSettings, studioQuestion, studioTemplates, studioTextLimit, studioWorkingLimit,
  type StudioEdit, type StudioQuestion, type StudioRequest, type StudioSettings } from "@/lib/ai-studio";
import type { ImportSheet } from "@/lib/document-import";
import { templates } from "@/lib/game";
import { difficultyLabels } from "@/lib/vocabulary-bank";
import { DeferredEditor as Editor, prepareEditor } from "./DeferredEditor";
import { EditorDraftRecovery } from "./EditorDraftRecovery";
import { readEditorDraft } from "./editor-draft";
import { useClientReady } from "./useClientReady";

type Proposal = { question: StudioQuestion; replace?: number };
const defaultSettings: StudioSettings = { level: "Pre-A1", skill: "Vocabulary", template: "quiz", difficulty: "gentle", count: 10, language: "English" };

function QuestionContent({ question }: { question: StudioQuestion }) {
  return <>
    <p><strong>{question.prompt}</strong></p>
    {question.options.length > 0 && <ul>{question.options.map(option => <li key={option}>{option}</li>)}</ul>}
    <p>Đáp án · {question.answer}</p>
    {question.example && <p>Ví dụ · {question.example}</p>}
    {question.explanation && <p>Giải thích · {question.explanation}</p>}
  </>;
}

export function AiStudio({ draftScope }: { draftScope: string }) {
  const ready = useClientReady();
  const [pending, start] = useTransition();
  const [title, setTitle] = useState("Hoạt động AI");
  const [overrides, setOverrides] = useState<Partial<StudioSettings>>({});
  const [source, setSource] = useState<StudioRequest["source"]>("prompt");
  const [material, setMaterial] = useState("");
  const [sheets, setSheets] = useState<ImportSheet[]>([]);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [lesson, setLesson] = useState("");
  const [lessonQuestions, setLessonQuestions] = useState<StudioQuestion[]>([]);
  const [lessons, setLessons] = useState<{ id: string; title: string }[] | null>(null);
  const [warning, setWarning] = useState("");
  const [error, setError] = useState("");
  const [questions, setQuestions] = useState<StudioQuestion[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [operation, setOperation] = useState<StudioEdit>("regenerate");
  const [editing, setEditing] = useState(false);
  const settings = { ...defaultSettings, ...(source === "prompt" && studioPromptSettings(material)), ...overrides };
  const acceptedItems = questions.length ? studioItems(settings, questions) : null;
  const hasWork = Boolean(questions.length || proposals.length);
  const busy = !ready || pending;
  const choices = templates[settings.template].kind === "choice";

  function update<T extends keyof StudioSettings>(key: T, value: StudioSettings[T]) {
    setOverrides(current => ({ ...current, [key]: value, ...(key === "skill" && { template: "quiz" }) }));
  }

  function updateMaterial(value: string) {
    setMaterial(value);
    setError("");
  }

  function chooseSheet(sources: ImportSheet[], index: number) {
    const sheet = sources[index];
    const excerpt = [sheet.passage, ...sheet.rows.map(row => row.join(" | "))].filter(Boolean).join("\n");
    setSheetIndex(index);
    setWarning(excerpt.length > studioTextLimit ? "Đang xem phần trích đầu tiên. Có thể thay bằng đoạn ngắn bạn muốn gửi." : "");
    updateMaterial(excerpt.slice(0, studioTextLimit));
  }

  function request(operationName: StudioRequest["operation"], index?: number) {
    setError("");
    start(async () => {
      try {
        const result = await suggestStudioQuestions({ settings, source, operation: operationName,
          material: index === undefined ? material : "",
          existing: questions.filter((_, position) => position !== index).map(question => question.prompt),
          question: index === undefined ? undefined : questions[index],
        });
        if (!result.proposals) { setError(result.error); return; }
        prepareEditor();
        setProposals(result.proposals.map(question => ({ question, replace: index })));
      } catch {
        setError("Phiên làm việc hoặc dịch vụ AI gián đoạn. Hãy tải lại trang hoặc dùng Tạo hoạt động nhanh.");
      }
    });
  }

  function accept(selected: Proposal[]) {
    const replacements = new Map(selected.filter(proposal => proposal.replace !== undefined)
      .map(proposal => [proposal.replace, proposal.question]));
    const next = [...questions.map((question, position) => replacements.get(position) ?? question),
      ...selected.filter(proposal => proposal.replace === undefined).map(proposal => proposal.question)];
    if (next.length > studioWorkingLimit || !studioItems(settings, next)) {
      setError("Không thể thêm câu trùng hoặc vượt số câu tối đa.");
      return;
    }
    setQuestions(next);
    setProposals(current => current.filter(proposal => !selected.includes(proposal)));
    setError("");
  }

  function editQuestion(index: number, form: FormData) {
    const revised = studioQuestion.safeParse({
      ...questions[index], prompt: form.get("prompt"), answer: form.get("answer"),
      options: choices ? String(form.get("options")).split("\n").map(line => line.trim()).filter(Boolean) : [],
    });
    const next = questions.map((question, position) => position === index ? revised.data ?? question : question);
    if (!revised.success || !studioItems(settings, next)) {
      setError("Hãy kiểm tra câu trùng, đáp án và các lựa chọn. Đáp án trắc nghiệm phải có trong danh sách lựa chọn.");
      return;
    }
    setQuestions(next);
    setError("");
  }

  if (editing && acceptedItems) return <>
    <div><button className="button" type="button" onClick={() => setEditing(false)}>← Về bản duyệt AI</button></div>
    <Editor draftScope={draftScope} keepSeed id={null} template={settings.template} content={acceptedItems} initial={{ title, subject: "English",
      description: "", grade: settings.level, tags: settings.skill, visibility: "private" }}/>
  </>;

  return <EditorDraftRecovery scope={draftScope}>
    <fieldset className="panel stack studio-composer" disabled={busy} aria-label="Tạo câu hỏi">
      {source === "prompt" && <label>Bạn muốn tạo bài gì?
        <textarea rows={4} maxLength={studioTextLimit} value={material}
          placeholder="Tạo 10 câu trắc nghiệm A1 về đồ vật trong lớp học."
          onChange={event => updateMaterial(event.target.value)}/></label>}
      <details className="studio-settings">
      <summary>Tùy chọn và nguồn học liệu</summary>
      <div className="form-grid">
        <label>Nguồn<select value={source} onChange={event => {
          const next = event.target.value as StudioRequest["source"];
          setSource(next);
          setSheets([]); setLesson(""); setLessonQuestions([]); setWarning(""); updateMaterial("");
          if (next === "lesson" && !lessons) start(async () => {
            try {
              const rows = await listStudioLessons();
              if (!rows) setError("Chưa tải được giáo án. Hãy chọn lại nguồn hoặc dùng học liệu khác.");
              else setLessons(rows);
            } catch { setError("Chưa tải được giáo án. Hãy chọn lại nguồn hoặc dùng học liệu khác."); }
          });
        }}>
          <option value="prompt">Chủ đề hoặc yêu cầu</option><option value="document">Tài liệu</option>
          <option value="words">Danh sách từ vựng</option><option value="lesson">Giáo án đã lưu</option>
        </select></label>
        <label>CEFR<select value={settings.level} onChange={event => update("level", event.target.value as StudioSettings["level"])}>
          {studioLevels.map(level => <option key={level}>{level}</option>)}</select></label>
        <label>Kỹ năng<select value={settings.skill} disabled={hasWork} onChange={event => update("skill", event.target.value as StudioSettings["skill"])}>
          {generatorSkills.map(skill => <option key={skill}>{skill}</option>)}</select></label>
        <label>Độ khó<select value={settings.difficulty} onChange={event => update("difficulty", event.target.value as StudioSettings["difficulty"])}>
          {Object.entries(difficultyLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label>Mẫu trò chơi<select value={settings.template} disabled={hasWork} onChange={event => update("template", event.target.value as StudioSettings["template"])}>
          {studioTemplates.filter(template => settings.skill === "Vocabulary" || !["match-up", "flash-cards"].includes(template))
            .map(template => <option key={template} value={template}>{templates[template].title}</option>)}</select></label>
        <label>Số câu mỗi lượt<input type="number" min={1} max={studioCount} value={settings.count || ""}
          onChange={event => update("count", Number(event.target.value))}/></label>
        <label>Ngôn ngữ đầu ra<select value={settings.language} onChange={event => update("language", event.target.value as StudioSettings["language"])}>
          <option value="English">Tiếng Anh</option><option value="Vietnamese">Tiếng Việt</option></select></label>
      </div>
      </details>
      {source === "document" && <>
        <label>Tệp tham khảo<input type="file" accept=".docx,.xlsx,.csv,.pdf,.txt" onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          updateMaterial(""); setSheets([]); setWarning("");
          start(async () => {
            try {
              const { readDocument } = await import("@/lib/document-files");
              const result = await readDocument(file);
              setSheets(result.sheets);
              chooseSheet(result.sheets, 0);
              if (result.warning) setWarning(result.warning);
            } catch (cause) { setError(cause instanceof Error ? cause.message : "Không đọc được tài liệu."); }
          });
        }}/></label>
        {sheets.length > 1 && <label>Bảng hoặc sheet<select value={sheetIndex} onChange={event => chooseSheet(sheets, Number(event.target.value))}>
          {sheets.map((sheet, index) => <option key={index} value={index}>{sheet.name}</option>)}</select></label>}
      </>}
      {source === "lesson" && <><label>Giáo án<select value={lesson} onChange={event => {
        const id = event.target.value;
        setLesson(id); setLessonQuestions([]); updateMaterial("");
        if (!id) return;
        start(async () => {
          try {
            const result = await loadStudioLesson(id);
            if (result.material) { updateMaterial(result.material); setLessonQuestions(result.questions ?? []); }
            else setError(result.error ?? "Không mở được giáo án.");
          } catch { setError("Không mở được giáo án."); }
        });
      }}><option value="">Chọn giáo án</option>{lessons?.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}</select></label>
      {!!lessonQuestions.length && <div><button className="button" type="button" disabled={!!proposals.length} onClick={() => {
        const compatible = lessonQuestions.filter(question => studioItems(settings, [question])).slice(0, studioWorkingLimit);
        if (!compatible.length) { setError("Hãy chọn mẫu phù hợp với các câu có sẵn trong giáo án."); return; }
        setError(""); setProposals(compatible.map(question => ({ question })));
      }}>Xem câu có sẵn trong giáo án</button></div>}</>}
      {source !== "prompt" && <label>{source === "words" ? "Từ vựng, mỗi dòng một từ hoặc từ | nghĩa" : "Trích đoạn để tạo câu"}
        <textarea rows={5} maxLength={studioTextLimit} value={material} onChange={event => updateMaterial(event.target.value)}/></label>}
      {warning && <p role="status" className="notice">{warning}</p>}
      <div><button className="button primary" type="button" disabled={!material.trim() || !!proposals.length || settings.count < 1 ||
        settings.count > studioCount || questions.length + settings.count > studioWorkingLimit}
        onClick={() => request(questions.length ? "expand" : "generate")}>{questions.length ? "Mở rộng thêm câu" : `Tạo ${settings.count || ""} câu hỏi`}</button></div>
    </fieldset>

    {pending && <p role="status">Đang xử lý yêu cầu…</p>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {!!proposals.length && <section className="panel stack" aria-label="Gợi ý chờ duyệt">
      <div className="section-head"><h2>Gợi ý chờ duyệt</h2>
        {proposals.length > 1 && <button className="button primary" type="button" disabled={busy}
          onClick={() => accept(proposals)}>Chấp nhận tất cả ({proposals.length})</button>}</div>
      {proposals.map((proposal, index) => <article className="panel stack" key={`${index}-${proposal.question.prompt}`}>
        {proposal.replace !== undefined && <p className="muted">Câu hiện tại · {questions[proposal.replace].prompt}</p>}
        <QuestionContent question={proposal.question}/>
        <div className="inline-actions">
          <button className="button primary" type="button" disabled={busy} onClick={() => accept([proposal])}>
            {proposal.replace === undefined ? "Chấp nhận câu" : "Áp dụng cho bản nháp"}</button>
          <button className="button" type="button" disabled={busy} onClick={() => setProposals(current => current.filter((_, position) => position !== index))}>Bỏ qua</button>
        </div>
      </article>)}
    </section>}
    {!!questions.length && <section className="panel stack" aria-label="Câu đã duyệt">
      <div className="section-head">
        <h2 role="status">Câu đã duyệt ({questions.length})</h2>
        <button type="button" className="button primary" disabled={busy || !!proposals.length || !acceptedItems || !title.trim()}
          onClick={() => {
            if (readEditorDraft(draftScope)) { setError("Tiếp tục hoặc bỏ bản đang soạn trên tab trước khi mở bài mới."); return; }
            setEditing(true);
          }}>Mở trình soạn</button>
      </div>
      <label>Tên hoạt động AI<input value={title} maxLength={120} onChange={event => setTitle(event.target.value)}/></label>
      <label>Chỉnh một câu<select value={operation} onChange={event => setOperation(event.target.value as StudioEdit)}>
        {Object.entries(studioOperations).filter(([name]) => name !== "distractors" || choices)
          .map(([name, label]) => <option key={name} value={name}>{label}</option>)}</select></label>
      {questions.map((question, index) => <article className="panel stack" key={question.prompt}>
        <QuestionContent question={question}/>
        <div className="inline-actions">
          <button type="button" className="button" disabled={busy || !!proposals.length}
            onClick={() => request(operation, index)}>{studioOperations[operation]} {index + 1}</button>
          <button type="button" className="button" disabled={busy || !!proposals.length}
            onClick={() => setQuestions(current => current.filter((_, position) => position !== index))}>Bỏ câu {index + 1}</button>
        </div>
        <details className="studio-settings"><summary>Sửa nội dung câu {index + 1}</summary>
          <form onSubmit={event => { event.preventDefault(); editQuestion(index, new FormData(event.currentTarget)); }} className="stack">
            <fieldset className="stack" disabled={busy || !!proposals.length}>
              <label>Câu hỏi<textarea name="prompt" required maxLength={400} defaultValue={question.prompt}/></label>
              <label>Đáp án<input name="answer" required maxLength={400} defaultValue={question.answer}/></label>
              {choices && <label>Lựa chọn, mỗi dòng một đáp án
                <textarea name="options" required rows={4} maxLength={1603} defaultValue={question.options.join("\n")}/></label>}
              <div><button className="button">Lưu câu</button></div>
            </fieldset>
          </form>
        </details>
      </article>)}
    </section>}
  </EditorDraftRecovery>;
}
