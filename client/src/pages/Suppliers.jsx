import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Loading, EmptyState, ErrorState } from '../components/States.jsx';
import { RiskBadge } from '../components/Badges.jsx';

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState(null);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);

  const load = (q) => {
    setError(null);
    setSearching(true);
    (q ? api.searchSuppliers(q) : api.suppliers())
      .then(setSuppliers)
      .catch((e) => setError(e.message))
      .finally(() => setSearching(false));
  };

  useEffect(() => load(''), []);

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Suppliers</h2>
          <p>Every vendor in the network, with the risk we’ve scored them on.</p>
        </div>
        <div className="search-box">
          <input
            value={query}
            placeholder="Search suppliers…"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load(query)}
          />
          <button className="btn btn-primary" onClick={() => load(query)} disabled={searching}>
            {searching ? '…' : 'Search'}
          </button>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={() => load(query)} />}
      {!error && !suppliers && <Loading label="Loading suppliers…" />}
      {!error && suppliers && suppliers.length === 0 && (
        <EmptyState title="No suppliers found" message="Try a different search term." />
      )}
      {!error && suppliers && suppliers.length > 0 && (
        <div className="grid-3">
          {suppliers.map((s) => (
            <Link to={`/suppliers/${s.id}`} className="card link-card" key={s.id}>
              <div className="flex" style={{ justifyContent: 'space-between' }}>
                <h3 style={{ margin: 0 }}>{s.name}</h3>
                <RiskBadge score={s.riskScore} />
              </div>
              <p className="muted" style={{ marginTop: 6 }}>{s.speciality}</p>
              <div className="muted" style={{ marginTop: 8 }}>
                {s.country} · supplies {s.suppliedItemCount} item{s.suppliedItemCount === 1 ? '' : 's'}
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}