import { type Node, visitEachChild } from '@typescript/native/ast';
import {
  isExportDeclaration,
  isIdentifier,
  isImportDeclaration,
} from '@typescript/native/ast/is';

import { valueToExpression } from './ast-expression.ts';
import {
  type ModuleSpecifierOptions,
  rewriteModuleSpecifier,
} from './ast-module.ts';
import { type Define } from './define.ts';

/** Options for traversing and transforming a source file's AST. */
interface VisitOptions extends Omit<ModuleSpecifierOptions, 'moduleSpecifier'> {
  define: Define;
}

/** Replaces `define` identifiers and rewrites import/export declaration specifiers. */
export function visit(node: Node, options: VisitOptions): Node {
  const { aliasPrefixes, define, preserveJsx, rewrite, sourceFileName } =
    options;

  // Define substitution
  if (
    isIdentifier(node) &&
    Object.prototype.hasOwnProperty.call(define, node.text)
  ) {
    if (node.parent && 'name' in node.parent && node.parent.name === node) {
      return node;
    }

    return valueToExpression(define[node.text]);
  }

  // Rewrite imports & exports
  if (isImportDeclaration(node) || isExportDeclaration(node)) {
    return rewriteModuleSpecifier(node, {
      aliasPrefixes,
      moduleSpecifier: node.moduleSpecifier,
      preserveJsx,
      rewrite,
      sourceFileName,
    });
  }

  return visitEachChild(node, (child: Node) => visit(child, options));
}
