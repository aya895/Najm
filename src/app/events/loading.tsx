import { Skeleton } from "@/components/ui/skeleton";

export default function EventsLoading() {
  return (
    <div className="flex-1 pb-20" aria-busy="true" aria-label="Loading events">
      <section>
        <div className="mx-auto max-w-[1280px] px-4 pb-8 pt-10 sm:px-6 lg:px-8 lg:pb-10 lg:pt-14">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-4 h-12 w-80 max-w-full" />
          <Skeleton className="mt-4 h-4 w-full max-w-2xl" />
          <Skeleton className="mt-2 h-4 w-5/6 max-w-xl" />
        </div>
      </section>
      <div className="mx-auto max-w-[1280px] space-y-6 px-4 pt-8 sm:px-6 lg:px-8">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-12 w-full rounded-full" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-36 w-full rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-[480px] w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
