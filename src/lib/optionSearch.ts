/**
 * Text search for option lists in Arabic, French and English.
 * Self-contained so node:test can load it directly.
 */

/**
 * Same rules as the class report search: case, Latin accents and Arabic
 * diacritics/tatweel are ignored; alef, ya and ta marbuta forms are unified.
 */
export function normalizeOptionText(value: string): string {
  return value
    .toLocaleLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

/** Every word of the query must appear in the label (any order). */
export function filterChoices<T extends { label: string }>(
  choices: T[],
  query: string,
): T[] {
  const words = normalizeOptionText(query).split(" ").filter(Boolean);
  if (words.length === 0) {
    return choices;
  }
  return choices.filter((choice) => {
    const label = normalizeOptionText(choice.label);
    return words.every((word) => label.includes(word));
  });
}
