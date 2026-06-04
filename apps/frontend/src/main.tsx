import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";
import { ErrorBoundary } from "./components/system/error-boundary";
import { GlobalErrorListener } from "./components/system/global-error-listener";
import { NetworkStatusListener } from "./components/system/network-status-listener";
import { PopupSuppressor } from "./components/system/popup-suppressor";
import { RealtimeListener } from "./components/system/realtime-listener";
import { PageLoadingFallback } from "./components/ui/loading-state";
import { router } from "./routes/router";
import { queryClient } from "./services/query-client";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <React.Suspense fallback={<PageLoadingFallback />}>
          <RouterProvider router={router} />
          <GlobalErrorListener />
          <NetworkStatusListener />
          <RealtimeListener />
          <PopupSuppressor />
        </React.Suspense>
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
