import Link from "next/link";
import { AiStudio } from "@/components/AiStudio";
import { studioProvider } from "@/lib/ai-studio-server";
import { account } from "@/lib/supabase";
import { EditorDraftRecovery } from "@/components/EditorDraftRecovery";

export const metadata = { title: "AI Activity Studio" };

export default async function AiStudioPage() {
  const { db, user } = await account(true);
  const provider = await studioProvider(user.id);
  const draftScope = `${user.id}:ai`;
  const lessons = provider ? await db.from("vocabulary_lessons").select("id,title").eq("owner_id", user.id).order("title").limit(100) : null;
  return <div className="narrow wide stack">
    <Link className="back" href="/activities/new">← Tạo hoạt động</Link>
    <h1>AI Activity Studio</h1>
    <p className="notice">{provider ? `Đã cấu hình ${provider.label} cho phiên giáo viên.` :
      "AI đang tắt trên môi trường này. Tạo hoạt động nhanh dùng từ vựng, văn bản và giáo án theo quy tắc."}</p>
    <div className="inline-actions"><Link className={`button${provider ? "" : " primary"}`} href="/activities/generate">Tạo hoạt động nhanh</Link></div>
    {lessons?.error && <p className="notice">Chưa tải được giáo án. Bạn có thể dùng nguồn khác.</p>}
    {provider ? <AiStudio draftScope={draftScope} provider={provider.label} lessons={lessons?.data ?? []}/> :
      <EditorDraftRecovery scope={draftScope}>{null}</EditorDraftRecovery>}
  </div>;
}
