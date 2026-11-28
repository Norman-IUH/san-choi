export type ScoreTeam = { id: string; name: string; icon: string; color: string; score: number };
type ScoreEvent = { id: string; before: number; after: number };
export type Scoreboard = { teams: ScoreTeam[]; history: ScoreEvent[] };

export function changeScore(board: Scoreboard, id: string, step: number): Scoreboard {
  const team = board.teams.find(row => row.id === id);
  if (!team || !Number.isInteger(step) || Math.abs(step) > 1000) return board;
  const after = Math.min(99999, Math.max(0, team.score + step));
  if (after === team.score) return board;
  return {
    teams: board.teams.map(row => row.id === id ? { ...row, score: after } : row),
    history: [...board.history, { id, before: team.score, after }],
  };
}

export function undoScore(board: Scoreboard): Scoreboard {
  const event = board.history.at(-1);
  return event ? {
    teams: board.teams.map(team => team.id === event.id ? { ...team, score: event.before } : team),
    history: board.history.slice(0, -1),
  } : board;
}

export function rankTeams(teams: readonly ScoreTeam[]) {
  return [...teams].sort((a, b) => b.score - a.score);
}
