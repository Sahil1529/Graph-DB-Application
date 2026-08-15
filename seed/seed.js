import 'dotenv/config';
import neo4j from 'neo4j-driver';

// ------------------------------------------------------------------
// Seed data: a fictional electronics maker ("Nova Electronics") with a
// multi-tier supplier network. Hand-written so the relationships read
// like a real BOM (bill of materials): Products -> Components -> Materials,
// and suppliers underneath the parts they sell.
// ------------------------------------------------------------------

const SUPPLIERS = [
  { id: 'S-HELIOS', name: 'Helios Semiconductors', country: 'Singapore', riskScore: 2, speciality: 'System-on-Chip fabrication', notes: 'Primary SoC vendor.' },
  { id: 'S-CYRUS',  name: 'Cyrus Foundry', country: 'Vietnam', riskScore: 4, speciality: 'SoC fabrication', notes: 'Alternate SoC source.' },
  { id: 'S-MEMCORE', name: 'MemCore Memory', country: 'South Korea', riskScore: 3, speciality: 'DRAM modules', notes: '' },
  { id: 'S-FLASHPEAK', name: 'FlashPeak Storage', country: 'Taiwan', riskScore: 3, speciality: 'NAND / SSD modules', notes: '' },
  { id: 'S-LUMIA', name: 'Lumia Displayworks', country: 'South Korea', riskScore: 4, speciality: 'OLED displays', notes: 'Display panels.' },
  { id: 'S-VOLTAIC', name: 'Voltaic Cells', country: 'China', riskScore: 5, speciality: 'Battery packs', notes: 'Known port-strike exposure.' },
  { id: 'S-IONKAST', name: 'IonKast', country: 'South Korea', riskScore: 3, speciality: 'Battery packs', notes: 'Second battery vendor.' },
  { id: 'S-OPTIX', name: 'Optix Imaging', country: 'Japan', riskScore: 2, speciality: 'Camera modules', notes: '' },
  { id: 'S-AETHER', name: 'AetherWave RF', country: 'United States', riskScore: 6, speciality: 'RF / Wi-Fi modules', notes: 'Export-license sensitivity.' },
  { id: 'S-SONIC', name: 'SonicCore Audio', country: 'Germany', riskScore: 2, speciality: 'Audio codecs & amps', notes: '' },
  { id: 'S-RADIA', name: 'RadiaLink Antennas', country: 'China', riskScore: 4, speciality: 'Antenna modules', notes: '' },
  { id: 'S-POWERGRID', name: 'PowerGrid Semi', country: 'India', riskScore: 3, speciality: 'Power-management ICs', notes: '' },
  { id: 'S-MIDNIGHT', name: 'Midnight Metalworks', country: 'UAE', riskScore: 2, speciality: 'CNC aluminum chassis', notes: '' },
  { id: 'S-CIRCUIT', name: 'CircuitForge PCB', country: 'Taiwan', riskScore: 3, speciality: 'Mainboards', notes: '' },
  { id: 'S-TRUENORTH', name: 'TrueNorth Materials', country: 'United States', riskScore: 4, speciality: 'Silicon wafers', notes: 'Sole silicon supplier.' },
  { id: 'S-ANDES', name: 'Andean Lithium', country: 'Chile', riskScore: 5, speciality: 'Lithium cells', notes: 'Mining/geopolitical exposure.' },
  { id: 'S-AURORA', name: 'Aurora Glass', country: 'Japan', riskScore: 3, speciality: 'Display & optic glass', notes: '' },
  { id: 'S-RAREMET', name: 'Rare Metals Co', country: 'China', riskScore: 6, speciality: 'Rare-earth magnets', notes: 'Export controls on magnets.' },
  { id: 'S-REDBRICK', name: 'RedBrick Chemicals', country: 'Germany', riskScore: 3, speciality: 'Capacitors & wafer chemicals', notes: 'Sole capacitor supplier.' },
  { id: 'S-COPPERWIRE', name: 'Peru Copper Works', country: 'Peru', riskScore: 4, speciality: 'Wound copper & wiring', notes: '' },
];

