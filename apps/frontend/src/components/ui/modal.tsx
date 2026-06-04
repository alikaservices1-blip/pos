import * as Dialog from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./button";
import { cn } from "../../lib/utils";

type Props = {
  title: string;
  description?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  className?: string;
  disableClose?: boolean;
};

export const Modal = ({ title, description, open, onOpenChange, children, className, disableClose = false }: Props) => (
  <Dialog.Root open={open} onOpenChange={(nextOpen) => (disableClose && !nextOpen ? undefined : onOpenChange(nextOpen))}>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in data-[state=closed]:fade-out" />
      <Dialog.Content
        onEscapeKeyDown={(event) => (disableClose ? event.preventDefault() : undefined)}
        onInteractOutside={(event) => (disableClose ? event.preventDefault() : undefined)}
        className={cn(
          "fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border bg-card p-5 shadow-soft outline-none transition data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in data-[state=closed]:fade-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95",
          className
        )}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
            {description ? <Dialog.Description className="mt-1 text-sm text-muted-foreground">{description}</Dialog.Description> : null}
          </div>
          <Dialog.Close asChild>
            <Button variant="ghost" size="icon" aria-label="Tutup modal" disabled={disableClose}>
              <X className="h-4 w-4" />
            </Button>
          </Dialog.Close>
        </div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
);
