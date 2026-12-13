import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import test from "node:test";

const frontendRoot = fileURLToPath(new URL("../", import.meta.url));

test("auth page starts with login fields and a register mode toggle", async () => {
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
            ? "export default { post: async () => ({ data: { data: {} } }) };"
            : null;
        },
      },
    ],
  });

  try {
    const { default: AuthPage } = await server.ssrLoadModule(
      "/src/components/AuthPage.jsx",
    );
    const markup = renderToStaticMarkup(
      React.createElement(AuthPage, { onAuthenticated() {} }),
    );

    assert.match(markup, /<h1[^>]*>Log in<\/h1>/);
    assert.match(markup, /type="email"/);
    assert.match(markup, /type="password"/);
    assert.match(markup, /Create an account/);
  } finally {
    await server.close();
  }
});
