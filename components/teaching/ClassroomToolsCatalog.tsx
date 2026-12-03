"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Armchair, CircleDot, Dice5, Flag, Layers, LayoutGrid, Medal, Presentation,
  Star, Timer, TrafficCone, UserRound, Vote, PencilLine } from "lucide-react";
import { toolMatches } from "@/lib/classroom-tool-search";
import { useClientReady } from "@/components/useClientReady";

const catalog = [
  { id: "wheel", group: "random", name: "Vòng quay may mắn", detail: "Chọn một người bằng vòng quay.", action: "Mở vòng quay", icon: CircleDot, href: "/teaching/randomizer/wheel" },
  { id: "duck", group: "random", name: "Đua vịt", detail: "Cổ vũ các tay đua trên mặt nước.", action: "Mở đua vịt", icon: Flag, href: "/teaching/randomizer/duck" },
  { id: "horse", group: "random", name: "Đua ngựa", detail: "Đua cá nhân hoặc theo đại diện đội.", action: "Mở đua ngựa", icon: Flag, href: "/teaching/randomizer/horse" },
  { id: "picker", group: "random", name: "Gọi học sinh ngẫu nhiên", detail: "Gọi tên bằng thẻ, máy quay hoặc gọi ngay.", action: "Mở công cụ gọi tên", icon: UserRound, href: "/teaching/randomizer/picker" },
  { id: "teams", group: "random", name: "Chia nhóm ngẫu nhiên", detail: "Chia đội cân bằng và giữ chỗ khóa.", action: "Mở chia nhóm", icon: Layers, href: "/teaching/randomizer/teams" },
  { id: "timer", group: "management", name: "Đồng hồ lớp học", detail: "Đếm ngược, bấm giờ hoặc Pomodoro.", icon: Timer, href: "/teaching/tools/timer" },
  { id: "scoreboard", group: "management", name: "Bảng điểm đội", detail: "Cộng điểm và đặt mục tiêu.", icon: Medal, href: "/teaching/tools/scoreboard" },
  { id: "dice", group: "management", name: "Xúc xắc ảo", detail: "Tung số, chữ, từ vựng hoặc hình.", icon: Dice5, href: "/teaching/tools/dice" },
  { id: "seating", group: "management", name: "Sơ đồ lớp học", detail: "Xếp chỗ, khóa và in sơ đồ.", icon: Armchair, href: "/teaching/tools/seating" },
  { id: "signals", group: "management", name: "Tín hiệu lớp học", detail: "Đổi đèn, thông điệp và chuông.", icon: TrafficCone, href: "/teaching/tools/signals" },
  { id: "screen", group: "management", name: "Màn hình lớp học", detail: "Ghép công cụ trên một màn hình trình chiếu.", icon: LayoutGrid, href: "/teaching/tools/screen" },
  { id: "poll", group: "interactive", name: "Bình chọn trực tiếp", detail: "Nhận phiếu qua mã, link hoặc QR.", icon: Vote, href: "/teaching/tools/poll" },
  { id: "whiteboard", group: "interactive", name: "Bảng tương tác", detail: "Vẽ, viết và xuất PNG.", icon: PencilLine, href: "/teaching/tools/whiteboard" },
  { id: "presentation", group: "interactive", name: "Trình chiếu giáo án", detail: "Chèn công cụ vào từng bước giáo án.", action: "Tạo giáo án trình chiếu", icon: Presentation, href: "/library/new" },
  { id: "rewards", group: "interactive", name: "Khen thưởng lớp học", detail: "Khen tích cực bằng âm thanh và hiệu ứng.", icon: Star, href: "/teaching/tools/rewards" },
] as const;
const groups = { random: "Công cụ chọn ngẫu nhiên", management: "Quản lý lớp học", interactive: "Tương tác trong lớp" };
const favorKey = "sanch-tools-favorites-v1";
const subscribe = (notify: () => void) => {
  window.addEventListener("storage", notify);
  window.addEventListener(favorKey, notify);
  return () => { window.removeEventListener("storage", notify); window.removeEventListener(favorKey, notify); };
};
const getFavorites = () => {
  try { return localStorage.getItem(favorKey) ?? ""; } catch { return ""; }
};