const MATERIALS = [
  { id: 'M-SILICON-WAFER', name: 'Silicon wafer', category: 'Raw' },
  { id: 'M-LITHIUM-CELL', name: 'Lithium cell', category: 'Raw' },
  { id: 'M-DRAM-DIE', name: 'DRAM die', category: 'Raw' },
  { id: 'M-NAND-DIE', name: 'NAND die', category: 'Raw' },
  { id: 'M-ALUMINUM', name: 'Aluminum billet', category: 'Raw' },
  { id: 'M-COPPER', name: 'Copper wire', category: 'Raw' },
  { id: 'M-GLASS', name: 'Gorilla glass sheet', category: 'Raw' },
  { id: 'M-OPTIC', name: 'Optical glass', category: 'Raw' },
  { id: 'M-RARE-EARTH', name: 'Rare-earth magnet', category: 'Raw' },
  { id: 'M-FR4', name: 'FR4 laminate', category: 'Raw' },
  { id: 'M-CAP', name: 'Ceramic capacitor', category: 'Raw' },
  { id: 'M-PLASTIC', name: 'Engineering plastic resin', category: 'Raw' },
  { id: 'M-GOLD', name: 'Gold bonding wire', category: 'Raw' },
  { id: 'M-POWERMOS', name: 'Power MOSFET wafer', category: 'Raw' },
  { id: 'M-ELECTROLYTE', name: 'Battery electrolyte', category: 'Raw' },
  { id: 'M-OLED', name: 'OLED emissive layer', category: 'Raw' },
];

const COMPONENTS = [
  { id: 'C-SOC', name: 'App SoC', category: 'Compute', },
  { id: 'C-RAM', name: 'Memory module', category: 'Memory',  },
  { id: 'C-SSD', name: 'SSD module', category: 'Memory',  },
  { id: 'C-DISP', name: 'OLED display', category: 'Display',  },
  { id: 'C-BATT', name: 'Battery pack', category: 'Power', },
  { id: 'C-CAM', name: 'Camera module', category: 'Optics', },
  { id: 'C-WIFI', name: 'Wi-Fi / RF module', category: 'Connectivity', },
  { id: 'C-AUDIO', name: 'Audio codec + amp', category: 'Audio', },
  { id: 'C-ANT', name: 'Antenna array', category: 'Connectivity', },
  { id: 'C-PMIC', name: 'Power-management IC', category: 'Power', },
  { id: 'C-FRAME', name: 'Aluminum chassis', category: 'Mechanical', },
  { id: 'C-PCB', name: 'Mainboard', category: 'Electronics', },
  { id: 'C-CHARGER', name: 'Wireless-charge coil', category: 'Power', },
  { id: 'C-SENSOR', name: 'GPS / IMU module', category: 'Sensors', },
  { id: 'C-FAN', name: 'Cooling fan', category: 'Mechanical', },
  { id: 'C-PORT', name: 'USB-C connector', category: 'Mechanical', },
  { id: 'C-MOTOR', name: 'Haptic motor', category: 'Mechanical', },
  { id: 'C-MIC', name: 'Microphone array', category: 'Audio', },
];

const PRODUCTS = [
  { id: 'P-NOVAPHONE-X', name: 'NovaPhone X', sku: 'NPHX-2026', category: 'Phone', description: 'Flagship smartphone.' },
  { id: 'P-NOVAPAD', name: 'NovaPad Air', sku: 'NPAD-2026', category: 'Tablet', description: 'Light thin tablet.' },
  { id: 'P-NOVABOOK', name: 'NovaBook Pro', sku: 'NBK-2026', category: 'Laptop', description: '14-inch pro laptop.' },
  { id: 'P-NOVAWATCH', name: 'NovaWatch S', sku: 'NWCH-2026', category: 'Wearable', description: 'Smartwatch.' },
  { id: 'P-NOVABUDS', name: 'NovaBuds Pro', sku: 'NBDS-2026', category: 'Audio', description: 'True-wireless earbuds.' },
  { id: 'P-NOVACAM', name: 'NovaCam 4K', sku: 'NCAM-2026', category: 'Camera', description: 'Action camera.' },
  { id: 'P-NOVASPEAKER', name: 'NovaSpeaker', sku: 'NSPK-2026', category: 'Audio', description: 'Smart speaker.' },
  { id: 'P-NOVAVR', name: 'NovaVR Headset', sku: 'NVR-2026', category: 'XR', description: 'VR headset.' },
];

