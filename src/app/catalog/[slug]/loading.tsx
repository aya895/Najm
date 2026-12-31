import { Skeleton } from "@/components/ui/skeleton";

export default function CatalogObjectLoading() {
  return (
    <div className="flex-1 pb-20" aria-busy="true" aria-label="Loading object details">
      <div className="mx-auto max-w-[1200px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="mt-5 aspect-[16/10] w-full rounded-3xl sm:aspect-[21/9]" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            <Skeleton className="h-52 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-72 w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
