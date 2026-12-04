import Link from "next/link";
import { AiStudio } from "@/components/AiStudio";
import { studioProvider } from "@/lib/ai-studio-server";
import { account } from "@/lib/supabase";
import { EditorDraftRecovery } from "@/components/EditorDraftRecovery";
import { hasStudioConsent } from "@/lib/ai-studio-consent";
import { setupAiStudio } from "./actions";

export const metadata = { title: "AI Activity Studio" };

export default async function AiStudioPage() {
  const { user } = await account(true);
  const provider = await studioProvider(user.id);
  const draftScope = `${user.id}:ai`;
  const configured = provider && await hasStudioConsent(user.id, provider.label);
  return <div className="narrow wide stack">
    <Link className="back" href="/activities/new">← Tạo hoạt động</Link>
    <h1>AI Activity Studio</h1>
    {configured ? <AiStudio draftScope={draftScope}/> : <EditorDraftRecovery scope={draftScope}>
      {provider ? <form action={setupAiStudio} className="panel stack studio-composer">
        <h2>Thiết lập AI</h2>
        <p>{provider.label === "Ollama" ? "Nội dung được xử lý trên máy này." :
          `Dịch vụ ${provider.label} xử lý yêu cầu, đoạn trích và các câu liên quan.`}
          {provider.label === "Gemini" && " Google có thể dùng nội dung từ gói miễn phí để cải thiện dịch vụ."}</p>
        <label className="inline-actions"><input type="checkbox" name="consent" value="yes" required/>
          <span>Tôi từ 18 tuổi và sẽ chỉ gửi học liệu đã rà soát, không chứa dữ liệu cá nhân, thông tin học sinh hoặc tài liệu mật.</span></label>
        <div><button className="button primary">Bật AI trên trình duyệt này</button></div>
      </form> : <p role="status">AI chưa khả dụng. Bạn có thể tạo câu từ từ vựng, văn bản hoặc giáo án.</p>}
    </EditorDraftRecovery>}
    <div><Link className={`button${provider ? "" : " primary"}`} href="/activities/generate">Tạo hoạt động nhanh</Link></div>
  </div>;
}
