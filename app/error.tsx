"use client";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return <div className="narrow"><section className="panel stack"><h1>Chưa tải được trang</h1><p role="alert">Kiểm tra kết nối rồi thử tải lại trang.</p><button className="button primary" onClick={retry}>Thử lại</button></section></div>;
}
