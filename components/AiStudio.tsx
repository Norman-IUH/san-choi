"use client";

import { useState, useTransition } from "react";
import { loadStudioLesson, suggestStudioQuestions } from "@/app/activities/ai-studio/actions";
import { generatorSkills } from "@/lib/activity-generator";
import { studioCount, studioItems, studioLevels, studioOperations, studioTemplates, studioTextLimit, studioWorkingLimit,
  type StudioEdit, type StudioQuestion, type StudioRequest, type StudioSettings } from "@/lib/ai-studio";
import type { ImportSheet } from "@/lib/document-import";
import type { LlmLabel } from "@/lib/ai-provider";
import { templates } from "@/lib/game";
import { difficultyLabels } from "@/lib/vocabulary-bank";
import { Editor } from "./Editor";
import { EditorDraftRecovery } from "./EditorDraftRecovery";
import { readEditorDraft } from "./editor-draft";
import { useClientReady } from "./useClientReady";

type Proposal = { question: StudioQuestion; replace?: number };
const defaultSettings: StudioSettings = { level: "Pre-A1", skill: "Vocabulary", template: "quiz", difficulty: "gentle", count: 3, language: "English" };

function QuestionContent({ question }: { question: StudioQuestion }) {
  return <>
    <p><strong>{question.prompt}</strong></p>
    {question.options.length > 0 && <ul>{question.options.map(option => <li key={option}>{option}</li>)}</ul>}
    <p>Đáp án · {question.answer}</p>
    {question.example && <p>Ví dụ · {question.example}</p>}
    {question.explanation && <p>Giải thích · {question.explanation}</p>}
  </>;
}

