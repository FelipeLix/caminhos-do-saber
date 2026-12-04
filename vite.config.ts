import { defineConfig } from "vite-plus";

export default defineConfig({
  server: {
    port: 5173,
    // Repassa para a API Express tudo o que começa com /api (evita CORS)
    proxy: { "/api": "http://localhost:3000" },
  },
  fmt: {},
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
    // Nos testes, node:test controla as promessas de cada teste
    overrides: [{ files: ["tests/**"], rules: { "typescript/no-floating-promises": "off" } }],
  },
});
