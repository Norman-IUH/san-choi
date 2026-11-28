"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { ScoreTeam } from "@/lib/classroom-scoreboard";

const Handoff = createContext<{ teams: ScoreTeam[]; send: (teams: ScoreTeam[]) => void }>({ teams: [], send: () => {} });

export function TeamHandoffProvider({ children }: { children: ReactNode }) {
  const [teams, send] = useState<ScoreTeam[]>([]);
  return <Handoff.Provider value={{ teams, send }}>{children}</Handoff.Provider>;
}

export function useTeamHandoff() {
  return useContext(Handoff);
}
