/** True when every word typed is in the text, ignoring case. An empty search matches all. */
export function matches(text: string, query: string): boolean {
  const hay = text.toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => hay.includes(word));
}
