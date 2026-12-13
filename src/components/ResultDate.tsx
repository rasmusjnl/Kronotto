const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function ResultDate({ finishedAtMs }: { finishedAtMs: number }) {
  return (
    <time dateTime={new Date(finishedAtMs).toISOString()}>{dateFormat.format(finishedAtMs)}</time>
  );
}
