/** Keep the banner compact: at most two sentences and 280 characters. */
export function adDescriptionPreview(description: string): string {
  const text = description.trim();
  const sentences = Array.from(
    new Intl.Segmenter("en", { granularity: "sentence" }).segment(text),
  );
  const firstTwo = sentences
    .slice(0, 2)
    .map((part) => part.segment)
    .join("")
    .trimEnd();
  if (firstTwo.length <= 280) return firstTwo;
  const clipped = firstTwo.slice(0, 280);
  const lastSpace = clipped.search(/\s+\S*$/);
  return (lastSpace > 200 ? clipped.slice(0, lastSpace) : clipped).trimEnd();
}
