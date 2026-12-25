/* eslint-disable security/detect-unsafe-regex */
import {
  type ExpressionBase,
  isStringLiteral,
  type Node,
  type RootedFilePath,
  TokenFlags,
} from '@typescript/native/ast';
import {
  createStringLiteral,
  updateExportDeclaration,
  updateImportDeclaration,
} from '@typescript/native/ast/factory';
import {
  isExportDeclaration,
  isImportDeclaration,
} from '@typescript/native/ast/is';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Options for rewriting an import or export module specifier. */
export interface ModuleSpecifierOptions {
  aliasPrefixes: Array<string>;
  moduleSpecifier?: ExpressionBase;
  preserveJsx: boolean;
  rewrite: boolean;
  sourceFileName: RootedFilePath;
}

/** Maps TypeScript and JSX extensions to JavaScript ones, keeping `.d.ts` unchanged. */
export function rewriteExtension(spec: string, preserveJsx: boolean): string {
  return spec.replace(
    /\.(?<jsxLike>[jt]sx)$|(?<decl>\.d)?(?<ext>\.[^./]+?)?\.(?<moduleKind>[cm]?)ts$/i,
    (match, jsxLike, decl, ext, moduleKind) => {
      if (jsxLike) {
        return preserveJsx ? '.jsx' : '.js';
      }

      if (decl && (!ext || !moduleKind)) {
        return match;
      }

      return `${decl ?? ''}${ext ?? ''}.${(moduleKind ?? '').toLowerCase()}js`;
    },
  );
}

/** Makes aliased specifiers relative and, if enabled, rewrites TypeScript extensions. */
export function rewriteModuleSpecifier(
  node: Node,
  {
    aliasPrefixes,
    moduleSpecifier,
    preserveJsx,
    rewrite,
    sourceFileName,
  }: ModuleSpecifierOptions,
): Node {
  if (!moduleSpecifier || !isStringLiteral(moduleSpecifier)) {
    return node;
  }
  const specifierText = moduleSpecifier.text;

  /** Rewrite matching path aliases to relative specifiers. */
  for (const alias of aliasPrefixes) {
    const aliasPrefix = alias.endsWith('/') ? alias : `${alias}/`;
    const isAliasMatch =
      specifierText === alias || specifierText.startsWith(aliasPrefix);

    if (!isAliasMatch) continue;

    const relativeSpecifier = resolveRelativeSpecifier(
      sourceFileName,
      specifierText,
    );

    const rewrittenSpecifier = createStringLiteral(
      rewrite
        ? rewriteExtension(relativeSpecifier, preserveJsx)
        : relativeSpecifier,
      TokenFlags.None,
    );

    return updateModuleSpecifier(node, rewrittenSpecifier);
  }

  /** Rewrite extensions on non-aliased specifiers when enabled. */
  if (rewrite) {
    const rewritten = rewriteExtension(specifierText, preserveJsx);

    if (rewritten !== specifierText) {
      const rewrittenSpecifier = createStringLiteral(
        rewritten,
        TokenFlags.None,
      );

      return updateModuleSpecifier(node, rewrittenSpecifier);
    }
  }

  return node;
}

/**
 * Resolves a module specifier to a normalized relative import path from the entry file.
 */
function resolveRelativeSpecifier(
  sourceFileName: RootedFilePath,
  specifier: string,
): string {
  const sourceUrl = pathToFileURL(sourceFileName);
  const resolvedModuleUrl = import.meta.resolve(specifier, sourceUrl);
  const resolvedModulePath = fileURLToPath(resolvedModuleUrl);

  let relativeImport = path.relative(
    path.dirname(sourceFileName),
    resolvedModulePath,
  );

  relativeImport = relativeImport.split(path.sep).join('/');

  if (!relativeImport.startsWith('.') && !path.isAbsolute(relativeImport)) {
    relativeImport = `./${relativeImport}`;
  }

  return relativeImport;
}

/** Updates an import or export declaration with a rewritten module specifier. */
function updateModuleSpecifier(
  node: Node,
  rewrittenSpecifier: ExpressionBase,
): Node {
  if (isImportDeclaration(node)) {
    return updateImportDeclaration(
      node,
      node.modifiers,
      node.importClause,
      rewrittenSpecifier,
      node.attributes,
    );
  }

  if (isExportDeclaration(node)) {
    return updateExportDeclaration(
      node,
      node.modifiers,
      node.exportClause,
      rewrittenSpecifier,
      node.attributes,
    );
  }

  return node;
}
