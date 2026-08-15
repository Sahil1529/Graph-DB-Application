import neo4j from 'neo4j-driver';
import 'dotenv/config';
const driver = neo4j.driver(process.env.NEO4J_URI, neo4j.auth.basic(process.env.NEO4J_USER, process.env.NEO4J_PASSWORD));
const tests = [
  'RETURN labels(n) AS l' ,
];
(async () => {
  try {
    const r = await driver.executeQuery('MATCH (n:Supplier) RETURN n.id AS id, labels(n) AS labels LIMIT 1');
    console.log('labels() =>', JSON.stringify(r.records[0].toObject()));
  } catch (e) { console.log('labels() FAIL:', e.message); }
  try {
    const r = await driver.executeQuery('MATCH (n:Supplier) RETURN n.id AS id, type(n) AS t LIMIT 1');
    console.log('type(n) =>', JSON.stringify(r.records[0].toObject()));
  } catch (e) { console.log('type(n) FAIL:', e.message); }
  await driver.close();
})();
