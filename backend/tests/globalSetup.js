import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const testsDirectory = path.dirname(fileURLToPath(import.meta.url));
const testDatabasePath = path.join(testsDirectory, "test.db");

export default async function globalSetup() {
  fs.mkdirSync(testsDirectory, { recursive: true });

  const testDatabasePaths = [
    testDatabasePath,
    ...fs
      .readdirSync(testsDirectory)
      .filter((fileName) => fileName.endsWith(".test.js"))
      .map((fileName) => {
        const testName = path.basename(fileName, path.extname(fileName));
        return path.join(testsDirectory, `${testName}.db`);
      }),
  ];

  for (const databasePath of testDatabasePaths) {
    for (const suffix of ["", "-journal", "-shm", "-wal"]) {
      fs.rmSync(`${databasePath}${suffix}`, { force: true });
    }
  }
}
