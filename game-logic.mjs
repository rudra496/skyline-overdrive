export function scoreWithCombo(points, combo) {
  return points * combo;
}

export function rankFor(score) {
  if (score >= 7000) return "S+";
  if (score >= 5200) return "S";
  if (score >= 3800) return "A";
  if (score >= 2400) return "B";
  return "C";
}

export function sortLeaderboard(rows) {
  return rows.sort((a, b) => b.score - a.score);
}