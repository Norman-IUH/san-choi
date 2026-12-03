import type { ReactNode } from "react";
import { TeamHandoffProvider } from "@/components/teaching/TeamHandoff";

export default function TeachingLayout({ children }: { children: ReactNode }) {
  return <TeamHandoffProvider>{children}</TeamHandoffProvider>;
}
