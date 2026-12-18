import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Direktori root proyek untuk resolusi alias `@/` agar sesuai dengan tsconfig.json.
const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": rootDir,
    },
  },
  test: {
    globals: true,
    exclude: ["node_modules", ".next", "dist"],
    projects: [
      {
        // Pertahankan test pure function (*.test.ts) berjalan di environment Node.
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["**/*.{test,spec}.ts"],
        },
      },
      {
        // Jalankan test komponen React (*.test.tsx) di jsdom dengan setup RTL + jest-dom.
        extends: true,
        test: {
          name: "ui",
          environment: "jsdom",
          include: ["**/*.{test,spec}.tsx"],
          setupFiles: ["./vitest.setup.ts"],
        },
      },
    ],
  },
});
