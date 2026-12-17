import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    environment: "jsdom",
    maxWorkers: 3,
    setupFiles: ["./vitest.setup.ts"],
    include: ["{src,components,lib}/**/*.{test,spec}.{ts,tsx}"],
  },
});
