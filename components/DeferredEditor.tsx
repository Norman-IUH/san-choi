"use client";

import { useEffect, useState, type ComponentProps } from "react";
import type { Editor } from "./Editor";

let loaded: typeof Editor | undefined;
const loadEditor = () => import("./Editor").then(module => loaded = module.Editor);

export function prepareEditor() {
  if (!loaded) void loadEditor().catch(() => undefined);
}

export function DeferredEditor(props: ComponentProps<typeof Editor>) {
  const [Component, setComponent] = useState(() => loaded);
  const [attempt, retry] = useState(0);
  const [failure, setFailure] = useState(-1);

  // Resolve the import outside Suspense so a fast chunk can replace the notice immediately.
  useEffect(() => {
    if (Component) return;
    let active = true;
    loadEditor().then(editor => { if (active) setComponent(() => editor); },
      () => { if (active) setFailure(attempt); });
    return () => { active = false; };
  }, [Component, attempt]);

  if (Component) return <Component {...props}/>;
  if (failure === attempt) return <div className="notice stack">
    <p role="alert">Chưa tải được trình soạn.</p>
    <div><button type="button" className="button" onClick={() => retry(attempt + 1)}>Thử lại</button></div>
  </div>;
  return <p className="notice" role="status">Đang mở trình soạn…</p>;
}
