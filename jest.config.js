module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  roots: ['<rootDir>'],
  testMatch: [
    '**/__tests__/**/*.test.ts',
    '**/__tests__/**/*.test.tsx',
    '**/specs/**/?(*.)+(spec|test).[jt]s?(x)',
    '**/?(*.)+(spec|test).[jt]s?(x)'
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/__tests__/*',
    '!src/**/__mocks__/*',
    '!src/types/**/*',
    '!src/components/ui/**/*', 
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^tarana-web/(.*)$': '<rootDir>/src/lib/$1',
    '^tarana-web$': '<rootDir>/src/lib',
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '\\.(png|jpg|jpeg|gif|webp|svg|ico)$': '<rootDir>/jest.fileMock.js',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      tsconfig: {
        jsx: 'react-jsx',
      },
    }],
    '^.+\\.(js|jsx)$': 'babel-jest',
  },
  testPathIgnorePatterns: [
    '/node_modules/',
    '/.next/',
    '/.swc/',
    '/.kilo/',
    '/tests/e2e/',
    '/tarana-mobile/',
  ],
  transformIgnorePatterns: ['/node_modules/', '\\.pnp\\.[^\\\\]+$'],
  modulePathIgnorePatterns: [
    '/node_modules/',
    '/.next/',
    '/.swc/',
    '/.kilo/',
  ],
  testEnvironmentOptions: {
    customExportConditions: [''],
  },
  coverageThreshold: {
    global: {
      branches: 14.25,
      functions: 20.43,
      lines: 18.56,
      statements: 18.6,
    },
  },
};