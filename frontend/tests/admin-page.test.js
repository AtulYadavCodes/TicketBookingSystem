import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import test from "node:test";

const frontendRoot = fileURLToPath(new URL("../", import.meta.url));

test("admin page limits access and renders the event form for admins", async () => {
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
            ? "export default { get: async () => ({ data: { data: [] } }), post: async () => ({ data: { data: {} } }), put: async () => ({ data: { data: {} } }), delete: async () => ({ data: { data: {} } }) };"
            : null;
        },
      },
    ],
  });

  try {
    const { default: AdminPage } = await server.ssrLoadModule(
      "/src/components/AdminPage.jsx",
    );
    const userMarkup = renderToStaticMarkup(
      React.createElement(AdminPage, { userRole: "user" }),
    );
    const adminMarkup = renderToStaticMarkup(
      React.createElement(AdminPage, { userRole: "admin" }),
    );

    assert.match(userMarkup, /Admin only/);
    assert.match(adminMarkup, /<h1[^>]*>Create event<\/h1>/);
    for (const name of [
      "code",
      "name",
      "venue",
      "category",
      "dateTime",
      "ticketPrice",
      "seatsAvailable",
    ]) {
      assert.match(adminMarkup, new RegExp(`name="${name}"`));
    }
  } finally {
    await server.close();
  }
});
