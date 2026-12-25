/* eslint-disable security/detect-non-literal-fs-filename */
import {
  access,
  constants,
  writeFile as fsWriteFile,
  mkdir,
} from 'node:fs/promises';
import path from 'node:path';

/** Writes content to a file, creating directories if needed */
export const writeFile = async (
  filePath: string,
  content: string,
): Promise<void> => {
  const dir = path.dirname(filePath);

  try {
    await access(dir, constants.R_OK | constants.W_OK);
  } catch {
    await mkdir(dir, { recursive: true });
  }

  await fsWriteFile(filePath, content);
};
