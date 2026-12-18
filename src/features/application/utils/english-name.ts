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
