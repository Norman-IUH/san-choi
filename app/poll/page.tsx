import type { Metadata } from "next";
import { goToPoll } from "@/app/teaching/tools/poll/actions";

export const metadata: Metadata = { title: "Tham gia bình chọn", robots: { index: false, follow: false } };

export default async function JoinPollPage({ searchParams }: { searchParams: Promise<{ invalid?: string }> }) {
  const { invalid } = await searchParams;
  return <div className="narrow stack">
    <h1>Tham gia bình chọn</h1>
    <form className="panel stack" action={goToPoll}>
      <label>Mã bình chọn<input name="code" maxLength={12} required autoComplete="off"/></label>
      <button className="button primary">Tiếp tục</button>
      {invalid && <p role="alert">Mã bình chọn chưa hợp lệ.</p>}
    </form>
  </div>;
}
