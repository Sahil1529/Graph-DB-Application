import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Loading, EmptyState, ErrorState } from '../components/States.jsx';
import { NodeTypeBadge } from '../components/Badges.jsx';

export default function Risks() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .singleSourceRisks()
      .then(setItems)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Single-source risk register</h2>
          <p>
            Items with exactly one supplier — a single point of failure. Found with one Cypher query:{' '}
            <span className="mono">count(sp) = 1</span> over <span className="mono">SUPPLIES</span>.
          </p>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={() => window.location.reload()} />}
      {!error && !items && <Loading label="Scanning for single-source items…" />}
      {!error && items && items.length === 0 && (
        <EmptyState
          icon="✅"
          title="No single-source items"
          message="Every item has at least two suppliers — the network is fully redundant."
        />
      )}
      {!error && items && items.length > 0 && (
        <>
          <div className="card" style={{ borderColor: '#f3c9c9', background: '#fdf7f7', marginBottom: 20 }}>
            <strong style={{ color: '#b91c1c' }}>
              {items.length} item{items.length === 1 ? '' : 's'} depend on a single supplier.
            </strong>{' '}
            <span className="muted">If that supplier fails, every product below is at risk with no fallback.</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Products affected</th>
                </tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.itemName}>
                    <td className="strong">{i.itemName}</td>
                    <td><NodeTypeBadge type={i.type} /></td>
                    <td>{i.category || '—'}</td>
                    <td>{i.productsAffected} product{i.productsAffected === 1 ? '' : 's'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted mt">
            Tip: open one of these suppliers — e.g.{' '}
            <Link to="/suppliers/S-TRUENORTH">TrueNorth Materials</Link> (silicon wafers) — and run its
            impact analysis to see the ripple.
          </p>
        </>
      )}
    </>
  );
}