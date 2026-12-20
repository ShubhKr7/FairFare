// Vitest configuration for FairFare frontend
// Coverage uses @vitest/coverage-v8; `clover` produces coverage/clover.xml
// — the same XML schema JaCoCo native reports use, so JaCoCo-aware CI
// dashboards can read Node coverage too.
//
// Tests live under `tests/` to mirror the backend structure:
//   tests/unit/utils/  for unit tests of utilities
//   tests/integration/  for integration tests
//
// environment: 'node' by default. Component tests that need a DOM should
// add a per-file comment:  // @vitest-environment jsdom
// (install `jsdom` devDependency first).
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    // Tests are in `tests/`, not mixed with source files.
    include: ['tests/**/*.test.{ts,tsx,js,jsx}'],
    exclude: ['node_modules', 'tests/e2e'],
    setupFiles: ['tests/setup.js'],
    globals: true,
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      reporters: ['text', 'text-summary', 'clover', 'html'],
      reportsDirectory: 'coverage',
      // Report per-file coverage across the whole src/ tree
      include: ['src/**/*.ts', 'src/**/*.tsx', 'src/**/*.js', 'src/**/*.jsx'],
      exclude: [
        'src/**/*.test.ts',
        'src/**/*.test.tsx',
        'src/**/*.test.js',
        'src/**/*.test.jsx',
        'src/main.jsx',
      ],
    },
  },
})