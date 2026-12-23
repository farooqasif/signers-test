const base = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: __dirname,
  modulePathIgnorePatterns: ['<rootDir>/.test-output/', '<rootDir>/dist/'],
  setupFiles: ['reflect-metadata'],
};
// Starts one PostgreSQL and compiles the application, for the suites that need them.
const withSystem = {
  ...base,
  globalSetup: '<rootDir>/test/support/global-setup.mjs',
  globalTeardown: '<rootDir>/test/support/global-teardown.mjs',
};

module.exports = {
  testTimeout: 30000,
  projects: [
    {
      ...base,
      displayName: 'unit',
      testMatch: ['<rootDir>/src/**/*.spec.ts'],
      testPathIgnorePatterns: ['/node_modules/', '/infrastructure/persistence/'],
    },
    {
      ...withSystem,
      displayName: 'integration',
      testMatch: [
        '<rootDir>/src/**/infrastructure/persistence/*.spec.ts',
        '<rootDir>/test/**/*.e2e.spec.ts',
      ],
    },
    {
      ...withSystem,
      displayName: 'browser',
      testMatch: ['<rootDir>/test/**/*.browser.spec.ts'],
    },
  ],
};
