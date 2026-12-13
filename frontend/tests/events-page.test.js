import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import test from "node:test";

const frontendRoot = fileURLToPath(new URL("../", import.meta.url));

test("events page renders search filters and a clear action", async () => {
  const server = await createServer({
    configFile: fileURLToPath(new URL("../vite.config.js", import.meta.url)),
    root: frontendRoot,
    appType: "custom",
    server: { middlewareMode: true, hmr: false },
    plugins: [
      {
        name: "mock-axios",
        enforce: "pre",
        resolveId(source) {
          return source === "axios" ? "\0mock-axios" : null;
        },
        load(id) {
          return id === "\0mock-axios"
            ? "export default { get: async () => ({ data: { data: [] } }), post: async () => ({ data: { data: {} } }) };"
            : null;
        },
      },
    ],
  });

  try {
    const { default: EventsPage } = await server.ssrLoadModule(
      "/src/components/EventsPage.jsx",
    );
    const markup = renderToStaticMarkup(React.createElement(EventsPage));

    assert.match(markup, /<h1[^>]*>Events<\/h1>/);
    for (const name of [
      "name",
      "venue",
      "category",
      "dateFrom",
      "dateTo",
      "minPrice",
      "maxPrice",
    ]) {
      assert.match(markup, new RegExp(`name="${name}"`));
    }
    assert.match(markup, />Search</);
    assert.match(markup, />Clear</);
  } finally {
    await server.close();
  }
});
