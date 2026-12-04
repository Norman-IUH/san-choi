import Link from "next/link";
import { DocumentImport } from "@/components/DocumentImport";
import { account } from "@/lib/supabase";

export const metadata = { title: "Nhập tài liệu" };

export default async function ActivityImport() {
  const { user } = await account(true);
  return <div className="narrow wide stack">
    <Link className="back" href="/activities/new">← Tạo hoạt động</Link>
    <h1>Nhập tài liệu</h1>
    <DocumentImport draftScope={`${user.id}:import`}/>
  </div>;
}
