import {
  type Expression,
  type ObjectLiteralElementLike,
  TokenFlags,
} from '@typescript/native/ast';
import {
  createArrayLiteralExpression,
  createBigIntLiteral,
  createIdentifier,
  createNumericLiteral,
  createObjectLiteralExpression,
  createPropertyAssignment,
  createStringLiteral,
} from '@typescript/native/ast/factory';

import { isObject, isRecord } from './is.ts';

/** Converts a supported runtime value into a TypeScript AST expression. */
export function valueToExpression(value: unknown): Expression {
  const tokenFlags = TokenFlags.None;
  if (typeof value === 'string') {
    return createStringLiteral(String(value), tokenFlags);
  }

  if (Number.isNaN(value)) {
    return createIdentifier('NaN');
  }

  if (typeof value === 'number') {
    return createNumericLiteral(String(value), tokenFlags);
  }

  if (typeof value === 'bigint') {
    return createBigIntLiteral(`${String(value)}n`, tokenFlags);
  }

  if (typeof value === 'boolean') {
    return value ? createIdentifier('true') : createIdentifier('false');
  }

  if (typeof value === 'undefined') {
    return createIdentifier('undefined');
  }

  if (value === null) {
    return createIdentifier('null');
  }

  if (isRecord(value)) {
    if (Object.getOwnPropertySymbols(value).length) {
      throw new Error(
        'Cannot convert object with symbol keys to an expression',
      );
    }

    const props = Object.entries(value).map(
      ([key, val]): ObjectLiteralElementLike =>
        createPropertyAssignment(
          undefined,
          createStringLiteral(key, tokenFlags),
          undefined,
          undefined,
          valueToExpression(val),
        ),
    );

    return createObjectLiteralExpression(props, true);
  }

  if (isObject(value) && !isRecord(value)) {
    throw new Error(
      'Cannot convert non-plain object (e.g. class instance, Map, Set, Date) to an expression',
    );
  }

  if (Array.isArray(value)) {
    return createArrayLiteralExpression(value.map(valueToExpression), true);
  }

  throw new Error(
    `Cannot convert value of type "${typeof value}" to an expression`,
  );
}
