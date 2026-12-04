"use client";

import { useState } from "react";
import { DeferredEditor as Editor } from "./DeferredEditor";
import { readEditorDraft, writeEditorDraft } from "./editor-draft";
import { useClientReady } from "./useClientReady";

export function EditorDraftRecovery({ scope, children }: { scope: string; children: React.ReactNode }) {
  const ready = useClientReady();
  const [resume, setResume] = useState(false);
  const [discarded, setDiscarded] = useState(false);
  const draft = ready ? readEditorDraft(scope) : null;
  if (resume && draft) return <>
    <button className="button" type="button" onClick={() => { setDiscarded(false); setResume(false); }}>Về nguồn nội dung</button>
    <Editor draftScope={scope} keepSeed id={null} template={draft.template} practiceMode={draft.mode}/>
  </>;
  return <>
    {draft && !discarded && <div className="notice stack">
      <p>Có bài chưa lưu trên tab này.</p>
      <div className="inline-actions">
        <button type="button" className="button primary" onClick={() => setResume(true)}>Tiếp tục soạn</button>
        <button type="button" className="button" onClick={() => {
          if (window.confirm("Bỏ nội dung soạn chưa lưu trên tab này?")) {
            writeEditorDraft(scope, null);
            setDiscarded(true);
          }
        }}>Bỏ bản trên tab</button>
      </div>
    </div>}
    {children}
  </>;
}
