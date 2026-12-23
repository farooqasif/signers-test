import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { Controller, Get, Header } from '@nestjs/common';

const PAGE_DIRECTORY = path.join(__dirname, 'page');
const SCRIPT = 'text/javascript; charset=utf-8';

/** Serves the page and its two compiled scripts. */
@Controller()
export class PageController {
  @Get()
  @Header('Content-Type', 'text/html; charset=utf-8')
  page(): Promise<string> {
    return read('index.html');
  }

  @Get('page.js')
  @Header('Content-Type', SCRIPT)
  script(): Promise<string> {
    return read('page.js');
  }

  @Get('page-controller.js')
  @Header('Content-Type', SCRIPT)
  controllerScript(): Promise<string> {
    return read('page-controller.js');
  }
}

function read(file: string): Promise<string> {
  return readFile(path.join(PAGE_DIRECTORY, file), 'utf8');
}
