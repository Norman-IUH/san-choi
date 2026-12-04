import Link from "next/link";
import { VoiceLab } from "@/components/VoiceLab";

export const metadata = {
  title: "So sánh giọng tiếng Anh",
  robots: { index: false, follow: false },
};

export default function VoiceLabPage() {
  return <div className="page stack">
    <Link className="back" href="/samples/pronunciation">← Luyện phát âm và hội thoại</Link>
    <div>
      <h1>So sánh giọng tiếng Anh</h1>
      <p>Nghe cùng một nội dung bằng eSpeak NG và giọng AI Kokoro. Sân Chơi dùng Emma cho giọng Anh–Anh, Heart cho giọng Anh–Mỹ.</p>
    </div>
    <VoiceLab/>
  </div>;
}
