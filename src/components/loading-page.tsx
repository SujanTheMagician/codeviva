export function LoadingPage({ label }: { label: string }) {
  return (
    <div className="page" role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden className="animate-pulse">
        <div className="h-9 w-2/3 max-w-md rounded-lg bg-sunken" />
        <div className="mt-4 h-5 w-1/2 max-w-xs rounded bg-sunken" />
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <div className="h-72 rounded-xl bg-sunken" />
          <div className="h-72 rounded-xl bg-sunken" />
        </div>
      </div>
    </div>
  );
}
