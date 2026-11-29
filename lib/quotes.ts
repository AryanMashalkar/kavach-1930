/**
 * Evidence-quote verification. A quote is kept only if it is a verbatim
 * (case-sensitive, whitespace-exact after trimming) substring of the transcript.
 */
export function isVerbatim(quote: string, transcript: string): boolean {
  const q = quote.trim();
  return q.length >= 4 && transcript.includes(q);
}

export function verifyQuotes<T extends { quote: string }>(
  items: T[],
  transcript: string,
): { kept: T[]; dropped: T[] } {
  const kept: T[] = [];
  const dropped: T[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const quote = item.quote.trim();
    if (isVerbatim(quote, transcript) && !seen.has(quote)) {
      seen.add(quote);
      kept.push({ ...item, quote });
    } else {
      dropped.push(item);
    }
  }
  return { kept, dropped };
}
