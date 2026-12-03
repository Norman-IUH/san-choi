"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import { controlPoll, joinPoll, refreshPollGuest, refreshPollHost, submitPoll } from "@/app/teaching/tools/poll/actions";
import type { PollState } from "@/lib/poll";
import { useRoomRefresh } from "@/components/useRoomRefresh";
import { recordReleaseMetric } from "@/lib/release-metrics";

export function PollStage({ host, code, requiresCode, initial }: {
  host?: string; code: string; requiresCode?: boolean; initial: PollState | null;
}) {
  const [state, setState] = useState(initial);
  const [choices, setChoices] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const revision = useRef(0);
  const reload = useCallback(async (isCurrent: () => boolean) => {
    const seen = revision.current;
    const next = host ? await refreshPollHost(host) : await refreshPollGuest(code);
    if (isCurrent() && seen === revision.current) setState(next);
  }, [host, code]);
  const connection = useRoomRefresh(state?.phase === "expired" ? undefined : state?.topic, reload, host ? 3500 : 6000);

  function run(action: () => Promise<{ state?: PollState | null; voted?: boolean; error?: string }>) {
    if (pending) return;
    setError("");
    revision.current++;
    startTransition(async () => {
      try {
        const next = await action();
        revision.current++;
        if (next.state !== undefined) setState(next.state);
        if (next.voted) setState(current => current ? { ...current, voted: true } : current);
        if (next.error) setError(next.error);
      } catch {
        recordReleaseMetric("api-error-count", 1);
        setError("Mất kết nối. Hãy thử lại.");
      }
    });
  }

  if (!state) return <form className="panel stack" onSubmit={event => {
    event.preventDefault();
    const personal = String(new FormData(event.currentTarget).get("personal") ?? "");
    run(() => joinPoll(code, personal));
  }}>
    <h2>Tham gia bình chọn</h2>
    {requiresCode && <label>Mã cá nhân<input type="password" name="personal" required minLength={20} maxLength={20} autoComplete="off"/></label>}
    <button className="button primary" disabled={pending}>Tham gia</button>
    {error && <p className="notice error" role="alert">{error}</p>}
  </form>;
  return <section className="panel stack classroom-poll">
    <h2>{state.question}</h2>
    <p role="status">{state.phase === "open" ? "Đang mở" : state.phase === "published" ? "Đã công bố kết quả" : state.phase === "expired" ? "Đã hết hạn" : "Đã đóng"} · {connection}</p>
    {host && state.phase !== "expired" && state.phase !== "published" && <div className="inline-actions">
      {state.phase === "open" ? <button className="button" type="button" disabled={pending} onClick={() => run(() => controlPoll(host, "closed"))}>Đóng bình chọn</button> :
        <>
          <button className="button primary" type="button" disabled={pending} onClick={() => run(() => controlPoll(host, "open"))}>Mở bình chọn</button>
          <button className="button" type="button" disabled={pending} onClick={() => run(() => controlPoll(host, "published"))}>Công bố kết quả</button>
        </>}
    </div>}
    {!host && !state.voted && state.phase === "open" && <form className="stack" onSubmit={event => {
      event.preventDefault(); run(() => submitPoll(code, choices));
    }}>
      <fieldset className="stack">
        <legend>{state.kind === "multiple" ? "Chọn một hoặc nhiều phương án" : "Chọn một phương án"}</legend>
        {state.options.map((option, index) => <label className="check" key={index}>
          <input name="poll-choice" type={state.kind === "multiple" ? "checkbox" : "radio"} checked={choices.includes(index)} disabled={pending}
            onChange={event => setChoices(state.kind === "multiple"
              ? event.target.checked ? [...choices, index] : choices.filter(value => value !== index) : [index])}/>{option}
        </label>)}
      </fieldset>
      <button className="button primary" disabled={!choices.length || pending}>Gửi phiếu</button>
    </form>}
    {!host && state.voted && <p role="status">Đã nhận phiếu của bạn.</p>}
    {state.results && <div className="stack">
      <h3>Kết quả bình chọn</h3>
      <p>{state.results.ballots} phiếu {state.kind === "multiple" ? "· mỗi phiếu có thể chọn nhiều phương án" : ""}</p>
      <ul className="poll-bars">{state.options.map((option, index) => {
        const count = state.results!.counts[index];
        const percentage = state.results!.ballots ? Math.round(count / state.results!.ballots * 100) : 0;
        return <li key={index}><span>{option} · {count} ({percentage}%)</span>
          <progress aria-label={option} value={percentage} max={100}/></li>;
      })}</ul>
    </div>}
    {error && <p className="notice error" role="alert">{error}</p>}
  </section>;
}
