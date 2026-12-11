import calendar from "./japanese-months.json" with { type: "json" };

// Older installed packs retain their verified metadata. Correct only the known
// tokenizer error for a numeric calendar month present in the original text.
// A bare 月 (moon/month) or a duration such as 2ヶ月 must keep its own reading.
export function correctJapaneseReading(text: string, reading: string): string {
  const months = new Set(
    [...text.normalize("NFKC").matchAll(/(?<!\d)(1[0-2]|[1-9])月(?!間)/gu)].map(
      (match) => Number(match[1]),
    ),
  );
  return reading.replace(/\b(1[0-2]|[1-9])\s+tsuki\b/g, (original, number) =>
    months.has(Number(number))
      ? calendar.months[Number(number) - 1][1]
      : original,
  );
}
