/* eslint-disable security/detect-object-injection */
import path from 'node:path';

import { isRecord } from './is.ts';

/** Map of identifier names to their replacement values. */
export type Define = Record<string, unknown>;

/** Resolves `define` entries, expanding `$`-prefixed values from `package.json`. */
export async function resolveDefine(
  define: Define,
  cwd: string,
): Promise<Define> {
  const resolved: Define = {};

  if (isRecord(define)) {
    const mod = await import(path.resolve(cwd, 'package.json'), {
      with: { type: 'json' },
    });

    const pkg: Define = mod.default ?? {};

    for (const key in define) {
      const value = define[key];

      if (typeof value === 'string' && value.startsWith('$')) {
        resolved[key] ??= pkg[value.replace(/^\$/, '')];
        continue;
      }

      resolved[key] ??= define[key];
    }
  }

  return resolved;
}
