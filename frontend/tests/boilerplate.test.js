import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const frontendDirectory = new URL("../", import.meta.url);

test("frontend provides a React app and Vite development scripts", async () => {
  const packageJson = JSON.parse(
    await readFile(new URL("package.json", frontendDirectory), "utf8"),
  );
  const html = await readFile(new URL("index.html", frontendDirectory), "utf8");
  const entryPoint = await readFile(
    new URL("src/main.jsx", frontendDirectory),
    "utf8",
  );

  assert.equal(typeof packageJson.scripts.dev, "string");
  assert.equal(typeof packageJson.scripts.build, "string");
  assert.ok(packageJson.dependencies.react);
  assert.ok(packageJson.dependencies["react-dom"]);
  assert.ok(packageJson.devDependencies.vite);
  assert.match(html, /\/src\/main\.jsx/);
  assert.match(entryPoint, /createRoot/);
});
