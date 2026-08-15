import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Loading, EmptyState, ErrorState } from '../components/States.jsx';
import { NodeTypeBadge } from '../components/Badges.jsx';
import GraphView from '../components/GraphView.jsx';

export default function ProductDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = () => {
    setError(null);
    setData(null);
    api
      .product(id)
      .then(setData)
      .catch((e) => setError(e.message));
  };

  useEffect(load, [id]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!data) return <Loading label="Building supply-chain graph…" />;
  if (!data.subgraph) {
    return <EmptyState icon="🧬" title="No supply chain" message="This product has no parts yet." />;
  }

  const { subgraph } = data;
  const suppliers = subgraph.nodes.filter((n) => n.label === 'Supplier');
  const materials = subgraph.nodes.filter((n) => n.label === 'Material');
  const components = subgraph.nodes.filter((n) => n.label === 'Component');

  return (
    <>
      <div className="page-header">
        <div>
          <h2>{data.name}</h2>
          <p className="muted">{data.sku} · {data.category}</p>
        </div>
        <div className="actions">
          <Link to="/products" className="btn">← All products</Link>
        </div>
      </div>

      <div className="grid" style={{ marginBottom: 20 }}>
        <div className="card stat">
          <div className="stat-num">{components.length}</div>
          <div className="stat-label">Components</div>
        </div>
        <div className="card stat">
          <div className="stat-num">{materials.length}</div>
          <div className="stat-label">Raw materials</div>
        </div>
        <div className="card stat">
          <div className="stat-num">{suppliers.length}</div>
          <div className="stat-label">Suppliers involved</div>
        </div>
      </div>

      <GraphView nodes={subgraph.nodes} edges={subgraph.edges} />

      <div className="card mt">
        <h3>Supply chain (parts list)</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Part</th>
                <th>Type</th>
                <th>Category</th>
                <th>Supplied by</th>
              </tr>
            </thead>
            <tbody>
              {subgraph.nodes
                .filter((n) => n.label !== 'Product')
                .map((n) => {
                  const edge = subgraph.edges.find((e) => e.type === 'SUPPLIES' && e.target === n.id);
                  const supplier = edge && subgraph.nodes.find((s) => s.id === edge.source);
                  return (
                    <tr key={n.id}>
                      <td className="strong">{n.name}</td>
                      <td><NodeTypeBadge type={n.label} /></td>
                      <td>{n.category || '—'}</td>
                      <td>
                        {supplier ? (
                          <Link to={`/suppliers/${supplier.id}`}>{supplier.name}</Link>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}