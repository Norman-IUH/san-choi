export type Reward = { id: string; name: string; category: "person" | "team"; points: number };

export function awardPoints(rows: readonly Reward[], id: string, points: number) {
  if (!Number.isInteger(points) || points < 1 || points > 20) return rows;
  return rows.map(row => row.id === id ? { ...row, points: Math.min(9999, row.points + points) } : row);
}
