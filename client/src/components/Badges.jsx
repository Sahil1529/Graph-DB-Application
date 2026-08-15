export function RiskBadge({ score }) {
  if (score == null) return <span className="badge badge-neutral">—</span>;
  const label = score <= 2 ? 'Low' : score <= 4 ? 'Medium' : 'High';
  return (
    <span className={`badge risk-${Math.min(score, 6)}`} title={`Risk score ${score}/10`}>
      {label} · {score}
    </span>
  );
}

export function SingleSourceBadge({ count }) {
  if (count === 0) return <span className="badge badge-danger">Sole source</span>;
  if (count === 1) return <span className="badge badge-warn">1 alternative</span>;
  return <span className="badge badge-ok">{count} alternatives</span>;
}

export function NodeTypeBadge({ type }) {
  const meta = {
    Product: ['badge-node', '◈'],
    Component: ['badge-neutral', '▣'],
    Material: ['badge-neutral', '▤'],
    Supplier: ['badge-neutral', '▲'],
  };
  const [cls, icon] = meta[type] || ['badge-neutral', '•'];
  return <span className={`badge ${cls}`}>{icon} {type}</span>;
}