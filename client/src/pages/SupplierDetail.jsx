import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Loading, EmptyState, ErrorState } from '../components/States.jsx';
import { RiskBadge, SingleSourceBadge } from '../components/Badges.jsx';

export default function SupplierDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = () => {
    setError(null);
    setData(null);
    api
      .supplier(id)
      .then(setData)
      .catch((e) => setError(e.message));
  };

  useEffect(load, [id]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <Loading label="Loading supplier…" />;

  const soleSourced = data.items.filter((i) => i.alternativeCount === 0);
  const critical = soleSourced.length;

  return (
    <>
      <div className="page-header">
        <div>
          <h2>{data.name}</h2>
          <p className="muted">{data.id} · {data.country} · {data.speciality}</p>
        </div>
        <div className="actions">
          <RiskBadge score={data.riskScore} />
          <Link to="/suppliers" className="btn">← All suppliers</Link>
        </div>
      </div>

      <div className="detail-grid">
        <div>
          <div className="card">
            <h3>Profile</h3>
            <dl className="kv">
              <dt>Country</dt><dd>{data.country}</dd>
              <dt>Risk score</dt><dd><RiskBadge score={data.riskScore} /></dd>
              <dt>Speciality</dt><dd>{data.speciality}</dd>
              <dt>Items supplied</dt><dd>{data.items.length}</dd>
              <dt>Products at risk</dt><dd>{data.impactedProducts.length}</dd>
            </dl>
            {data.notes && <p className="muted" style={{ marginTop: 12 }}>{data.notes}</p>}
          </div>

          <div className="card mt">
            <h3>Items supplied</h3>
            {data.items.length === 0 ? (
              <EmptyState title="Nothing supplied" message="No SUPPLIES relationships for this supplier." />
            ) : (
              data.items.map((i) => (
                <div className="impact-item" key={i.itemId}>
                  <div className="impact-meta">
                    <strong>{i.itemName}</strong>
                    <span>{i.itemType} · {i.leadDays} days lead · ${i.price}</span>
                  </div>
                  <SingleSourceBadge count={i.alternativeCount} />
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <div className="card">
            <h3>
              Impact analysis — “{data.name} goes down”
            </h3>
            <p className="muted">
              End-products reachable through this supplier’s items via variable-length{' '}
              <span className="mono">:REQUIRES*1..6</span> traversal, with hop depth.
            </p>

            {data.impactedProducts.length === 0 ? (
              <EmptyState title="No impact" message="No products depend on this supplier." />
            ) : (
              <>
                <div className="badge badge-danger" style={{ marginBottom: 10 }}>
                  {data.impactedProducts.length} product{data.impactedProducts.length === 1 ? '' : 's'} affected
                </div>
                {data.impactedProducts.map((p) => (
                  <div className="impact-item" key={p.productId}>
                    <div className="impact-depth">{p.depth}</div>
                    <div className="impact-meta">
                      <Link to={`/products/${p.productId}`}><strong>{p.productName}</strong></Link>
                      <span>{p.productCategory}</span>
                    </div>
                    <span className="badge badge-neutral">depth {p.depth} hop{p.depth === 1 ? '' : 's'}</span>
                  </div>
                ))}
              </>
            )}
          </div>

          <div className="grid-2 mt">
            <div className="card">
              <h3>Declared backups</h3>
              {data.backups.length === 0 ? (
                <EmptyState icon="📭" title="No backups" message="No BACKUP_SOURCE relationships." />
              ) : (
                data.backups.map((b) => (
                  <div className="impact-item" key={b.id}>
                    <div className="impact-meta">
                      <Link to={`/suppliers/${b.id}`}><strong>{b.name}</strong></Link>
                      <span>{b.note}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="card">
              <h3>Backfill candidates</h3>
              <p className="muted">Other suppliers already wired into the affected products’ chains.</p>
              {data.backfill.length === 0 ? (
                <EmptyState icon="🧩" title="None found" message="No shared items with affected products." />
              ) : (
                data.backfill.map((b) => (
                  <div className="impact-item" key={`${b.id}-${b.productId}`}>
                    <div className="impact-meta">
                      <Link to={`/suppliers/${b.id}`}><strong>{b.name}</strong></Link>
                      <span>for {b.productName}</span>
                    </div>
                    <span className="badge badge-ok">{b.sharedItems} shared items</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {critical > 0 && (
            <div className="card mt" style={{ borderColor: '#f3c9c9', background: '#fdf7f7' }}>
              <h3 style={{ color: '#b91c1c' }}>⚠ {critical} sole-source item{critical === 1 ? '' : 's'}</h3>
              <p className="muted">
                These items have no alternative supplier. If {data.name} fails, production stops on
                every product that needs them. That is the single point of failure to resolve first.
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}