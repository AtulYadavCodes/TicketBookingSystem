import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testsDirectory = path.dirname(fileURLToPath(import.meta.url));
const testPath = expect.getState().testPath;

if (!testPath) {
  throw new Error('Jest did not provide the current test file path.');
}

const testName = path.basename(testPath, path.extname(testPath));
process.env.DB_PATH = path.join(testsDirectory, `${testName}.db`);
