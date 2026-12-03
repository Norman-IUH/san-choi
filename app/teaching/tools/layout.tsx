import type { ReactNode } from "react";
import { account } from "@/lib/supabase";
import "../randomizer/randomizer.css";
import "./tools.css";

export const dynamic = "force-dynamic";

export default async function ClassroomToolsLayout({ children }: { children: ReactNode }) {
  await account(true);
  return children;
}
