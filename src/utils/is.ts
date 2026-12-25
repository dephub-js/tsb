/** Checks whether a value is a non-null, non-array object. */
export function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Checks whether a value is a plain-like object, including null-prototype objects. */
export function isRecord(
  value: unknown,
): value is Record<PropertyKey, unknown> {
  if (!isObject(value)) return false;

  const ctor = value.constructor;
  if (ctor === undefined) return true;
  if (typeof ctor !== 'function') return true;

  const prot = ctor.prototype;
  if (!isObject(prot)) return false;

  if (Object.prototype.hasOwnProperty.call(prot, 'isPrototypeOf') === false) {
    return false;
  }
  return true;
}
