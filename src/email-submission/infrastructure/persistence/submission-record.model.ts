import {
  type CreationOptional,
  DataTypes,
  type InferAttributes,
  type InferCreationAttributes,
  type Model,
  type ModelStatic,
  type Sequelize,
} from 'sequelize';

export interface SubmissionRecordModel
  extends Model<InferAttributes<SubmissionRecordModel>, InferCreationAttributes<SubmissionRecordModel>> {
  comparisonKey: string;
  emailAddress: string;
  submittedAt: CreationOptional<Date>;
}

/** The table `submission_records` in the `public` schema. There are no tenant schemas. */
export function defineSubmissionRecordModel(sequelize: Sequelize): ModelStatic<SubmissionRecordModel> {
  return sequelize.define<SubmissionRecordModel>(
    'SubmissionRecord',
    {
      comparisonKey: { type: DataTypes.TEXT, primaryKey: true, field: 'comparison_key' },
      emailAddress: { type: DataTypes.TEXT, allowNull: false, field: 'email_address' },
      submittedAt: { type: DataTypes.DATE, allowNull: false, field: 'submitted_at' },
    },
    { schema: 'public', tableName: 'submission_records', timestamps: false },
  );
}
