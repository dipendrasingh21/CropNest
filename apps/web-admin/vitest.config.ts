import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@scs/shared-types": path.resolve(__dirname, "../../packages/shared-types/src"),
      "@scs/validation": path.resolve(__dirname, "../../packages/validation/src"),
      "@scs/config": path.resolve(__dirname, "../../packages/config/src"),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/vitest.setup.ts"],
    globals: true,
  },
});
