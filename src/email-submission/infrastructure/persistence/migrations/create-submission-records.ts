import { DataTypes, type QueryInterface } from 'sequelize';

const TABLE = { schema: 'public', tableName: 'submission_records' };

export const createSubmissionRecords = {
  name: 'create-submission-records',
  up: ({ context }: { context: QueryInterface }): Promise<void> =>
    context.createTable(TABLE, {
      comparison_key: { type: DataTypes.TEXT, primaryKey: true, allowNull: false },
      email_address: { type: DataTypes.TEXT, allowNull: false },
      submitted_at: { type: DataTypes.DATE, allowNull: false },
    }),
  down: ({ context }: { context: QueryInterface }): Promise<void> => context.dropTable(TABLE),
};
