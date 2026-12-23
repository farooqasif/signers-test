import { Sequelize } from 'sequelize';

const STEP_LIMIT_MS = 2000;

/** Connects on first use. Never logs a query: a logged query can hold an address (REQ-31). */
export function createSequelize(databaseUrl: string): Sequelize {
  return new Sequelize(databaseUrl, {
    dialect: 'postgres',
    logging: false,
    logQueryParameters: false,
    pool: { acquire: STEP_LIMIT_MS },
    dialectOptions: {
      connectionTimeoutMillis: STEP_LIMIT_MS,
      statement_timeout: STEP_LIMIT_MS,
      query_timeout: STEP_LIMIT_MS,
    },
  });
}
