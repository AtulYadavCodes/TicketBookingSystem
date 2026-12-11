import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

const testsDirectory = path.dirname(fileURLToPath(import.meta.url));
const testDatabasePath = path.join(testsDirectory, "test.db");

export default async function globalSetup() {
  fs.mkdirSync(testsDirectory, { recursive: true });
  fs.rmSync(testDatabasePath, { force: true });

  const testDatabase = new Database(testDatabasePath);
  testDatabase.close();
}
