import { defineConfig } from "vitest/config";

// Os testes de regra precisam do emulador do Firestore no ar (firebase emulators:exec).
export default defineConfig({
  test: {
    include: ["**/*.emulador.mjs"],
    exclude: ["node_modules/**"],
    testTimeout: 20000,
    hookTimeout: 30000,
    fileParallelism: false,
  },
});
