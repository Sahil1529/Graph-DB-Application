// All Cypher statements. Every value is passed via $parameters;
// nothing is ever concatenated into these strings.

/** Health check: trivial round-trip to verify connectivity/auth. */
export const PING = 'RETURN 1 AS ok';

/** Counts per label for the dashboard overview. */
export const LABEL_COUNTS = `
  UNWIND ['Supplier','Product','Component','Material'] AS label
  CALL { WITH label
         MATCH (n) WHERE labels(n)[0] = label
         RETURN count(n) AS total }
  RETURN label, total
  ORDER BY total DESC
`;

/** All suppliers with a quick stat of how many items they supply. */
export const LIST_SUPPLIERS = `
  MATCH (s:Supplier)
  OPTIONAL MATCH (s)-[sp:SUPPLIES]->(item)
  RETURN s.id AS id,
         s.name AS name,
         s.country AS country,
         s.riskScore AS riskScore,
         s.speciality AS speciality,
         count(sp) AS suppliedItemCount
  ORDER BY s.name
`;

/** Name search for suppliers (used by the autocomplete). */
export const SEARCH_SUPPLIERS = `
  MATCH (s:Supplier)
  WHERE toLower(s.name) CONTAINS toLower($query)
  RETURN s.id AS id, s.name AS name, s.country AS country
  ORDER BY s.name
  LIMIT 12
`;

/** All products, for the product list page. */
export const LIST_PRODUCTS = `
  MATCH (p:Product)
  OPTIONAL MATCH (p)-[r:REQUIRES]->(d)
  RETURN p.id AS id,
         p.name AS name,
         p.sku AS sku,
         p.category AS category,
         count(DISTINCT d) AS directParts
  ORDER BY p.name
`;

/**
 * HEADLINE #1 — Impact propagation.
 * A supplier fails: find every end-product reachable through its supplied
 * items via a *variable-length* REQUIRES traversal (multi-hop, up to 6
 * levels deep) and the shortest depth per product.
 */
export const SUPPLIER_IMPACT = `
  MATCH path = (p:Product)-[:REQUIRES*1..6]->(i)<-[:SUPPLIES]-(s:Supplier { id: $id })
  WITH p, s, min(length(path)) AS depth
  RETURN p.id AS productId,
         p.name AS productName,
         p.category AS productCategory,
         depth
  ORDER BY depth, productName
`;

/**
 * The items a supplier provides that are actually wired into products,
 * each with how many alternative suppliers exist for it.
 */
export const SUPPLIER_ITEMS = `
  MATCH (s:Supplier { id: $id })-[sp:SUPPLIES]->(item)
  RETURN labels(item)[0] AS itemType,
         item.name AS itemName,
         item.id AS itemId,
         sp.price AS price,
         sp.leadDays AS leadDays,
         size([ (other:Supplier)-[:SUPPLIES]->(item) WHERE other <> s | other ]) AS alternativeCount
  ORDER BY itemName
`;

/** Backup-source relationships declared by a supplier. */
export const SUPPLIER_BACKUPS = `
  MATCH (s:Supplier { id: $id })-[b:BACKUP_SOURCE]->(other:Supplier)
  RETURN other.id AS id, other.name AS name, b.note AS note
  ORDER BY other.name
`;

/**
 * HEADLINE #2 — Single-source risk.
 * Items with exactly ONE supplier: a single point of failure anywhere in
 * the network. Awkward in SQL (recursive joins + group/having).
 */
export const SINGLE_SOURCE_RISKS = `
  MATCH (item)-[sp:SUPPLIES]-(s:Supplier)
  WITH item, labels(item)[0] AS type, count(sp) AS suppliers
  WHERE suppliers = 1
  MATCH (item)-[r:REQUIRES]-(p:Product)  // used by at least one product
  WITH item, type, suppliers, count(DISTINCT p) AS productsAffected
  RETURN item.name AS itemName,
         type,
         item.category AS category,
         productsAffected,
         suppliers
  ORDER BY productsAffected DESC, itemName
  LIMIT 50
`;

/**
 * HEADLINE #3 — Impact concentration (bottleneck suppliers).
 * Suppliers whose items feed the most distinct end-products. These are the
 * nodes where a failure hurts the most.
 */
export const IMPACT_CONCENTRATION = `
  MATCH (s:Supplier)-[:SUPPLIES]->(item)<-[:REQUIRES*1..6]-(p:Product)
  RETURN s.id AS id,
         s.name AS name,
         s.riskScore AS riskScore,
         count(DISTINCT p) AS productsAffected
  ORDER BY productsAffected DESC, name
  LIMIT 15
`;

/**
 * HEADLINE #4 — Backfill candidates.
 * For a failing supplier, who already supplies *other* items used by the
 * affected products? (Supplier A, Supplier B and Product C all meet in
 * the graph — a 3-hop pattern SQL would need several joins to express.)
 */
export const BACKFILL_CANDIDATES = `
  MATCH (s:Supplier { id: $id })-[:SUPPLIES]->(i1)<-[:REQUIRES*1..3]-(p:Product)
  MATCH (p)-[:REQUIRES*1..3]->(i2)<-[:SUPPLIES]-(alt:Supplier)
  WHERE alt <> s AND i1 <> i2
  RETURN alt.id AS id,
         alt.name AS name,
         alt.country AS country,
         p.id AS productId,
         p.name AS productName,
         count(DISTINCT i2) AS sharedItems
  ORDER BY sharedItems DESC, alt.name
  LIMIT 10
`;

/**
 * Full supply-chain subgraph for a single product: product, its parts,
 * sub-parts, and the suppliers behind each leaf. Used to render the
 * force-directed graph in the UI.
 */
export const PRODUCT_SUBGRAPH = `
  MATCH (p:Product { id: $id })-[:REQUIRES*0..3]->(part)
  WITH p, collect(DISTINCT part) AS parts
  UNWIND parts AS parent
  MATCH (parent)-[r:REQUIRES]->(child)
  WHERE child IN parts
  OPTIONAL MATCH (child)<-[:SUPPLIES]-(s:Supplier)
  RETURN p.id AS productId, p.name AS productName,
         parent.id AS parentId, parent.name AS parentName,
         labels(parent)[0] AS parentType,
         child.id AS childId, child.name AS childName,
         labels(child)[0] AS childType,
         s.id AS supplierId, s.name AS supplierName,
         s.country AS supplierCountry, s.riskScore AS supplierRisk
`;

/** Just enough detail to render one product card in the list. */
export const PRODUCT_DETAIL = `
  MATCH (p:Product { id: $id })
  OPTIONAL MATCH (p)-[:REQUIRES]->(d)
  OPTIONAL MATCH (d)<-[:SUPPLIES]-(s:Supplier)
  RETURN p.id AS id,
         p.name AS name,
         p.sku AS sku,
         p.category AS category,
         p.description AS description,
         count(DISTINCT d) AS directParts,
         count(DISTINCT s) AS suppliers
`;

/** Supplier detail card data. */
export const SUPPLIER_DETAIL = `
  MATCH (s:Supplier { id: $id })
  RETURN s.id AS id, s.name AS name, s.country AS country,
         s.riskScore AS riskScore, s.speciality AS speciality,
         s.notes AS notes
`;
