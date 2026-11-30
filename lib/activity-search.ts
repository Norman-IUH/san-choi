export function activitySearchTerm(value: string) {
  return value.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}'’\- ]/gu, " ").replace(/\s+/g, " ").trim();
}
