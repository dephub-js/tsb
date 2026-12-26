/* eslint-disable security/detect-non-literal-fs-filename */
import { writeFile as fsWriteFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

import { canAccess } from './access.ts';

/** Writes content to a file, creating directories if needed */
export const writeFile = async (
  filePath: string,
  content: string,
): Promise<void> => {
  const dir = path.dirname(filePath);

  if (!(await canAccess(dir))) {
    await mkdir(dir, { recursive: true });
  }

  await fsWriteFile(filePath, content);
};
