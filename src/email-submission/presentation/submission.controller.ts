import { Body, Controller, HttpCode, Inject, Post } from '@nestjs/common';

import { SUBMIT_ENTRY, type SubmitEntry } from '../application/submit-entry.use-case';
import type { SubmissionResult } from '../domain/submission-result';
import { RequestRefused } from './request-refused';

@Controller('submissions')
export class SubmissionController {
  constructor(@Inject(SUBMIT_ENTRY) private readonly submitEntry: SubmitEntry) {}

  @Post()
  @HttpCode(200)
  async submit(@Body() body: unknown): Promise<{ result: SubmissionResult }> {
    return { result: await this.submitEntry.submit(entryOf(body)) };
  }
}

function entryOf(body: unknown): string {
  if (typeof body === 'object' && body !== null && 'entry' in body && typeof body.entry === 'string') {
    return body.entry;
  }
  throw new RequestRefused(400);
}
