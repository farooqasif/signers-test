import { Module } from '@nestjs/common';

import { EmailSubmissionModule } from './email-submission/email-submission.module';

@Module({ imports: [EmailSubmissionModule] })
export class AppModule {}
