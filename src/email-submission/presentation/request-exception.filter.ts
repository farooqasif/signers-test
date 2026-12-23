import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException, Inject } from '@nestjs/common';
import type { Response } from 'express';

import { newRequestId } from '../application/request-id';
import { CLOCK, type Clock } from '../domain/ports/clock';
import { FAILURE_LOG, type FailureLog, type FailureStep } from '../domain/ports/failure-log';
import { RequestRefused } from './request-refused';

/** Answers every error with a status and an empty body. Never logs the error itself (REQ-31). */
@Catch()
export class RequestExceptionFilter implements ExceptionFilter {
  constructor(
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(FAILURE_LOG) private readonly failureLog: FailureLog,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (exception instanceof RequestRefused) {
      this.log('request', String(exception.status));
      response.status(exception.status).end();
    } else if (exception instanceof HttpException && exception.getStatus() < 500) {
      // For example an unknown path. No submission failed, so there is nothing to log.
      response.status(exception.getStatus()).end();
    } else {
      this.log('other', 'UNKNOWN');
      response.status(500).end();
    }
  }

  private log(step: FailureStep, code: string): void {
    this.failureLog.record({ time: this.clock.now(), step, code, requestId: newRequestId() });
  }
}
