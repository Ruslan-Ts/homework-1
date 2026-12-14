export function CardSkeleton() {
  return (
    <div aria-hidden="true" className="h-full animate-pulse rounded-2xl bg-white p-4 ring-1 ring-gray-200">
      <div className="aspect-square rounded-xl bg-gray-100" />
      <div className="mt-3 h-3 w-10 rounded bg-gray-100" />
      <div className="mt-2 h-5 w-2/3 rounded bg-gray-100" />
      <div className="mt-3 flex gap-1.5">
        <div className="h-5 w-14 rounded-full bg-gray-100" />
        <div className="h-5 w-14 rounded-full bg-gray-100" />
      </div>
      <div className="mt-3 h-12 rounded-lg bg-gray-100" />
      <div className="mt-3 space-y-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-2 rounded bg-gray-100" />
        ))}
      </div>
    </div>
  )
}
