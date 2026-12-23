import {
  Inject,
  type MiddlewareConsumer,
  Module,
  type NestModule,
  type OnApplicationShutdown,
  RequestMethod,
} from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Sequelize } from 'sequelize';

import { SubmitEntryService } from './application/submit-entry.service';
import { SUBMIT_ENTRY } from './application/submit-entry.use-case';
import { CLOCK, type Clock } from './domain/ports/clock';
import { FAILURE_LOG, type FailureLog } from './domain/ports/failure-log';
import { SUBMISSION_RECORD_REPOSITORY, type SubmissionRecordRepository } from './domain/ports/submission-record.repository';
import { SequelizeSubmissionRecordRepository } from './infrastructure/persistence/sequelize-submission-record.repository';
import { createSequelize, databaseUrl } from './infrastructure/persistence/sequelize.config';
import { StdoutFailureLog } from './infrastructure/stdout-failure-log';
import { SystemClock } from './infrastructure/system-clock';
import { JsonBodyMiddleware } from './presentation/json-body.middleware';
import { PageController } from './presentation/page.controller';
import { RequestExceptionFilter } from './presentation/request-exception.filter';
import { SubmissionController } from './presentation/submission.controller';

@Module({
  controllers: [PageController, SubmissionController],
  providers: [
    { provide: Sequelize, useFactory: () => createSequelize(databaseUrl()) },
    {
      provide: SUBMISSION_RECORD_REPOSITORY,
      useFactory: (sequelize: Sequelize) => new SequelizeSubmissionRecordRepository(sequelize),
      inject: [Sequelize],
    },
    { provide: CLOCK, useClass: SystemClock },
    { provide: FAILURE_LOG, useClass: StdoutFailureLog },
    {
      provide: SUBMIT_ENTRY,
      useFactory: (repository: SubmissionRecordRepository, clock: Clock, failureLog: FailureLog) =>
        new SubmitEntryService(repository, clock, failureLog),
      inject: [SUBMISSION_RECORD_REPOSITORY, CLOCK, FAILURE_LOG],
    },
    { provide: APP_FILTER, useClass: RequestExceptionFilter },
  ],
})
export class EmailSubmissionModule implements NestModule, OnApplicationShutdown {
  constructor(@Inject(Sequelize) private readonly sequelize: Sequelize) {}

  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(JsonBodyMiddleware).forRoutes({ path: 'submissions', method: RequestMethod.POST });
  }

  async onApplicationShutdown(): Promise<void> {
    await this.sequelize.close();
  }
}
