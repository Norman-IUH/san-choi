import type { Metadata } from "next";
import Link from "next/link";
import { account, privilegedDatabase, serverConfigured } from "@/lib/supabase";
import { classroomPages } from "@/lib/classroom-server";
import { createPoll } from "./actions";

export const metadata: Metadata = { title: "Bình chọn trực tiếp", robots: { index: false, follow: false } };

export default async function PollPage({ searchParams }: { searchParams: Promise<{ invalid?: string }> }) {
  const [{ db, user }, query] = await Promise.all([account(true), searchParams]);
  const classrooms = await classroomPages((start, end) => db.from("classrooms").select("id,name")
    .eq("owner_id", user.id).is("archived_at", null).order("name").order("id").range(start, end));
  const recent = serverConfigured ? await privilegedDatabase().from("classroom_polls").select("id,question")
    .eq("owner_id", user.id).order("created_at", { ascending: false }).limit(20) : null;
  return <div className="page stack classroom-tool">
    <header className="randomizer-heading"><Link href="/teaching/randomizer">← Công cụ lớp học</Link><h1>Bình chọn trực tiếp</h1></header>
    {query.invalid && <p role="alert">Chưa tạo được bình chọn. Kiểm tra nội dung và cấu hình máy chủ.</p>}
    {!serverConfigured && <p role="status">Máy chủ bình chọn chưa được cấu hình.</p>}
    <form className="panel stack" action={createPoll}>
      <label>Câu hỏi<input name="question" required maxLength={160}/></label>
      <label>Kiểu bình chọn<select name="kind" aria-label="Kiểu bình chọn"><option value="single">Chọn một</option>
        <option value="multiple">Chọn nhiều</option><option value="yes_no">Có hoặc không</option></select></label>
      <label>Các phương án, mỗi dòng một phương án<textarea name="options" rows={4} maxLength={968}/></label>
      <small>Nhập 2–8 phương án. Kiểu Có hoặc không dùng hai phương án cố định.</small>
      <label>Quyền tham gia<select name="classroom" aria-label="Quyền tham gia"><option value="">Ẩn danh</option>
        {classrooms.map(room => <option key={room.id} value={room.id}>{room.name}</option>)}</select></label>
      <button className="button primary" disabled={!serverConfigured}>Tạo bình chọn</button>
    </form>
    {!!recent?.data?.length && <section className="panel stack"><h2>Bình chọn gần đây</h2>
      <ul>{recent.data.map(row => <li key={row.id}><Link href={`/teaching/tools/poll/${row.id}`}>{row.question}</Link></li>)}</ul>
    </section>}
  </div>;
}