// Material -> who supplies it (item id -> supplier ids).
const MATERIAL_SUPPLY = {
  'M-SILICON-WAFER': ['S-TRUENORTH'],
  'M-LITHIUM-CELL': ['S-ANDES'],
  'M-DRAM-DIE': ['S-MEMCORE', 'S-FLASHPEAK'],
  'M-NAND-DIE': ['S-FLASHPEAK', 'S-MEMCORE'],
  'M-ALUMINUM': ['S-MIDNIGHT'],
  'M-COPPER': ['S-COPPERWIRE'],
  'M-GLASS': ['S-AURORA', 'S-LUMIA'],
  'M-OPTIC': ['S-AURORA'],
  'M-RARE-EARTH': ['S-RAREMET'],
  'M-FR4': ['S-CIRCUIT', 'S-REDBRICK'],
  'M-CAP': ['S-REDBRICK'],
  'M-PLASTIC': ['S-RADIA', 'S-CIRCUIT'],
  'M-GOLD': ['S-TRUENORTH', 'S-CYRUS'],
  'M-POWERMOS': ['S-POWERGRID'],
  'M-ELECTROLYTE': ['S-ANDES', 'S-VOLTAIC'],
  'M-OLED': ['S-REDBRICK'],
};

// Component -> what it requires (component or material id, with qty).
const COMPONENT_REQUIRES = {
  'C-SOC': { 'M-SILICON-WAFER': 1, 'M-GOLD': 0.02, 'M-CAP': 12, 'M-POWERMOS': 0.2 },
  'C-RAM': { 'M-DRAM-DIE': 8, 'M-FR4': 0.1 },
  'C-SSD': { 'M-NAND-DIE': 8, 'M-FR4': 0.1 },
  'C-DISP': { 'M-GLASS': 1, 'M-OLED': 1, 'M-OPTIC': 0.5 },
  'C-BATT': { 'M-LITHIUM-CELL': 8, 'M-ELECTROLYTE': 0.6, 'M-COPPER': 0.3 },
  'C-CAM': { 'M-OPTIC': 1.5, 'M-SILICON-WAFER': 0.4, 'M-CAP': 4 },
  'C-WIFI': { 'M-CAP': 8, 'M-GOLD': 0.01 },
  'C-AUDIO': { 'M-RARE-EARTH': 2, 'M-COPPER': 0.2 },
  'C-ANT': { 'M-COPPER': 0.3, 'M-PLASTIC': 0.4 },
  'C-PMIC': { 'M-POWERMOS': 1, 'M-CAP': 10, 'M-FR4': 0.05 },
  'C-FRAME': { 'M-ALUMINUM': 1.4 },
  'C-PCB': { 'M-FR4': 1, 'M-COPPER': 0.5, 'M-CAP': 40 },
  'C-CHARGER': { 'M-COPPER': 0.8, 'M-PLASTIC': 0.3 },
  'C-SENSOR': { 'M-SILICON-WAFER': 0.5, 'M-CAP': 6 },
  'C-FAN': { 'M-ALUMINUM': 0.3, 'M-COPPER': 0.1 },
  'C-PORT': { 'M-COPPER': 0.2, 'M-PLASTIC': 0.2 },
  'C-MOTOR': { 'M-RARE-EARTH': 1.2, 'M-COPPER': 0.4 },
  'C-MIC': { 'M-SILICON-WAFER': 0.2, 'M-CAP': 2 },
};

