const BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  let body = null;
  try {
    body = await res.json();
  } catch {
    /* non-JSON body */
  }

  if (!res.ok) {
    throw new ApiError(body?.message || `Request failed (${res.status})`, res.status);
  }
  return body;
}

export const api = {
  overview: () => request('/overview'),
  ping: () => request('/ping', { method: 'POST' }),

  suppliers: () => request('/suppliers'),
  searchSuppliers: (q) => request(`/suppliers/search?q=${encodeURIComponent(q)}`),
  supplier: (id) => request(`/suppliers/${encodeURIComponent(id)}`),

  products: () => request('/products'),
  product: (id) => request(`/products/${encodeURIComponent(id)}`),

  singleSourceRisks: () => request('/risks/single-source'),
  concentration: () => request('/risks/concentration'),
};