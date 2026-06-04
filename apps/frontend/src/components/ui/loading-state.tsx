import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";
import { Skeleton } from "./skeleton";

type LoadingStateProps = {
  label?: string;
  className?: string;
};

export const LoadingState = ({ label = "Loading", className }: LoadingStateProps) => (
  <div className={cn("flex min-h-40 items-center justify-center gap-2 text-sm text-muted-foreground", className)}>
    <Loader2 className="h-4 w-4 animate-spin" />
    <span>{label}</span>
  </div>
);

export const PageLoadingFallback = () => (
  <div className="space-y-6 p-4 lg:p-6">
    <div>
      <Skeleton className="h-7 w-64" />
      <Skeleton className="mt-3 h-4 w-96 max-w-full" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={index} className="rounded-lg border bg-card p-5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-4 h-8 w-32" />
          <Skeleton className="mt-4 h-2 w-full" />
        </div>
      ))}
    </div>
    <Skeleton className="h-80 w-full" />
  </div>
);
