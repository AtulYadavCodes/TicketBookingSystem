import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import test from "node:test";

const frontendRoot = fileURLToPath(new URL("../", import.meta.url));

test("my bookings page renders its heading", async () => {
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
    const { default: MyBookingsPage } = await server.ssrLoadModule(
      "/src/components/MyBookingsPage.jsx",
    );
    const markup = renderToStaticMarkup(
      React.createElement(MyBookingsPage),
    );

    assert.match(markup, /<h1[^>]*>My bookings<\/h1>/);
  } finally {
    await server.close();
  }
});
