import { useEffect, useState } from 'react';
import { NavLink, Routes, Route } from 'react-router-dom';
import { api } from './lib/api.js';

import Dashboard from './pages/Dashboard.jsx';
import Suppliers from './pages/Suppliers.jsx';
import SupplierDetail from './pages/SupplierDetail.jsx';
import Products from './pages/Products.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Risks from './pages/Risks.jsx';

function App() {
  const [dbStatus, setDbStatus] = useState('checking');

  useEffect(() => {
    let alive = true;
    api
      .ping()
      .then((r) => alive && setDbStatus(r.ok ? 'online' : 'error'))
      .catch(() => alive && setDbStatus('error'));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="app">
      <header className="nav">
        <div className="brand">
          <span className="brand-mark">◈</span>
          <div>
            <h1>GraphChain</h1>
            <p>Supply-chain impact explorer · CognoDB</p>
          </div>
        </div>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/suppliers">Suppliers</NavLink>
          <NavLink to="/products">Products</NavLink>
          <NavLink to="/risks">Risk register</NavLink>
        </nav>
        <span className={`db-dot db-dot-${dbStatus}`} title={`Database: ${dbStatus}`}>
          {dbStatus === 'online' ? 'DB online' : dbStatus === 'error' ? 'DB unreachable' : '…'}
        </span>
      </header>

      {dbStatus === 'error' && (
        <div className="banner banner-error">
          <strong>Can’t reach the graph database.</strong>{' '}
          The API is up, but live data won’t load until CognoDB is reachable. Check your connection
          settings and try again shortly.
        </div>
      )}

      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/suppliers" element={<Suppliers />} />
          <Route path="/suppliers/:id" element={<SupplierDetail />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetail />} />
          <Route path="/risks" element={<Risks />} />
        </Routes>
      </main>

      <footer className="footer">
        Built on <strong>CognoDB</strong> (openCypher over Bolt) · a demonstration of graph data modeling
      </footer>
    </div>
  );
}

export default App;