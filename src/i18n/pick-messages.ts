type Messages = Record<string, unknown>;

function isRecord(value: unknown): value is Messages {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Keeps only the given dotted paths (a group, or a group and one of its parts) of a message tree.
 * A path that does not exist is skipped; nothing is removed from the source object.
 */
export function pickMessages(messages: Messages, paths: readonly string[]): Messages {
  const result: Messages = {};

  for (const path of paths) {
    const segments = path.split(".");
    let source: unknown = messages;
    for (const segment of segments) {
      source = isRecord(source) ? source[segment] : undefined;
    }
    if (source === undefined) continue;

    let target = result;
    segments.slice(0, -1).forEach((segment) => {
      const next = target[segment];
      target[segment] = isRecord(next) ? next : {};
      target = target[segment] as Messages;
    });

    const last = segments[segments.length - 1];
    const existing = target[last];
    target[last] = isRecord(existing) && isRecord(source) ? { ...existing, ...source } : source;
  }

  return result;
}
