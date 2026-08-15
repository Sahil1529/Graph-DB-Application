import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Loading, EmptyState, ErrorState } from '../components/States.jsx';
import { RiskBadge } from '../components/Badges.jsx';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all([api.overview(), api.concentration(), api.singleSourceRisks()])
      .then(([overview, concentration, risks]) => alive && setData({ overview, concentration, risks }))
      .catch((e) => alive && setError(e.message));
    return () => { alive = false; };
  }, []);

  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;
  if (!data) return <Loading label="Loading network overview…" />;

  const counts = Object.fromEntries(data.overview.counts.map((c) => [c.label, c.total]));
  const riskCount = data.risks.length;

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Supply network dashboard</h2>
          <p>
            A multi-tier supplier graph for <strong>Nova Electronics</strong>. Find single points of
            failure and see how a failure ripples to finished products.
          </p>
        </div>
      </div>

      <div className="grid">
        <div className="card stat">
          <div className="stat-num">{counts.Supplier || 0}</div>
          <div className="stat-label">Suppliers</div>
          <div className="stat-note">across {data.overview.total || 0} total nodes</div>
        </div>
        <div className="card stat">
          <div className="stat-num">{counts.Product || 0}</div>
          <div className="stat-label">Products</div>
          <div className="stat-note">each with a multi-tier bill of materials</div>
        </div>
        <div className="card stat">
          <div className="stat-num">{counts.Component || 0}</div>
          <div className="stat-label">Components</div>
          <div className="stat-note">{counts.Material || 0} raw materials underneath</div>
        </div>
        <Link to="/risks" className="card stat link-card">
          <div className="stat-num" style={{ color: riskCount > 0 ? '#b91c1c' : undefined }}>{riskCount}</div>
          <div className="stat-label">Single-source items</div>
          <div className="stat-note">no alternative supplier — review the risk register →</div>
        </Link>
      </div>

      <div className="grid-2 mt">
        <div className="card">
          <h3>Where a failure hurts most</h3>
          <p className="muted">Suppliers ranked by how many distinct products depend on their items (multi-hop).</p>
          {data.concentration.length === 0 ? (
            <EmptyState title="No data" message="No suppliers feed any products yet." />
          ) : (
            data.concentration.slice(0, 8).map((s, i) => (
              <div className="impact-item" key={s.id}>
                <div className="impact-depth">{i + 1}</div>
                <div className="impact-meta">
                  <Link to={`/suppliers/${s.id}`}><strong>{s.name}</strong></Link>
                  <span>{s.country}</span>
                </div>
                <RiskBadge score={s.riskScore} />
                <span className="badge badge-warn">{s.productsAffected} products</span>
              </div>
            ))
          )}
        </div>

        <div className="card">
          <h3>Start an impact analysis</h3>
          <p className="muted">Pick a supplier to trace every affected product through its supply chain.</p>
          <div className="flex flex-wrap" style={{ marginTop: 12 }}>
            <Link to="/suppliers" className="btn btn-primary">Browse suppliers</Link>
            <Link to="/products" className="btn">Explore products</Link>
          </div>
          <div className="muted mt" style={{ fontSize: 13 }}>
            Try <Link to="/suppliers/S-TRUENORTH">TrueNorth Materials</Link> (sole silicon wafer
            source) or <Link to="/suppliers/S-ANDES">Andean Lithium</Link> (sole lithium cells) to see
            the deepest ripple effects.
          </div>
        </div>
      </div>
    </>
  );
}