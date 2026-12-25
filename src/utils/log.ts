/* eslint-disable no-console */
import { bold, cyan, dim, green, red } from '@dephub/colors';

import { formatDuration, formatPrefix } from './format.ts';

let silent = false;

/** Logs the total build duration unless silent. */
export function logBuildSummary(name: string, duration: number) {
  if (silent) return;
  console.log(
    `\n${formatPrefix(name)} ${dim(`Build completed ${formatDuration(duration)}`)}`,
  );
}

/** Logs a prefixed error, even in silent mode. */
export function logError(name: string, message: string) {
  console.error(`${formatPrefix(name)} ${red('Error:')} ${message}`);
}

/** Logs the build header and directories unless silent. */
export function logHeader({
  absoluteOutDir,
  absoluteRootDir,
  name,
  version,
}: {
  absoluteOutDir: string;
  absoluteRootDir: string;
  name: string;
  version: string;
}) {
  if (silent) return;
  console.log(`\n  ${cyan(bold(name.toUpperCase()))} ${dim(`v${version}`)}`);
  console.log(
    `\n  ${green('➜')}  ${bold('Building')}: ${dim(absoluteRootDir)}`,
  );
  console.log(`  ${green('➜')}  ${bold('Output')}:   ${dim(absoluteOutDir)}\n`);
}

/** Logs a prefixed message unless silent. */
export function logMessage(name: string, message: string) {
  if (silent) return;
  console.log(`${formatPrefix(name)} ${message}`);
}

/** Logs an emitted file and its duration unless silent. */
export function logUpdate({
  duration,
  filePath,
  name,
}: {
  duration: number;
  filePath: string;
  name: string;
}) {
  if (silent) return;

  console.log(
    `${formatPrefix(name)} ${green('built')} ${dim(
      filePath,
    )} ${formatDuration(duration)}`,
  );
}

/** Enables or disables silent mode. */
export function setSilent(value: boolean): void {
  silent = value;
}
