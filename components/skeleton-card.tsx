import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

export function SkeletonCard() {
  return (
    <Card aria-hidden>
      <CardContent className="flex items-stretch gap-4 p-4">
        <div className="flex-1 space-y-3">
          <div className="flex gap-3">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-5 w-24" />
          </div>
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-4 w-3/4" />
        </div>
        <Skeleton className="h-[88px] w-10 rounded-lg" />
      </CardContent>
    </Card>
  )
}
