import { type Node, visitNode } from '@typescript/native/ast';
import {
  API,
  type CompilerOptions,
  formatDiagnosticsWithColorAndContext,
  JsxEmit,
} from '@typescript/native/async';
import { rm } from 'node:fs/promises';
import path from 'node:path';

import { canAccess } from '#/utils/access.ts';
import { visit } from '#/utils/ast-visit.ts';
import { type Define, resolveDefine } from '#/utils/define.ts';
import { isRecord } from '#/utils/is.ts';
import {
  logBuildSummary,
  logError,
  logHeader,
  logMessage,
  logUpdate,
  setSilent,
} from '#/utils/log.ts';
import { __PKG_VERSION__, PKG_NAME } from '#/utils/pkg.ts';
import { writeFile } from '#/utils/write.ts';

/** TypeScript builder options extended with build-specific settings. */
export interface BuilderOptions extends CompilerOptions {
  /** Extra `tsc` command-line arguments. */
  commandLine: string[];

  /** Working directory used to resolve relative paths. */
  cwd: string;

  /** Identifier replacements applied to emitted files. */
  define: Define;

  /** Removes the output directory before writing files. */
  emptyOutDir: boolean;

  /** Source files whose declaration output is skipped. */
  excludeDeclarations: string[];

  /** Files compiled in addition to those from the config. */
  fileNames: string[];

  /** Suppresses all logs except errors. */
  silent: boolean;

  /** Skips writing declaration files that only emit an empty placeholder (`export {};`). */
  skipEmptyEmit: boolean;

  /** Path to the tsconfig file, relative to `cwd`. */
  tsconfig: string;
}

/**
 * Type-checks a TypeScript project and writes the transformed output.
 *
 * @param options - Build options; other compiler options are forwarded to TypeScript.
 * @param options.cwd - Working directory. Defaults to `process.cwd()`.
 * @param options.tsconfig - Config path relative to `cwd`. Tries `tsconfig.build.json` first, then falls back to `tsconfig.json`.
 * @param options.silent - Suppresses all logs except errors, including diagnostics. Defaults to `false`.
 * @param options.skipEmptyEmit - Skips writing declaration files that only emit an empty placeholder (`export {};`). Defaults to `true`.
 * @param options.emptyOutDir - Removes the output directory once diagnostics pass when `noEmit` is not enabled. Defaults to `true`.
 * @param options.fileNames - Files added to those from the config. Defaults to `[]`.
 * @param options.define - Identifier replacements merged with the config's `define`, which takes precedence. Defaults to `{}`.
 * @param options.excludeDeclarations - Source files whose declarations are not written, added to the config's list. Defaults to `[]`.
 * @param options.commandLine - Extra `tsc` command-line arguments that override compiler options. Defaults to `[]`.
 * @param options.outDir - Output directory. Falls back to the config, then to `dist` for logging and cleanup.
 * @param options.rootDir - Source directory. Falls back to the config, then to `src` for logging.
 * @param options.paths - Path aliases to rewrite. Defaults to the config's `paths`.
 * @returns A promise that resolves when the build ends, or early on config, command-line or program diagnostics.
 * @throws Rethrows errors raised while loading, compiling or writing files.
 * @example
 * await builder({ cwd: './packages/core', tsconfig: 'tsconfig.custom.json' });
 */
