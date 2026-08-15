import neo4j from 'neo4j-driver';
import { getDriver } from '../driver.js';
import * as q from '../queries/cypher.js';

/** Recursively turn driver-specific value types into plain JSON. */
function plainify(value) {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(plainify);
  if (neo4j.isInt(value)) return value.toNumber();
  if (value instanceof Date) return value.toISOString();
  if (value instanceof neo4j.types.Node || value instanceof neo4j.types.Relationship) {
    return plainify(value.properties);
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = plainify(v);
    return out;
  }
  return value;
}

function rows(records) {
  return records.map((r) => plainify(r.toObject()));
}

async function run(cypher, params = {}) {
  const result = await getDriver().executeQuery(cypher, params, {
    database: 'neo4j',
  });
  return rows(result.records);
}

const asList = (r) => r;

export const graphService = {
  async ping() {
    const records = await run(q.PING);
    return records[0]?.ok === 1;
  },

  async overview() {
    const counts = await run(q.LABEL_COUNTS);
    const total = counts.reduce((sum, c) => sum + c.total, 0);
    return { counts, total };
  },

  async listSuppliers() {
    return asList(await run(q.LIST_SUPPLIERS));
  },

  async searchSuppliers(query) {
    return asList(await run(q.SEARCH_SUPPLIERS, { query }));
  },

  async listProducts() {
    return asList(await run(q.LIST_PRODUCTS));
  },

  async supplierDetail(id) {
    const detail = await run(q.SUPPLIER_DETAIL, { id });
    if (detail.length === 0) return null;
    const impact = await run(q.SUPPLIER_IMPACT, { id });
    return {
      ...detail[0],
      impactedProducts: impact,
    };
  },

  async supplierItems(id) {
    return asList(await run(q.SUPPLIER_ITEMS, { id }));
  },

  async supplierBackups(id) {
    return asList(await run(q.SUPPLIER_BACKUPS, { id }));
  },

  async backfillCandidates(id) {
    return asList(await run(q.BACKFILL_CANDIDATES, { id }));
  },

  async productDetail(id) {
    const detail = await run(q.PRODUCT_DETAIL, { id });
    return detail[0] || null;
  },

  async productSubgraph(id) {
    const subgraph = await run(q.PRODUCT_SUBGRAPH, { id });
    if (subgraph.length === 0) return null;

    const nodes = new Map();
    const edges = [];
    const addNode = (id, label, data) => {
      if (!id || nodes.has(id)) return;
      nodes.set(id, { id, label, ...data });
    };

    for (const row of subgraph) {
      addNode(row.productId, 'Product', {
        name: row.productName,
        level: 0,
        root: true,
      });
      addNode(row.parentId, row.parentType, { name: row.parentName });
      addNode(row.childId, row.childType, { name: row.childName });
      if (row.supplierId) {
        addNode(row.supplierId, 'Supplier', {
          name: row.supplierName,
          country: row.supplierCountry,
          riskScore: row.supplierRisk,
        });
      }

      edges.push({
        source: row.parentId,
        target: row.childId,
        type: 'REQUIRES',
      });
      if (row.supplierId) {
        edges.push({
          source: row.supplierId,
          target: row.childId,
          type: 'SUPPLIES',
        });
      }
    }

    return {
      productId: subgraph[0].productId,
      productName: subgraph[0].productName,
      nodes: [...nodes.values()],
      edges,
    };
  },

  async singleSourceRisks() {
    return asList(await run(q.SINGLE_SOURCE_RISKS));
  },

  async impactConcentration() {
    return asList(await run(q.IMPACT_CONCENTRATION));
  },

  async impactedProducts(id) {
    return asList(await run(q.SUPPLIER_IMPACT, { id }));
  },
};