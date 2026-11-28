"use client";

import { useState, type ReactNode } from "react";
import { PresentationStage } from "./PresentationStage";

export function LessonPresentation({ initial, steps }: {
  initial: number;
  steps: { id: string; label: string; persistent: boolean; content: ReactNode }[];
}) {
  const [index, setIndex] = useState(initial);
  const [visited, setVisited] = useState(() => new Set([initial]));
  function go(next: number) {
    setIndex(next);
    setVisited(old => new Set([...old, next]));
  }
  return <PresentationStage preserveChildren>
    <div className="lesson-session stack">
      <nav className="classroom-controls" aria-label="Điều hướng trình chiếu">
        <button type="button" className="button" disabled={index === 0} onClick={() => go(index - 1)}>Bước trước</button>
        <span role="status">{index + 1} / {steps.length} · {steps[index].label}</span>
        <button type="button" className="button" disabled={index + 1 === steps.length} onClick={() => go(index + 1)}>Bước tiếp theo</button>
      </nav>
      {steps.map((step, order) => (order === index || (step.persistent && visited.has(order))) &&
        <section className="lesson-session-panel" key={step.id} hidden={order !== index} aria-label={step.label}>{step.content}</section>)}
    </div>
  </PresentationStage>;
}
