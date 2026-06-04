import { WifiOff } from "lucide-react";
import { useNetworkRecovery } from "../../hooks/use-network-status";

export const NetworkStatusListener = () => {
  const isOnline = useNetworkRecovery();

  if (isOnline) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center p-3">
      <div className="flex items-center gap-2 rounded-md border bg-card px-4 py-2 text-sm shadow-soft">
        <WifiOff className="h-4 w-4 text-destructive" />
        <span className="font-medium">Offline</span>
        <span className="text-muted-foreground">Data will refresh when the connection returns.</span>
      </div>
    </div>
  );
};
