import { defineConfig } from "vite";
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
  server: {
    port: 5173,
  },
});
