"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { prepareEditor } from "./DeferredEditor";

type GalleryCard = { id: string; title: string; demoTitle: string; color: string; group: string };

export function TemplateGallery({ cards, creator }: { cards: GalleryCard[]; creator: boolean }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(() => new Set());
  const grid = useRef<HTMLDivElement>(null);
  const query = search.trim().toLocaleLowerCase();
  const visible = cards.filter(({ demoTitle, title, group }) => (
    (category === "all" || category === group) && (title + " " + demoTitle).toLocaleLowerCase().includes(query)
  ));
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      const inside = entries.filter(entry => entry.isIntersecting);
      if (!inside.length) return;
      setLoaded(previous => new Set([...previous, ...inside.map(entry => (entry.target as HTMLElement).dataset.thumbnail!)]));
      inside.forEach(entry => observer.unobserve(entry.target));
    }, { rootMargin: "240px" });
    grid.current?.querySelectorAll("[data-thumbnail]").forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [query, category]);
  return <div className="stack game-gallery">
    <div className="gallery-tools">
      <label>Tìm mẫu<input type="search" value={search} onChange={event => setSearch(event.target.value)}/></label>
      <label>Nhóm trò chơi<select value={category} onChange={event => setCategory(event.target.value)}>
        <option value="all">Tất cả</option><option value="classroom">Trò chơi lớp học</option>
        <option value="word">Từ vựng</option><option value="puzzle">Câu đố</option><option value="arcade">Arcade</option>
      </select></label>
    </div>
    <div className="template-grid" ref={grid}>{visible.map(({ id, demoTitle, color, title }) =>
      <Link className="template-card" prefetch={false} key={id} href={creator ? `/activities/new?template=${id}` : `/demo/${id}`}
        onPointerEnter={creator ? prepareEditor : undefined} onPointerDown={creator ? prepareEditor : undefined}
        onFocus={creator ? prepareEditor : undefined}>
        <span aria-hidden="true" className={`template-picture ${color}`} data-thumbnail={id}>
          {loaded.has(id) && <Image src={`/illustrations/gameplay/${id}.webp`} alt="" fill unoptimized loading="lazy"/>}
          <ArrowUpRight size={18}/>
        </span>
        <div><strong>{creator ? title : demoTitle}</strong>{!creator && <small>{title}</small>}</div>
      </Link>)}
    </div>
    {visible.length === 0 && <p role="status">Không tìm thấy mẫu phù hợp.</p>}
  </div>;
}
