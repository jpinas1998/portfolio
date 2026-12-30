/** Words that a repetition uncovers at the end, at most: what is left has to be read in a moment. */
const LAST = 4;

/** How many words of a text can be read: some on arrival, some more with every repetition and all of them with the last. */
export function wordsShown(words: number, done: number, total: number): number {
  if (done >= total) return words;
  // Fewer words than repetitions: one each, and the last goes with the last.
  if (words <= total) return Math.max(0, words - (total - done));
  const last = Math.min(LAST, Math.floor(words / (total + 1)));
  return Math.ceil(((words - last) * (done + 1)) / total);
}
