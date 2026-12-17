module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/tests'],
  setupFiles: ['<rootDir>/tests/setup.js'],
  collectCoverageFrom: ['src/js/**/*.js'],
  coverageReporters: ['text', 'text-summary', 'lcov'],
  coverageThreshold: {
    global: { functions: 100, lines: 100, statements: 100, branches: 100 },
  },
};
