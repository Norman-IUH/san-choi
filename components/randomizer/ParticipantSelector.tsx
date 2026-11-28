"use client";

import { useId, useRef, useState, useTransition, type Dispatch, type SetStateAction } from "react";
import { appendParticipantNames } from "@/lib/randomizer-editor";
import { useClientReady } from "@/components/useClientReady";
import { exclude, fromClassroomRoster, MAX_PARTICIPANTS, parseParticipants, participantNameSchema, remaining, restore,
  createSession, type ClassroomRosterRow, type RandomizerSession } from "@/lib/randomizer";

type Props = {
  classrooms: { id: string; name: string }[];
  session: RandomizerSession;
  setSession: Dispatch<SetStateAction<RandomizerSession>>;
  locked?: boolean;
  onLoading?: (loading: boolean) => void;
};

export function ParticipantSelector({ classrooms, session, setSession, locked, onLoading }: Props) {
  const titleId = useId();
  const ready = useClientReady();
  const [classroom, setClassroom] = useState("");
  const [names, setNames] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, startLoading] = useTransition();
  const searchRef = useRef<HTMLInputElement>(null);
  const namesRef = useRef<HTMLTextAreaElement>(null);
  const active = remaining(session);
  const filtered = session.participants.filter(row => row.name.toLocaleLowerCase("vi").includes(search.trim().toLocaleLowerCase("vi")));

  function load() {
    setError("");
    setNotice("");
    onLoading?.(true);
    startLoading(async () => {
      try {
        const response = await fetch(`/teaching/randomizer/roster/${classroom}`, { cache: "no-store" });
        if (response.redirected) throw Error("Phiên giáo viên đã hết. Hãy đăng nhập lại.");
        const result = await response.json() as { participants?: ClassroomRosterRow[]; error?: string };
        if (!response.ok || !result.participants) throw Error(result.error ?? "Chưa tải được danh sách lớp.");
        const rows = result.participants.length ? fromClassroomRoster(result.participants) : [];
        setSession(createSession(rows));
        setSearch("");
        setNotice(rows.length ? `Đã tải ${rows.length} học sinh.` : "Lớp chưa có học sinh đang hoạt động.");
      } catch (failure) {
        setError(failure instanceof Error && !(failure instanceof SyntaxError) && !(failure instanceof TypeError)
          ? failure.message : "Chưa tải được danh sách lớp. Hãy thử lại.");
      } finally {
        onLoading?.(false);
      }
    });
  }

  function add() {
    setError("");
    setNotice("");
    try {
      const participants = appendParticipantNames(session.participants, names, () => crypto.randomUUID());
      setSession({ ...session, participants });
      setNames("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Kiểm tra danh sách tên.");
    }
  }

  return <section aria-labelledby={titleId} className="panel stack randomizer-participants">
    <h3 id={titleId}>Người tham gia</h3>
    <fieldset className="stack randomizer-fields" disabled={!ready || loading || locked}>
      <div className="stack">
        <label>Lớp học<select aria-label="Lớp học" value={classroom} onChange={event => setClassroom(event.target.value)}>
          <option value="">Chọn lớp</option>
          {classrooms.map(room => <option value={room.id} key={room.id}>{room.name}</option>)}
        </select></label>
        <button type="button" className="button" disabled={!classroom} onClick={load}>Dùng danh sách lớp</button>
        {session.participants.length > 0 && <small>Tải lớp sẽ thay thế danh sách trong phiên.</small>}
      </div>
      <div className="stack">
        <label>Tên người tham gia, mỗi dòng một tên<textarea ref={namesRef} rows={3} maxLength={(MAX_PARTICIPANTS + 1) * 122}
          value={names} onChange={event => setNames(event.target.value)}/></label>
        <button className="button" type="button" onClick={add} disabled={!names.trim() || session.participants.length >= MAX_PARTICIPANTS}>Thêm tên</button>
      </div>
      <p className="randomizer-count" role="status">
        {active} tham gia · {session.participants.length - active} bị loại · {session.participants.length}/{MAX_PARTICIPANTS}
      </p>
      {session.participants.length > 0 && <>
        <label>Tìm người tham gia<input ref={searchRef} type="search" value={search} onChange={event => setSearch(event.target.value)}/></label>
        <div className="inline-actions">
          <button className="button" type="button" onClick={() => setSession(old => ({
            ...old, participants: old.participants.map(row => ({ ...row, active: true })),
          }))}>Chọn tất cả</button>
          <button className="button" type="button" onClick={() => setSession(old => ({
            ...old, participants: old.participants.map(row => ({ ...row, active: false })),
          }))}>Bỏ chọn tất cả</button>
        </div>
        {!filtered.length && <p>Không tìm thấy tên phù hợp.</p>}
        <ul className="randomizer-roster" aria-label="Danh sách người tham gia">
          {filtered.map(row => {
            const absent = session.excluded.has(row.id);
            return <li key={row.id}>
              <input type="checkbox" checked={row.active && !absent} disabled={absent} aria-label={`Chọn ${row.name}`}
                onChange={event => {
                  const active = event.target.checked;
                  setSession(old => ({ ...old, participants: old.participants.map(item => item.id === row.id ? { ...item, active } : item) }));
                }}/>
              <div className="randomizer-person">
                <input aria-label={`Tên hiển thị của ${row.name}`} key={row.name} defaultValue={row.name} maxLength={120}
                  onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }}
                  onBlur={event => {
                    const name = participantNameSchema.safeParse(event.currentTarget.value);
                    if (!name.success) {
                      event.currentTarget.value = row.name;
                      setError("Tên hiển thị cần có từ 1 đến 120 ký tự.");
                      return;
                    }
                    event.currentTarget.value = name.data;
                    if (name.data === row.name) return;
                    setError("");
                    setSession(old => ({ ...old, participants: parseParticipants(old.participants.map(item =>
                      item.id === row.id ? { ...item, name: name.data } : item)) }));
                  }}/>
                {absent && <small>Vắng mặt</small>}
              </div>
              <button className="button" type="button" aria-label={`${absent ? "Khôi phục" : "Đánh dấu vắng"} ${row.name}`}
                onClick={() => setSession(old => absent ? restore(old, row.id) : exclude(old, row.id))}>{absent ? "Khôi phục" : "Vắng"}</button>
              <button className="button" type="button" aria-label={`Xóa ${row.name}`} onClick={() => {
                setSession(old => ({
                  participants: old.participants.filter(item => item.id !== row.id),
                  excluded: new Set([...old.excluded].filter(id => id !== row.id)),
                  history: old.history.filter(event => event.type === "pick" || event.id !== row.id),
                }));
                (session.participants.length === 1 ? namesRef.current : searchRef.current)?.focus();
              }}>Xóa</button>
            </li>;
          })}
        </ul>
      </>}
    </fieldset>
    {loading && <p role="status">Đang tải danh sách lớp…</p>}
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert" className="notice error">{error}</p>}
  </section>;
}
