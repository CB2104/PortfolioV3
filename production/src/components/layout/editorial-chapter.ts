/** Select the last chapter that has crossed the reading line. */
export function selectEditorialChapter(
  tops: readonly number[],
  readingLine: number,
  previousIndex: number,
  lastChapterAtBottom: boolean,
): number {
  if (tops.length === 0) return 0;
  if (lastChapterAtBottom) return tops.length - 1;

  let next = 0;
  for (let index = 0; index < tops.length; index += 1) {
    if (tops[index] <= readingLine) next = index;
  }

  // A small backward dead band prevents oscillation at chapter boundaries.
  if (previousIndex > next && tops[previousIndex] <= readingLine + 12) {
    return previousIndex;
  }
  return next;
}