// Supplier -> which components they supply.
const COMPONENT_SUPPLY = {
  'C-SOC': ['S-HELIOS', 'S-CYRUS'],
  'C-RAM': ['S-MEMCORE'],
  'C-SSD': ['S-FLASHPEAK'],
  'C-DISP': ['S-LUMIA', 'S-AURORA'],
  'C-BATT': ['S-VOLTAIC', 'S-IONKAST'],
  'C-CAM': ['S-OPTIX'],
  'C-WIFI': ['S-AETHER'],
  'C-AUDIO': ['S-SONIC'],
  'C-ANT': ['S-RADIA'],
  'C-PMIC': ['S-POWERGRID'],
  'C-FRAME': ['S-MIDNIGHT'],
  'C-PCB': ['S-CIRCUIT', 'S-FLASHPEAK'],
  'C-CHARGER': ['S-POWERGRID', 'S-RADIA'],
  'C-SENSOR': ['S-OPTIX', 'S-CYRUS'],
  'C-FAN': ['S-MIDNIGHT', 'S-COPPERWIRE'],
  'C-PORT': ['S-RADIA', 'S-COPPERWIRE'],
  'C-MOTOR': ['S-RAREMET', 'S-SONIC'],
  'C-MIC': ['S-SONIC', 'S-OPTIX'],
};

// Product -> components required (qty).
const PRODUCT_REQUIRES = {
  'P-NOVAPHONE-X': { 'C-SOC': 1, 'C-RAM': 1, 'C-SSD': 1, 'C-DISP': 1, 'C-BATT': 1, 'C-CAM': 2, 'C-WIFI': 1, 'C-AUDIO': 1, 'C-ANT': 1, 'C-PMIC': 1, 'C-FRAME': 1, 'C-PCB': 1, 'C-MOTOR': 1, 'C-MIC': 3 },
  'P-NOVAPAD': { 'C-SOC': 1, 'C-RAM': 1, 'C-SSD': 1, 'C-DISP': 1, 'C-BATT': 1, 'C-CAM': 1, 'C-WIFI': 1, 'C-AUDIO': 1, 'C-FRAME': 1, 'C-PCB': 1 },
  'P-NOVABOOK': { 'C-SOC': 1, 'C-RAM': 2, 'C-SSD': 1, 'C-DISP': 1, 'C-BATT': 1, 'C-CAM': 1, 'C-WIFI': 1, 'C-AUDIO': 1, 'C-FAN': 2, 'C-PCB': 1, 'C-FRAME': 1, 'C-PORT': 2 },
  'P-NOVAWATCH': { 'C-SOC': 1, 'C-RAM': 1, 'C-SSD': 1, 'C-DISP': 1, 'C-BATT': 1, 'C-WIFI': 1, 'C-SENSOR': 1, 'C-MOTOR': 1, 'C-PCB': 1 },
  'P-NOVABUDS': { 'C-SOC': 1, 'C-BATT': 1, 'C-AUDIO': 1, 'C-MIC': 4, 'C-ANT': 1, 'C-MOTOR': 1, 'C-PCB': 1 },
  'P-NOVACAM': { 'C-SOC': 1, 'C-RAM': 1, 'C-SSD': 1, 'C-CAM': 1, 'C-BATT': 1, 'C-WIFI': 1, 'C-SENSOR': 1, 'C-PCB': 1 },
  'P-NOVASPEAKER': { 'C-SOC': 1, 'C-AUDIO': 2, 'C-WIFI': 1, 'C-BATT': 1, 'C-ANT': 1, 'C-PCB': 1 },
  'P-NOVAVR': { 'C-SOC': 1, 'C-RAM': 1, 'C-SSD': 1, 'C-DISP': 2, 'C-WIFI': 1, 'C-AUDIO': 1, 'C-MOTOR': 1, 'C-PCB': 1, 'C-FRAME': 1 },
};

