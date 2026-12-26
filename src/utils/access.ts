import { access, constants } from 'node:fs/promises';

export async function canAccess(filePath: string) {
  try {
    await access(filePath, constants.R_OK | constants.W_OK);
    return true;
  } catch {
    return false;
  }
}
