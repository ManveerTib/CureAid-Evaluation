import { defineConfig } from 'vitest/config'

// Vitest runs only the unit tests. Other test folders (tests/*.e2e.mjs, tests/benchmark/**)
// use their own runners and must not be collected here.
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.{js,mjs}'],
    environment: 'node',
    coverage: {
      provider: 'v8',
      include: ['src/engine/**/*.js'],
      reporter: ['text', 'text-summary'],
      // Keep coverage artefacts out of the working tree.
      reportsDirectory: 'node_modules/.cache/vitest-coverage',
    },
  },
})
