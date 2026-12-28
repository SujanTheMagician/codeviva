export type TopicScore = { topic: string; percent: number; answered: number };

/** Average score per topic, weakest first. Scores are out of 10. */
export function topicScores(rows: { topic: string; score: number | null }[]): TopicScore[] {
  const totals = new Map<string, { sum: number; answered: number }>();
  for (const { topic, score } of rows) {
    if (score === null) continue; // not marked yet, which is different from scoring 0
    const total = totals.get(topic) ?? { sum: 0, answered: 0 };
    totals.set(topic, { sum: total.sum + score, answered: total.answered + 1 });
  }
  return [...totals]
    .map(([topic, { sum, answered }]) => ({ topic, answered, percent: Math.round((sum / answered) * 10) }))
    .sort((a, b) => a.percent - b.percent || b.answered - a.answered);
}
