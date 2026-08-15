import neo4j from 'neo4j-driver';
import { config } from './config.js';

let driver = null;

export function getDriver() {
  if (!driver) {
    driver = neo4j.driver(
      config.uri,
      neo4j.auth.basic(config.user, config.password),
      { maxConnectionPoolSize: 20 }
    );
  }
  return driver;
}

export async function closeDriver() {
  if (driver) {
    await driver.close();
    driver = null;
  }
}
