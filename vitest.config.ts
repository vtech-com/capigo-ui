import { fileURLToPath } from "node:url"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

const src = (path: string) => fileURLToPath(new URL(`./src/${path}`, import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    // The specific entry first: the item's own path in a consumer app, as the demo imports it.
    alias: [
      { find: /^@\/components\/status-split-pill$/, replacement: src("status-split-pill/status-split-pill.tsx") },
      { find: /^@\/components\/progress-circle$/, replacement: src("progress-circle/progress-circle.tsx") },
      { find: /^@\/components\/confirmation-dialog$/, replacement: src("confirmation-dialog/confirmation-dialog.tsx") },
      { find: /^@\/components\/copy-button$/, replacement: src("copy-button/copy-button.tsx") },
      { find: /^@\/components\/tag-input$/, replacement: src("tag-input/tag-input.tsx") },
      { find: /^@\/components\/money-range-filter$/, replacement: src("money-range-filter/money-range-filter.tsx") },
      { find: /^@\//, replacement: src("") },
    ],
  },
  test: {
    globals: true,
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./vitest.setup.ts"],
  },
})
