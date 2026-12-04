"use client";

import { useState } from "react";
import { Editor } from "./Editor";
import { EditorDraftRecovery } from "./EditorDraftRecovery";
import { readEditorDraft } from "./editor-draft";
import { useClientReady } from "./useClientReady";
import { documentTextLimit, extractTextSheet, importedActivity, importColumnLimit, importFields, importFormats, importRowLimit, mapImportRows,
  suggestColumns, type ColumnMapping, type ImportFormat, type ImportRow, type ImportSheet } from "@/lib/document-import";

const emptyRow: ImportRow = { prompt: "", answer: "", options: "", example: "", ipa: "" };
const fields = Object.keys(importFields) as (keyof ColumnMapping)[];

export function DocumentImport({ draftScope }: { draftScope: string }) {
  const ready = useClientReady();
  const [text, setText] = useState("");
  const [sheets, setSheets] = useState<ImportSheet[]>([]);
  const [selected, setSelected] = useState(0);
  const [header, setHeader] = useState(true);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [format, setFormat] = useState<ImportFormat>("flash-cards");
  const [preview, setPreview] = useState<ReturnType<typeof mapImportRows> | null>(null);
  const [editor, setEditor] = useState<ReturnType<typeof importedActivity> | null>(null);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const sheet = sheets[selected];
  const columns = sheet ? Math.max(0, ...sheet.rows.map(row => row.length)) : 0;
  const labelColumn = (index: number) => (header && sheet.rows[0]?.[index]) || `Cột ${index + 1}`;

  function chooseSheet(source: ImportSheet, index: number, hasHeader = source.header) {
    setSelected(index);
    setHeader(hasHeader);
    setMapping(hasHeader ? suggestColumns(source.rows[0] ?? []) : { prompt: 0, answer: 1, options: 2 });
    setPreview(null);
    setError("");
  }

  function load(sources: ImportSheet[], name: string) {
    const source = sources[0];
    setSheets(sources);
    chooseSheet(source, 0);
    const detected = source.header ? suggestColumns(source.rows[0] ?? []) : {};
    setFormat(source.passage || detected.passage !== undefined ? "reading" :
      [detected.options, detected.a, detected.b, detected.c, detected.d].some(column => column !== undefined) ? "quiz" : "flash-cards");
    setTitle(name.replace(/\.[a-z]+$/i, "").slice(0, 120));
  }

  async function openFile(file: File) {
    setBusy(true);
    setError("");
    setWarning("");
    setSheets([]);
    setPreview(null);
    try {
      const { readDocument } = await import("@/lib/document-files");
      const parsed = await readDocument(file);
      load(parsed.sheets, file.name);
      setWarning(parsed.warning);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không đọc được tài liệu.");
    } finally {
      setBusy(false);
    }
  }

  function previewSheet() {
    setError("");
    const result = mapImportRows(sheet, mapping, header);
    if (result.rows.length > importRowLimit || columns > importColumnLimit) {
      setError("Chọn bảng có tối đa 60 dòng nội dung và 26 cột.");
      setPreview(null);
      return;
    }
    setPreview(result);
  }

  if (editor) return <>
    <div className="inline-actions"><button className="button" type="button" onClick={() => setEditor(null)}>← Về kết quả nhập</button></div>
    <Editor draftScope={draftScope} keepSeed id={null} template={editor.template} content={editor.items}
      initial={{ title, description: "", subject: "English", grade: "", tags: "", visibility: "private" }}/>
  </>;

  return <EditorDraftRecovery scope={draftScope}>
    <section className="panel stack" aria-label="Nguồn tài liệu">
      <label>Chọn tệp (DOCX, XLSX, CSV, PDF hoặc TXT)
        <input type="file" accept=".docx,.xlsx,.csv,.pdf,.txt" disabled={!ready || busy} onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void openFile(file);
        }}/>
      </label>
      <p className="muted">Tối đa 4 MiB. PDF cần có lớp chữ. Tệp được đọc tại trình duyệt.</p>
      <label>Dán văn bản<textarea rows={5} disabled={!ready} maxLength={documentTextLimit} value={text} onChange={event => setText(event.target.value)}
        placeholder={"word | meaning\nbook | quyển sách"}/></label>
      <p className="muted">Dùng hai cột cách bằng dấu | cho từ vựng. Với trắc nghiệm, đặt Question: ở đầu câu, A. / B. cho phương án và Answer: cho đáp án.</p>
      <div><button type="button" className="button" disabled={busy || !text.trim()} onClick={() => {
        setError("");
        setWarning("");
        setPreview(null);
        setSheets([]);
        try { load([extractTextSheet(text, "Văn bản dán")], "Hoạt động nhập từ văn bản"); }
        catch (reason) { setError(reason instanceof Error ? reason.message : "Không đọc được văn bản."); }
      }}>Đọc văn bản</button></div>
      {busy && <p role="status">Đang đọc tài liệu…</p>}
      {warning && <p className="notice" role="status">{warning}</p>}
    </section>

    {sheet && <section className="panel stack" aria-label="Ánh xạ và chọn mẫu">
      <h2>Chọn nội dung nhập</h2>
      <div className="form-grid">
        {sheets.length > 1 && <label>Bảng hoặc sheet<select value={selected} onChange={event => {
          const index = Number(event.target.value);
          chooseSheet(sheets[index], index);
        }}>{sheets.map((source, index) => <option key={index} value={index}>{source.name}</option>)}</select></label>}
        <label>Mẫu hoạt động<select value={format} onChange={event => { setFormat(event.target.value as ImportFormat); setError(""); }}>
          {Object.entries(importFormats).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
        </select></label>
      </div>
      {columns > 0 && <>
        <label className="inline-actions"><input type="checkbox" checked={header} onChange={event => chooseSheet(sheet, selected, event.target.checked)}/>
          Dòng đầu là tiêu đề cột</label>
        <div className="form-grid">{fields.map(field => <label key={field}>{importFields[field][0]}
          <select value={mapping[field] ?? ""} onChange={event => {
            const value = event.target.value;
            setMapping(current => ({ ...current, [field]: value === "" ? undefined : Number(value) }));
            setPreview(null);
            setError("");
          }}><option value="">Bỏ qua</option>
            {Array.from({ length: Math.min(columns, importColumnLimit) }, (_, index) => <option value={index} key={index}>
              {index + 1} · {labelColumn(index).slice(0, 100)}
            </option>)}
          </select></label>)}</div>
      </>}
      <div><button className="button primary" type="button" onClick={previewSheet}>Xem trước nội dung</button></div>
    </section>}

    {preview && <section className="panel stack" aria-label="Duyệt nội dung">
      <h2>Duyệt nội dung</h2>
      <label>Tên hoạt động nhập<input value={title} maxLength={120} onChange={event => setTitle(event.target.value)}/></label>
      {(format === "reading" || preview.passage) && <label>Đoạn đọc<textarea rows={6} value={preview.passage}
        onChange={event => setPreview({ ...preview, passage: event.target.value })}/></label>}
      {!preview.rows.length && <p>Thêm câu hỏi và đáp án để dùng đoạn đọc trong một hoạt động.</p>}
      {preview.rows.map((row, index) => <fieldset className="panel stack" key={index}>
        <legend>Dòng {index + 1}</legend>
        <div className="form-grid">{(["prompt", "answer", "options", "example", "ipa"] as const).filter(field =>
          field === "prompt" || field === "answer" || (field === "options" && (format === "quiz" || format === "reading")) ||
          ((field === "example" || field === "ipa") && (format === "match-up" || format === "flash-cards"))).map(field =>
          <label key={field}>{importFields[field][0]}<textarea rows={field === "options" ? 3 : 1} value={row[field]} onChange={event => {
            const value = event.target.value;
            setPreview({ ...preview, rows: preview.rows.map((entry, position) => position === index ? { ...entry, [field]: value } : entry) });
          }}/></label>)}</div>
        <div><button className="button" type="button" onClick={() => setPreview({ ...preview, rows: preview.rows.filter((_, i) => i !== index) })}>Bỏ dòng {index + 1}</button></div>
      </fieldset>)}
      <div className="inline-actions">
        <button className="button" type="button" disabled={preview.rows.length >= importRowLimit}
          onClick={() => setPreview({ ...preview, rows: [...preview.rows, emptyRow] })}>Thêm dòng</button>
        <button className="button primary" type="button" onClick={() => {
          if (readEditorDraft(draftScope)) { setError("Tiếp tục hoặc bỏ bản đang soạn trên tab trước khi mở bài mới."); return; }
          setError("");
          try { setEditor(importedActivity(format, preview.rows, preview.passage)); }
          catch (reason) { setError(reason instanceof Error ? reason.message : "Kiểm tra lại nội dung nhập."); }
        }}>Mở trình soạn</button>
      </div>
    </section>}
    {error && <p role="alert" className="notice">{error}</p>}
  </EditorDraftRecovery>;
}
