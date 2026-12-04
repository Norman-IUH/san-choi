"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

export function TeacherNav() {
  const route = usePathname();
  return <nav aria-label="Điều hướng chính">
    <Link href="/activities">Hoạt động</Link>
    <Link href="/samples">Học liệu mẫu</Link>
    <Link href="/teaching/randomizer">Công cụ</Link>
    <details key={route} className="teacher-more" onKeyDown={event => {
      if (event.key !== "Escape" || !event.currentTarget.open) return;
      event.currentTarget.open = false;
      event.currentTarget.querySelector("summary")?.focus();
    }}>
      <summary>Quản lý lớp <ChevronDown size={15} aria-hidden="true"/></summary>
      <div>
        <Link prefetch={false} href="/classrooms">Lớp học</Link>
        <Link prefetch={false} href="/live">Trực tiếp</Link>
        <Link prefetch={false} href="/results">Kết quả</Link>
      </div>
    </details>
  </nav>;
}
