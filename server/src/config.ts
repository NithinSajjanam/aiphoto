import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';

const rootEnv = fileURLToPath(new URL('../../.env', import.meta.url));
const serverEnv = fileURLToPath(new URL('../.env', import.meta.url));

// Support either a root .env (recommended) or a server/.env file.
for (const path of [rootEnv, serverEnv]) {
  if (existsSync(path)) {
    loadEnv({ path, override: false });
  }
}
