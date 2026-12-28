export function gradeOf(percent: number) {
  if (percent >= 80) return { label: "Got it", text: "text-good", bar: "bg-good" };
  if (percent >= 40) return { label: "Partly there", text: "text-fair", bar: "bg-fair" };
  return { label: "Needs work", text: "text-poor", bar: "bg-poor" };
}

export function ScoreBar({ percent }: { percent: number }) {
  return (
    <div aria-hidden className="h-2.5 overflow-hidden rounded-full bg-sunken">
      <div className={`h-full rounded-full ${gradeOf(percent).bar}`} style={{ width: `${percent}%` }} />
    </div>
  );
}
