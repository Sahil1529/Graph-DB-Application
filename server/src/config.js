import 'dotenv/config';

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". ` +
      'Create server/.env from server/.env.example with your CognoDB connection details.'
    );
  }
  return value;
}

export const config = {
  uri: requireEnv('NEO4J_URI'),
  user: requireEnv('NEO4J_USER'),
  password: requireEnv('NEO4J_PASSWORD'),
  port: Number(process.env.PORT || 3001),
  host: process.env.HOST || '0.0.0.0',
};