"use client";

import dynamic from "next/dynamic";

export const DeferredEditor = dynamic(() => import("./Editor").then(module => module.Editor), {
  ssr: false,
  loading: () => <p className="notice" role="status">Đang mở trình soạn…</p>,
});
