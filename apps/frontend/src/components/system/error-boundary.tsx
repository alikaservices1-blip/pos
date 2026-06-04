import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { normalizeError, type NormalizedAppError } from "../../lib/app-error";
import { logger } from "../../lib/logger";
import { Button } from "../ui/button";

type ErrorBoundaryProps = {
  children: ReactNode;
  fallback?: (error: NormalizedAppError, reset: () => void) => ReactNode;
};

type ErrorBoundaryState = {
  error: NormalizedAppError | null;
};

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error: normalizeError(error, "render") };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    logger.error(normalizeError(error, "render"), { source: "render", componentStack: info.componentStack });
  }

  reset = () => {
    this.setState({ error: null });
  };

  render() {
    if (!this.state.error) return this.props.children;
    if (this.props.fallback) return this.props.fallback(this.state.error, this.reset);
    return <ErrorFallback error={this.state.error} onReset={this.reset} />;
  }
}

type ErrorFallbackProps = {
  error: NormalizedAppError;
  onReset: () => void;
};

export const ErrorFallback = ({ error, onReset }: ErrorFallbackProps) => (
  <div className="flex min-h-[60vh] items-center justify-center p-6">
    <div className="w-full max-w-lg rounded-lg border bg-card p-6 text-center shadow-soft">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-destructive/10 text-destructive">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted-foreground">{error.userMessage}</p>
      <Button className="mt-6" onClick={onReset}>
        <RotateCcw className="h-4 w-4" />
        Try again
      </Button>
    </div>
  </div>
);
