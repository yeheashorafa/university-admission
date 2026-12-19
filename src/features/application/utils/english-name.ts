/**
 * The English name as the university writes it: first name in full, the initials of
 * the father and grandfather, then the family name. "Aya Fathi Ibrahim Alnajjar" -> "Aya F I Alnajjar".
 */
export function formatEnglishName(parts: {
  first?: string | null;
  father?: string | null;
  grandfather?: string | null;
  family?: string | null;
}): string {
  const clean = (value?: string | null) => value?.trim().replace(/\s+/g, " ") ?? "";
  const initial = (value?: string | null) => clean(value).charAt(0).toUpperCase();
  return [clean(parts.first), initial(parts.father), initial(parts.grandfather), clean(parts.family)]
    .filter(Boolean)
    .join(" ");
}

/**
 * The English name in the university's format from a full name typed in one line: the first name,
 * the initials of the father and of the grandfather, then the family name (any further words stay
 * with the family name). "Aya Fadi Ibrahim Al-Najjar" -> "Aya F I Al-Najjar". The backend stores the
 * name the same way.
 */
export function formatEnglishFullName(fullName: string): string {
  const names = fullName.trim().split(/\s+/).filter(Boolean).map((name) => name.replace(/\.+$/, ""));
  if (names.length === 0) return "";
  if (names.length === 1) return names[0];
  return formatEnglishName({
    first: names[0],
    father: names.length > 2 ? names[1] : null,
    grandfather: names.length > 3 ? names[2] : null,
    family: names.slice(Math.min(names.length - 1, 3)).join(" "),
  });
}
