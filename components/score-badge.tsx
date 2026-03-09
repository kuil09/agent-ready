export function ScoreBadge({ score }: { score: number | null }) {
  const value = score ?? 0;
  const tone = value >= 85 ? "great" : value >= 70 ? "good" : value >= 50 ? "warn" : "bad";

  return (
    <div className={`score-badge score-${tone}`}>
      <span className="score-label">AI Friendly</span>
      <strong>{score ?? "--"}</strong>
      <span className="score-scale">/100</span>
    </div>
  );
}