// Declared backup relationships (supplier that can step in).
const BACKUPS = [
  { from: 'S-HELIOS', to: 'S-CYRUS', note: 'Same SoC wafer designs.' },
  { from: 'S-VOLTAIC', to: 'S-IONKAST', note: 'Pre-qualified battery packs.' },
  { from: 'S-LUMIA', to: 'S-AURORA', note: 'Can expedite panel substrate.' },
  { from: 'S-CIRCUIT', to: 'S-REDBRICK', note: 'Laminate + fab capacity.' },
  { from: 'S-MIDNIGHT', to: 'S-COPPERWIRE', note: 'CNC capacity share.' },
];

// ------------------------------------------------------------

import { getDriver } from '../server/src/driver.js';

function buildLists() {
  const supplies = [];
  for (const [item, suppliers] of Object.entries(MATERIAL_SUPPLY)) {
    for (const supplier of suppliers) {
      supplies.push({ supplier, item });
    }
  }
  for (const [item, suppliers] of Object.entries(COMPONENT_SUPPLY)) {
    for (const supplier of suppliers) {
      supplies.push({ supplier, item });
    }
  }

  const requires = [];
  for (const [parent, children] of Object.entries(COMPONENT_REQUIRES)) {
    for (const [child, qty] of Object.entries(children)) {
      requires.push({ from: parent, to: child, qty });
    }
  }
  for (const [parent, children] of Object.entries(PRODUCT_REQUIRES)) {
    for (const [child, qty] of Object.entries(children)) {
      requires.push({ from: parent, to: child, qty });
    }
  }

  return { supplies, requires };
}

async function runCypher(session, cypher, params) {
  await session.run(cypher, params);
}

async function main() {
  const { supplies, requires } = buildLists();

  const session = getDriver().session();
  try {
    console.log('🗂️  Seeding CognoDB…');
    console.log(`   suppliers=${SUPPLIERS.length} materials=${MATERIALS.length} components=${COMPONENTS.length} products=${PRODUCTS.length}`);
    console.log(`   supplies=${supplies.length} requires=${requires.length} backups=${BACKUPS.length}`);

    await runCypher(session, `
      UNWIND $nodes AS n
      MERGE (x:Supplier { id: n.id })
      SET x += n
    `, { nodes: SUPPLIERS });

    await runCypher(session, `
      UNWIND $nodes AS n
      MERGE (x:Material { id: n.id })
      SET x += n
    `, { nodes: MATERIALS });

    await runCypher(session, `
      UNWIND $nodes AS n
      MERGE (x:Component { id: n.id })
      SET x += n
    `, { nodes: COMPONENTS });

    await runCypher(session, `
      UNWIND $nodes AS n
      MERGE (x:Product { id: n.id })
      SET x += n
    `, { nodes: PRODUCTS });

    await runCypher(session, `
      UNWIND $rels AS rel
      MATCH (s:Supplier { id: rel.supplier })
      MATCH (item { id: rel.item })
      MERGE (s)-[r:SUPPLIES]->(item)
      SET r.price = toFloat(5 + round(rand() * 90)),
          r.leadDays = toInteger(10 + round(rand() * 60))
      RETURN count(r) AS made
    `, { rels: supplies });

    await runCypher(session, `
      UNWIND $rels AS rel
      MATCH (a { id: rel.from })
      MATCH (b { id: rel.to })
      MERGE (a)-[r:REQUIRES]->(b)
      SET r.qty = rel.qty
      RETURN count(r) AS made
    `, { rels: requires });

    await runCypher(session, `
      UNWIND $rels AS rel
      MATCH (a:Supplier { id: rel.from })
      MATCH (b:Supplier { id: rel.to })
      MERGE (a)-[r:BACKUP_SOURCE]->(b)
      SET r.note = rel.note
      RETURN count(r) AS made
    `, { rels: BACKUPS });

    const res = await session.run(`
      MATCH (n) RETURN labels(n)[0] AS label, count(*) AS total
      ORDER BY total DESC
    `);
    console.log('✅ Seed complete. Current node counts:');
    for (const r of res.records) {
      console.log(`   ${r.get('label')}: ${r.get('total')}`);
    }
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await session.close();
    await getDriver().close();
  }
}

main();