import { Skeleton } from './ui/skeleton'

export function CardSkeleton() {
  return (
    <div aria-hidden="true" className="h-full rounded-2xl bg-white p-4 ring-1 ring-gray-200 dark:bg-gray-900 dark:ring-gray-800">
      <Skeleton className="aspect-square rounded-xl" />
      <Skeleton className="mt-3 h-3 w-10 rounded" />
      <Skeleton className="mt-2 h-5 w-2/3 rounded" />
      <div className="mt-3 flex gap-1.5">
        <Skeleton className="h-5 w-14 rounded-full" />
        <Skeleton className="h-5 w-14 rounded-full" />
      </div>
      <Skeleton className="mt-3 h-12 rounded-lg" />
      <div className="mt-3 space-y-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-2 rounded" />
        ))}
      </div>
    </div>
  )
}
