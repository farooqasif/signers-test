import { Injectable, type NestMiddleware } from '@nestjs/common';
import { json, type NextFunction, type Request, type Response } from 'express';

import { RequestRefused } from './request-refused';

// Every body is read as JSON, whatever its content type, so the limit applies to all of them.
const parseJson = json({ limit: '100kb', type: () => true });

@Injectable()
export class JsonBodyMiddleware implements NestMiddleware {
  use(request: Request, response: Response, next: NextFunction): void {
    parseJson(request, response, (error?: unknown) => {
      // The parser's error holds the body, so only its status goes further.
      next(error === undefined ? undefined : new RequestRefused(isTooLarge(error) ? 413 : 400));
    });
  }
}

function isTooLarge(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'status' in error && error.status === 413;
}
