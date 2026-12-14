import type { Json } from 'event-driven-design';

/** Freeze an already detached JSON value before passing it to trusted callbacks. */
export function freezeJson(value: Json): Json {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) freezeJson(child);
    Object.freeze(value);
  }
  return value;
}
