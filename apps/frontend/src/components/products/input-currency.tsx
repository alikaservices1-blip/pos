import { forwardRef, useMemo } from "react";
import type { InputHTMLAttributes } from "react";
import { Input } from "../ui/input";
import { cn } from "../../lib/utils";

type InputCurrencyProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: number;
  onValueChange: (value: number) => void;
  error?: boolean;
};

const formatCurrencyInput = (value: number) =>
  value ? new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(value) : "";

export const InputCurrency = forwardRef<HTMLInputElement, InputCurrencyProps>(({ value, onValueChange, className, error, ...props }, ref) => {
  const displayValue = useMemo(() => formatCurrencyInput(value), [value]);

  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">Rp</span>
      <Input
        {...props}
        ref={ref}
        inputMode="numeric"
        value={displayValue}
        onChange={(event) => onValueChange(Number(event.target.value.replace(/\D/g, "")))}
        className={cn("pl-10", error && "border-red-500 focus-visible:ring-red-500", className)}
      />
    </div>
  );
});

InputCurrency.displayName = "InputCurrency";
