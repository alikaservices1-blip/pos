import { useEffect } from "react";

type ShortcutHandlers = {
  focusSearch: () => void;
  openPayment: () => void;
  holdTransaction: () => void;
  clearCart: () => void;
  recallTransaction: () => void;
};

export const useKeyboardShortcuts = ({ focusSearch, openPayment, holdTransaction, clearCart, recallTransaction }: ShortcutHandlers) => {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.tagName === "SELECT";

      if (event.key === "F2") {
        event.preventDefault();
        focusSearch();
      }
      if (event.key === "F4") {
        event.preventDefault();
        holdTransaction();
      }
      if (event.key === "F8") {
        event.preventDefault();
        openPayment();
      }
      if (event.key === "F9") {
        event.preventDefault();
        recallTransaction();
      }
      if (event.key === "Escape" && !isTyping) {
        clearCart();
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [clearCart, focusSearch, holdTransaction, openPayment, recallTransaction]);
};
