import Link from "next/link";
import { AiStudio } from "@/components/AiStudio";
import { studioProvider } from "@/lib/ai-studio-server";
import { account } from "@/lib/supabase";

export const metadata = { title: "AI Activity Studio" };

export default async function AiStudioPage() {
  const { db, user } = await account(true);
  const provider = await studioProvider(user.id);
  const lessons = provider ? await db.from("vocabulary_lessons").select("id,title").eq("owner_id", user.id).order("title").limit(100) : null;
  return <div className="narrow wide stack">
    <Link className="back" href="/activities/new">← Tạo hoạt động</Link>
    <h1>AI Activity Studio</h1>
    <div className="inline-actions"><Link className="button" href="/activities/generate">Tạo hoạt động nhanh</Link></div>
    {provider ? <AiStudio lessons={lessons?.data ?? []}/> : <p className="notice">AI đang tắt. Tạo hoạt động nhanh vẫn dùng được.</p>}
  </div>;
}
