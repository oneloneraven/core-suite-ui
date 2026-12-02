import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  root: "demo",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, "demo/index.html"),
        shell: resolve(import.meta.dirname, "demo/shell.html"),
        components: resolve(import.meta.dirname, "demo/components.html"),
      },
    },
  },
});
