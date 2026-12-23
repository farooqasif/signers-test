import { migrate } from './email-submission/infrastructure/persistence/migrate';
import { createSequelize, databaseUrl } from './email-submission/infrastructure/persistence/sequelize.config';
import { exitOnUnexpectedError, reportStartFailure } from './process-errors';

async function run(): Promise<void> {
  exitOnUnexpectedError();
  const sequelize = createSequelize(databaseUrl());
  await migrate(sequelize);
  await sequelize.close();
  process.stdout.write('The database is up to date\n');
}

run().catch(reportStartFailure);
