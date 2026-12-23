import type { Sequelize } from 'sequelize';
import { SequelizeStorage, Umzug } from 'umzug';

import { createSubmissionRecords } from './migrations/create-submission-records';

/** Runs the migrations that have not run yet. */
export async function migrate(sequelize: Sequelize): Promise<void> {
  const umzug = new Umzug({
    migrations: [createSubmissionRecords],
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: undefined,
  });
  await umzug.up();
}
