import { Skeleton } from "@/components/ui/skeleton";

export default function ObservatoryLoading() {
  return (
    <div className="flex-1 pb-20" aria-busy="true" aria-label="Loading your observatory">
      <section>
        <div className="mx-auto max-w-[1280px] px-4 pb-8 pt-8 sm:px-6 sm:pt-10 lg:px-8 lg:pb-10 lg:pt-12">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="mt-4 h-12 w-96 max-w-full" />
          <Skeleton className="mt-4 h-4 w-full max-w-2xl" />
          <Skeleton className="mt-2 h-4 w-3/4 max-w-xl" />
          <div className="mt-7 grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
            <Skeleton className="h-60 w-full rounded-3xl" />
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-[108px] w-full rounded-2xl" />
              ))}
            </div>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-[1280px] space-y-8 px-4 pt-8 sm:px-6 lg:px-8">
        <div className="flex justify-between">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-5 w-28" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
          <div className="space-y-6">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-56 w-full rounded-2xl" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-[420px] w-full rounded-2xl" />
            <Skeleton className="h-[420px] w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
