import { cn } from "../../lib/utils";

export const Skeleton = ({ className = "" }: { className?: string }) => <div className={cn("animate-pulse rounded-md bg-muted", className)} />;

export const CardSkeleton = () => (
  <div className="rounded-lg border bg-card p-5">
    <Skeleton className="h-4 w-24" />
    <Skeleton className="mt-4 h-8 w-32" />
    <Skeleton className="mt-4 h-2 w-full" />
  </div>
);
