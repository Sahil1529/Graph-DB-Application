import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Loading, EmptyState, ErrorState } from '../components/States.jsx';

export default function Products() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .products()
      .then(setProducts)
      .catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <div className="page-header">
        <div>
          <h2>Products</h2>
          <p>Every finished product, and how many direct parts its bill of materials lists.</p>
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={() => window.location.reload()} />}
      {!error && !products && <Loading label="Loading products…" />}
      {!error && products && products.length === 0 && (
        <EmptyState title="No products" message="Seed the database first." />
      )}
      {!error && products && products.length > 0 && (
        <div className="grid-3">
          {products.map((p) => (
            <Link to={`/products/${p.id}`} className="card link-card" key={p.id}>
              <h3 style={{ margin: 0 }}>{p.name}</h3>
              <p className="tag" style={{ marginTop: 4 }}>{p.sku}</p>
              <div className="flex" style={{ marginTop: 12, justifyContent: 'space-between' }}>
                <span className="badge badge-node">{p.category}</span>
                <span className="muted">{p.directParts} direct parts</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}