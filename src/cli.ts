#!/usr/bin/env node
import { Command, CommandError } from '@dephub/command';

import { builder, type BuilderOptions } from '#/core/builder.ts';
import { logError } from '#/utils/log.ts';
import { __PKG_DESCRIPTION__, __PKG_VERSION__, PKG_NAME } from '#/utils/pkg.ts';

const cmd = new Command()
  .name(PKG_NAME)
  .description(__PKG_DESCRIPTION__)
  .version(__PKG_VERSION__);

cmd
  .command('build', 'Build TypeScript (tsc flags: build -- --strict)')
  .alias('b')
  .argument('fileNames', {
    description: 'Entry files to build',
    kind: 'variadic',
    optional: true,
  })
  .option('cwd', {
    description: 'Working directory',
    optional: true,
  })
  .option('tsconfig', {
    description: 'Path to tsconfig.json',
    optional: true,
  })
  .option('silent', {
    description: 'Suppress build output',
    kind: 'flag',
  })
  .option('noEmptyOutDir', {
    description: 'Do not remove the output directory before building',
    kind: 'flag',
  })
  .option('noSkipEmptyEmit', {
    description: 'Do not skip empty declaration files (`export {};`)',
    kind: 'flag',
  })
  .option('excludeDeclarations', {
    description: 'Declaration files to skip when emitting',
    kind: 'variadic',
    optional: true,
  })
  .handler(
    async ({
      args,
      options: { noEmptyOutDir, noSkipEmptyEmit, ...options },
      unparsed: commandLine,
    }) => {
      await builder({
        ...({
          emptyOutDir: !noEmptyOutDir,
          skipEmptyEmit: !noSkipEmptyEmit,
          ...options,
        } satisfies Partial<BuilderOptions>),
        ...args,
        commandLine,
      });
    },
  );

try {
  await cmd.run();
} catch (error) {
  if (error instanceof CommandError) {
    logError(PKG_NAME, error.message);
    cmd.help();
    process.exit(1);
  }
  throw error;
}
