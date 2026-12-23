import 'reflect-metadata';

import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module';
import { exitOnUnexpectedError, reportStartFailure } from './process-errors';

async function start(): Promise<void> {
  // Nest's own logger and Node's crash report print error objects, which can hold an address (REQ-31).
  exitOnUnexpectedError();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    abortOnError: false,
    bodyParser: false,
    logger: false,
  });
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
  process.stdout.write(`Listening on port ${new URL(await app.getUrl()).port}\n`);
}

start().catch(reportStartFailure);
