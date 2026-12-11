import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.DB_PATH = path.join(path.dirname(fileURLToPath(import.meta.url)), 'test.db');
