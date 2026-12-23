// Compiles the server and the page. Usage: node scripts/build.mjs [output directory]
import { execFile } from 'node:child_process';
import { copyFile, mkdir, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
const run = promisify(execFile);
const PAGE = 'email-submission/presentation/page';

export async function build(outDir = path.join(root, 'dist')) {
  const pageOut = path.join(outDir, PAGE);
  await rm(outDir, { recursive: true, force: true });
  await mkdir(pageOut, { recursive: true });
  const compile = (project, out) =>
    run(process.execPath, [tsc, '-p', path.join(root, project), '--outDir', out]).catch((error) => {
      throw new Error(`${project} does not compile:\n${error.stdout}`);
    });
  await Promise.all([
    compile('tsconfig.build.json', outDir),
    compile('tsconfig.page.json', pageOut),
    copyFile(path.join(root, 'src', PAGE, 'index.html'), path.join(pageOut, 'index.html')),
  ]);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await build(process.argv[2] && path.resolve(process.argv[2]));
}
