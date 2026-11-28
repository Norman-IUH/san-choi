import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CircleDot, Flag, Layers, UserRound } from "lucide-react";
import { account } from "@/lib/supabase";
import { classroomPages } from "@/lib/classroom-server";
import { RandomizerLayout } from "@/components/randomizer/RandomizerLayout";

export const metadata: Metadata = { title: "Công cụ lớp học", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
const tools = [
  { name: "Vòng quay may mắn", description: "Quay để chọn một người tham gia.", icon: CircleDot, art: "wheel" },
  { name: "Đua vịt", description: "Cổ vũ các chú vịt trên đường đua.", icon: Flag, art: "duck" },
  { name: "Đua ngựa", description: "Theo dõi các tay đua về đích.", icon: Flag, art: "horse" },
  { name: "Gọi học sinh ngẫu nhiên", description: "Chọn người trả lời hoặc lên bảng.", icon: UserRound, art: "picker" },
  { name: "Chia nhóm ngẫu nhiên", description: "Chia người tham gia thành các nhóm cân bằng.", icon: Layers, art: "teams" },
];

export default async function RandomizerHub() {
  const { db, user } = await account(true);
  const classrooms = await classroomPages((start, end) => db.from("classrooms").select("id,name")
    .eq("owner_id", user.id).is("archived_at", null).order("name").order("id").range(start, end));
  return <div className="page stack randomizer-hub">
    <header className="randomizer-heading"><h1>Công cụ lớp học</h1>
      <p>Chuẩn bị danh sách cho hoạt động chọn người và chia đội.</p>
      <a className="button primary" href="#randomizer-session">Chuẩn bị phiên</a>
    </header>
    <ul className="randomizer-tools" aria-label="Công cụ chọn ngẫu nhiên">
      {tools.map(({ name, description, icon: Icon, art }) => <li key={name} className="randomizer-card">
        <div className={`randomizer-art randomizer-art-${art}`} aria-hidden="true">
          {art === "wheel" ? <Image src="/illustrations/gameplay/wheel.webp" fill loading="eager" sizes="(max-width: 650px) 50vw, 250px" alt=""/> :
            art === "duck" || art === "horse" ? <span>{art === "duck" ? "🦆" : "🐎"}</span> :
              <span className="randomizer-art-blocks"><Icon size={32}/><Icon size={44}/><Icon size={32}/></span>}
        </div>
        <div className="randomizer-card-copy"><h2><Icon aria-hidden="true" size={18}/>{name}</h2>
          <p>{description}</p>{art === "wheel" ? <Link className="button primary" href="/teaching/randomizer/wheel">Mở vòng quay</Link> :
            art === "picker" ? <Link className="button primary" href="/teaching/randomizer/picker">Mở công cụ gọi tên</Link> :
              art === "duck" ? <Link className="button primary" href="/teaching/randomizer/duck">Mở đua vịt</Link> :
                art === "horse" ? <Link className="button primary" href="/teaching/randomizer/horse">Mở đua ngựa</Link> :
                  <Link className="button primary" href="/teaching/randomizer/teams">Mở chia nhóm</Link>}
        </div>
      </li>)}
    </ul>
    <div className="inline-actions">
      <Link className="button" href="/teaching/tools/timer">Đồng hồ lớp học</Link>
      <Link className="button" href="/teaching/tools/scoreboard">Bảng điểm đội</Link>
      <Link className="button" href="/teaching/tools/dice">Xúc xắc ảo</Link>
      <Link className="button" href="/teaching/tools/seating">Sơ đồ lớp học</Link>
      <Link className="button" href="/teaching/tools/signals">Tín hiệu lớp học</Link>
      <Link className="button" href="/teaching/tools/screen">Màn hình lớp học</Link>
      <Link className="button" href="/teaching/tools/poll">Bình chọn trực tiếp</Link>
      <Link className="button" href="/teaching/tools/whiteboard">Bảng tương tác</Link>
      <Link className="button" href="/teaching/tools/rewards">Khen thưởng lớp học</Link>
    </div>
    <RandomizerLayout classrooms={classrooms}/>
  </div>;
}