export async function builder({
  commandLine = [],
  cwd = process.cwd(),
  define = {},
  emptyOutDir = true,
  excludeDeclarations = [],
  fileNames = [],
  silent = false,
  skipEmptyEmit = true,
  tsconfig,
  ...options
}: Partial<BuilderOptions> = {}) {
  const start = performance.now();
  const api = new API({ cwd });

  setSilent(silent);

  try {
    let configPath = path.resolve(cwd, 'tsconfig.build.json');

    if (!tsconfig) {
      if (!(await canAccess(configPath))) {
        configPath = path.resolve(cwd, 'tsconfig.json');
      }
    } else {
      configPath = path.resolve(cwd, tsconfig);
    }

    const configFile = await api.parseConfigFile(configPath);
    const command = await api.parseCommandLine([...fileNames, ...commandLine]);

    const compilerOptions = {
      ...configFile.options,
      ...options,
      ...command.options,
    } satisfies CompilerOptions;

    const outDir = compilerOptions.outDir ?? 'dist';
    const rootDir = compilerOptions.rootDir ?? 'src';
    const absoluteOutDir = path.resolve(cwd, outDir);
    const absoluteRootDir = path.resolve(cwd, rootDir);
    const paths = compilerOptions.paths ?? {};

    const rawOptions = {
      ...(isRecord(configFile.raw) ? configFile.raw : {}),
      ...(isRecord(command.raw) ? command.raw : {}),
    } satisfies Record<string, unknown>;

    const resolvedDefine = await resolveDefine(
      {
        ...(isRecord(rawOptions.define) ? rawOptions.define : {}),
        ...(isRecord(define) ? define : {}),
      },
      cwd,
    );

    const resolvedExcludeDeclarations = [
      ...(Array.isArray(rawOptions.excludeDeclarations)
        ? rawOptions.excludeDeclarations
        : []),
      ...(Array.isArray(excludeDeclarations) ? excludeDeclarations : []),
    ] satisfies string[];

    const aliasPrefixes = Object.keys(paths).map((alias) =>
      alias.replace(/\*$/, ''),
    ) satisfies string[];

    logHeader({
      absoluteOutDir,
      absoluteRootDir,
      name: PKG_NAME,
      version: __PKG_VERSION__,
    });

    if (configFile.errors.length > 0) {
      logMessage(
        PKG_NAME,
        formatDiagnosticsWithColorAndContext(configFile.errors, api),
      );

      return;
    }

    if (command.errors.length > 0) {
      logMessage(
        PKG_NAME,
        formatDiagnosticsWithColorAndContext(command.errors, api),
      );

      return;
    }

    await using program = await api.createProgram(
      [...configFile.fileNames, ...command.fileNames],
      compilerOptions,
    );

    const diagnostics = [
      ...(await program.getGlobalDiagnostics()),
      ...(await program.getProgramDiagnostics()),
      ...(await program.getSyntacticDiagnostics()),
      ...(await program.getSemanticDiagnostics()),
      ...(await program.getDeclarationDiagnostics()),
    ];

    const filteredDiagnostics = compilerOptions.allowImportingTsExtensions
      ? diagnostics.filter((d) => d.code !== 2877)
      : diagnostics;

    if (filteredDiagnostics.length > 0) {
      logMessage(
        PKG_NAME,
        formatDiagnosticsWithColorAndContext(filteredDiagnostics, api),
      );
      return;
    }

    // Clear stale output only after diagnostics pass.
    if (emptyOutDir && !compilerOptions.noEmit) {
      await rm(path.resolve(absoluteOutDir), {
        force: true,
        recursive: true,
      });
    }

    const { outputFiles } = await program.emitToString();

    for await (const [
      rootedFilePath,
      { sourceFileName, text },
    ] of outputFiles) {
      const emitStart = performance.now();

      if (sourceFileName) {
        const { sourceFile } = await api.createSourceFile(rootedFilePath, text);

        // Skip files whose emitted output is only `export {};`.
        if (skipEmptyEmit && text.trim() === 'export {};') {
          continue;
        }

        // Skip declaration output for source files listed in excludeDeclarations.
        if (
          sourceFile.isDeclarationFile &&
          resolvedExcludeDeclarations.some(
            (excludeDeclaration) =>
              path.resolve(cwd, excludeDeclaration) === sourceFileName,
          )
        ) {
          continue;
        }

        // Apply define replacements and rewrite import/export specifiers.
        const transformed = visitNode(sourceFile, (child: Node) =>
          visit(child, {
            aliasPrefixes,
            define: resolvedDefine,
            preserveJsx: compilerOptions.jsx === JsxEmit.Preserve,
            rewrite:
              compilerOptions.rewriteRelativeImportExtensions ??
              (compilerOptions.allowImportingTsExtensions ? true : false),
            sourceFileName,
          }),
        );

        const code = await api.printer.printNode(transformed);
        await writeFile(rootedFilePath, code);

        logUpdate({
          duration: performance.now() - emitStart,
          filePath: path.relative(cwd, rootedFilePath),
          name: PKG_NAME,
        });
      }
    }

    logBuildSummary(PKG_NAME, performance.now() - start);
  } catch (error) {
    if (error instanceof Error) {
      logError(PKG_NAME, error.message);
    }
    throw error;
  } finally {
    await api.close();
  }
}