export function AiStudio({ lessons, draftScope, provider }: { lessons: { id: string; title: string }[]; draftScope: string; provider: LlmLabel }) {
  const ready = useClientReady();
  const [pending, start] = useTransition();
  const [title, setTitle] = useState("Hoạt động AI");
  const [settings, setSettings] = useState(defaultSettings);
  const [source, setSource] = useState<StudioRequest["source"]>("prompt");
  const [material, setMaterial] = useState("");
  const [sheets, setSheets] = useState<ImportSheet[]>([]);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [lesson, setLesson] = useState("");
  const [lessonQuestions, setLessonQuestions] = useState<StudioQuestion[]>([]);
  const [consent, setConsent] = useState(false);
  const [warning, setWarning] = useState("");
  const [error, setError] = useState("");
  const [questions, setQuestions] = useState<StudioQuestion[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [operation, setOperation] = useState<StudioEdit>("regenerate");
  const [editing, setEditing] = useState(false);
  const acceptedItems = questions.length ? studioItems(settings, questions) : null;
  const hasWork = Boolean(questions.length || proposals.length);
  const busy = !ready || pending;
  const choices = templates[settings.template].kind === "choice";

  function update<T extends keyof StudioSettings>(key: T, value: StudioSettings[T]) {
    setSettings(current => ({ ...current, [key]: value, ...(key === "skill" && { template: "quiz" }) }));
  }

  function updateMaterial(value: string) {
    setMaterial(value);
    setConsent(false);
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
          material: index === undefined ? material : "", consent,
          existing: questions.filter((_, position) => position !== index).map(question => question.prompt),
          question: index === undefined ? undefined : questions[index],
        });
        if (!result.proposals) { setError(result.error); return; }
        setProposals(result.proposals.map(question => ({ question, replace: index })));
      } catch {
        setError("Phiên làm việc hoặc dịch vụ AI gián đoạn. Hãy tải lại trang hoặc dùng Tạo hoạt động nhanh.");
      }
    });
  }

  function accept(proposal: Proposal, index: number) {
    const next = proposal.replace === undefined ? [...questions, proposal.question] :
      questions.map((question, position) => position === proposal.replace ? proposal.question : question);
    if (next.length > studioWorkingLimit || !studioItems(settings, next)) {
      setError("Không thể thêm câu trùng hoặc vượt số câu tối đa.");
      return;
    }
    setQuestions(next);
    setProposals(current => current.filter((_, position) => position !== index));
    setError("");
  }

  if (editing && acceptedItems) return <>
    <div><button className="button" type="button" onClick={() => setEditing(false)}>← Về bản duyệt AI</button></div>
    <Editor draftScope={draftScope} keepSeed id={null} template={settings.template} content={acceptedItems} initial={{ title, subject: "English",
      description: "", grade: settings.level, tags: settings.skill, visibility: "private" }}/>
  </>;

  return <EditorDraftRecovery scope={draftScope}>
    <fieldset className="panel stack" disabled={busy}>
      <legend>Cấu hình hoạt động</legend>
      <div className="form-grid">
        <label>Tên hoạt động AI<input value={title} maxLength={120} onChange={event => setTitle(event.target.value)}/></label>
        <label>Nguồn<select value={source} onChange={event => {
          setSource(event.target.value as StudioRequest["source"]);
          setSheets([]); setLesson(""); setLessonQuestions([]); setWarning(""); updateMaterial("");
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
      }}><option value="">Chọn giáo án</option>{lessons.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}</select></label>
      {!!lessonQuestions.length && <div><button className="button" type="button" disabled={!!proposals.length} onClick={() => {
        const compatible = lessonQuestions.filter(question => studioItems(settings, [question])).slice(0, studioWorkingLimit);
        if (!compatible.length) { setError("Hãy chọn mẫu phù hợp với các câu có sẵn trong giáo án."); return; }
        setError(""); setProposals(compatible.map(question => ({ question })));
      }}>Xem câu có sẵn trong giáo án</button></div>}</>}
      <label>{source === "words" ? "Từ vựng, mỗi dòng một từ hoặc từ | nghĩa" : "Nội dung gửi để tạo câu"}
        <textarea rows={5} maxLength={studioTextLimit} value={material} onChange={event => updateMaterial(event.target.value)}/></label>
      {warning && <p role="status" className="notice">{warning}</p>}
      <p className="muted">Tệp được đọc trên máy. {provider === "Gemini"
        ? "Gemini nhận đoạn đã duyệt hoặc câu đang sửa và các câu cần tránh lặp. Google có thể dùng nội dung Free tier để cải thiện dịch vụ."
        : provider === "Groq" ? "Groq xử lý đoạn đã duyệt hoặc câu đang sửa và các câu cần tránh lặp. Chỉ gửi học liệu đã rà soát."
          : "Ollama xử lý đoạn đã duyệt hoặc câu đang sửa trên máy này."}</p>
      <label className="inline-actions"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)}/>
        Tôi từ 18 tuổi và xác nhận nội dung gửi không chứa dữ liệu cá nhân, học sinh hoặc tài liệu mật.</label>
      <div><button className="button primary" type="button" disabled={!consent || !material.trim() || !!proposals.length || settings.count < 1 ||
        settings.count > studioCount || questions.length + settings.count > studioWorkingLimit}
        onClick={() => request(questions.length ? "expand" : "generate")}>{questions.length ? "Mở rộng thêm câu" : "Tạo gợi ý"}</button></div>
    </fieldset>

    {pending && <p role="status">Đang xử lý yêu cầu…</p>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {!!proposals.length && <section className="panel stack" aria-label="Gợi ý chờ duyệt">
      <h2>Gợi ý chờ duyệt</h2>
      {proposals.map((proposal, index) => <article className="panel stack" key={`${index}-${proposal.question.prompt}`}>
        {proposal.replace !== undefined && <p className="muted">Câu hiện tại · {questions[proposal.replace].prompt}</p>}
        <QuestionContent question={proposal.question}/>
        <div className="inline-actions">
          <button className="button primary" type="button" disabled={busy} onClick={() => accept(proposal, index)}>
            {proposal.replace === undefined ? "Chấp nhận câu" : "Áp dụng cho bản nháp"}</button>
          <button className="button" type="button" disabled={busy} onClick={() => setProposals(current => current.filter((_, position) => position !== index))}>Bỏ qua</button>
        </div>
      </article>)}
    </section>}
    {!!questions.length && <section className="panel stack" aria-label="Câu đã duyệt">
      <h2>Câu đã duyệt ({questions.length})</h2>
      <label>Chỉnh một câu<select value={operation} onChange={event => setOperation(event.target.value as StudioEdit)}>
        {Object.entries(studioOperations).filter(([name]) => name !== "distractors" || choices)
          .map(([name, label]) => <option key={name} value={name}>{label}</option>)}</select></label>
      {questions.map((question, index) => <article className="panel stack" key={question.prompt}>
        <QuestionContent question={question}/>
        <div className="inline-actions">
          <button type="button" className="button" disabled={!consent || busy || !!proposals.length}
            onClick={() => request(operation, index)}>{studioOperations[operation]} {index + 1}</button>
          <button type="button" className="button" disabled={busy || !!proposals.length}
            onClick={() => setQuestions(current => current.filter((_, position) => position !== index))}>Bỏ câu {index + 1}</button>
        </div>
      </article>)}
      <div><button type="button" className="button primary" disabled={busy || !!proposals.length || !acceptedItems || !title.trim()}
        onClick={() => {
          if (readEditorDraft(draftScope)) { setError("Tiếp tục hoặc bỏ bản đang soạn trên tab trước khi mở bài mới."); return; }
          setEditing(true);
        }}>Mở trình soạn</button></div>
    </section>}
  </EditorDraftRecovery>;
}