export function ClassroomToolsCatalog() {
  const ready = useClientReady();
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("all");
  const [notice, setNotice] = useState("");
  const saved = useSyncExternalStore(subscribe, getFavorites, () => "");
  const favorites = new Set(saved.split(","));
  const hasFavorites = catalog.some(tool => favorites.has(tool.id));
  const filtered = catalog.filter(tool => (group === "all" || tool.group === group || (group === "favorites" && favorites.has(tool.id))) &&
    toolMatches(search, tool.name, tool.detail, groups[tool.group]));
  function favorite(id: string) {
    if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
    try {
      localStorage.setItem(favorKey, catalog.filter(tool => favorites.has(tool.id)).map(tool => tool.id).join(","));
      window.dispatchEvent(new Event(favorKey));
      setNotice("");
    } catch { setNotice("Trình duyệt chưa cho phép lưu công cụ yêu thích."); }
  }
  return <div className="stack classroom-catalog">
    <div className="catalog-filters panel">
      <label>Tìm công cụ<input type="search" disabled={!ready} value={search} onChange={event => setSearch(event.target.value)} placeholder="Ví dụ: xúc xắc"/></label>
      <label>Danh mục<select aria-label="Danh mục" disabled={!ready} value={group} onChange={event => setGroup(event.target.value)}>
        <option value="all">Tất cả công cụ</option>
        {Object.entries(groups).map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        <option value="favorites">Công cụ yêu thích</option>
      </select></label>
    </div>
    {hasFavorites && group === "all" && !search.trim() && <nav className="catalog-quick" aria-label="Truy cập nhanh">
      <Star size={18} aria-hidden="true"/>{catalog.filter(tool => favorites.has(tool.id)).map(tool =>
        <Link key={tool.id} href={tool.href} className="button">{tool.name}</Link>)}
    </nav>}
    {notice && <p role="status">{notice}</p>}
    {!filtered.length && <p role="status">{group === "favorites" && !hasFavorites ? "Chưa có công cụ yêu thích." : "Không tìm thấy công cụ phù hợp."}</p>}
    {Object.entries(groups).map(([id, title]) => {
      const tools = filtered.filter(tool => tool.group === id);
      if (!tools.length) return null;
      return <section key={id} className="catalog-category stack">
        <h2>{title}</h2>
        <ul className={id === "random" ? "randomizer-tools" : "catalog-secondary"} aria-label={title}>
          {tools.map(tool => {
            const Icon = tool.icon;
            return <li key={tool.id} className="randomizer-card">
              {tool.group === "random" && <div className={`randomizer-art randomizer-art-${tool.id}`} aria-hidden="true">
                {tool.id === "wheel" ? <Image src="/illustrations/gameplay/wheel.webp" fill loading="eager" sizes="(max-width: 650px) 50vw, 250px" alt=""/> :
                  <span className="randomizer-art-blocks"><Icon size={32}/><Icon size={44}/><Icon size={32}/></span>}
              </div>}
              <div className="randomizer-card-copy">
                <div className="catalog-card-heading"><h3><Icon aria-hidden="true" size={18}/>{tool.name}</h3>
                  <button type="button" className="button catalog-star" disabled={!ready} aria-label={`Yêu thích ${tool.name}`}
                    aria-pressed={favorites.has(tool.id)} onClick={() => favorite(tool.id)}><Star size={18} aria-hidden="true"/></button>
                </div>
                <p>{tool.detail}</p>
                <Link className={`button${tool.group === "random" ? " primary" : ""}`} href={tool.href} prefetch={false}>{"action" in tool ? tool.action : `Mở ${tool.name.toLocaleLowerCase("vi")}`}</Link>
              </div>
            </li>;
          })}
        </ul>
      </section>;
    })}
  </div>;
}
