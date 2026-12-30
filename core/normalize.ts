export function normalizeText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[？?！!，,。.；;：:（）()【】[\]{}'"“”‘’/\\|+_-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function compactText(value: string): string {
  return normalizeText(value).replace(/\s+/g, "");
}

export function tokenize(value: string): string[] {
  const normalized = normalizeText(value);
  const latinWords = normalized.match(/[a-z0-9]+/g) ?? [];
  const chineseRuns = normalized.match(/[\u4e00-\u9fff]+/g) ?? [];
  const chineseBigrams = chineseRuns.flatMap((run) =>
    run.length === 1 ? [run] : Array.from({ length: run.length - 1 }, (_, index) => run.slice(index, index + 2)),
  );
  return [...new Set([...latinWords, ...chineseBigrams])];
}

export function diceCoefficient(left: string, right: string): number {
  const a = compactText(left);
  const b = compactText(right);
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return a.includes(b) || b.includes(a) ? 0.75 : 0;

  const bigrams = (value: string): Map<string, number> => {
    const counts = new Map<string, number>();
    for (let index = 0; index < value.length - 1; index += 1) {
      const gram = value.slice(index, index + 2);
      counts.set(gram, (counts.get(gram) ?? 0) + 1);
    }
    return counts;
  };

  const aBigrams = bigrams(a);
  const bBigrams = bigrams(b);
  let intersections = 0;
  for (const [gram, count] of aBigrams) {
    intersections += Math.min(count, bBigrams.get(gram) ?? 0);
  }
  const aSize = [...aBigrams.values()].reduce((sum, count) => sum + count, 0);
  const bSize = [...bBigrams.values()].reduce((sum, count) => sum + count, 0);
  return (2 * intersections) / (aSize + bSize);
}
