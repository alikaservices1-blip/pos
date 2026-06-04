import { Check, ChevronDown, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { cn } from "../../lib/utils";
import type { MasterOption } from "../../services/product-api";

type SearchableSelectProps = {
  label: string;
  helper?: string;
  placeholder: string;
  options: MasterOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
};

const SearchableSelect = ({ label, helper, placeholder, options, value, onChange, error, disabled }: SearchableSelectProps) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = options.find((option) => option.id === value);
  const filteredOptions = useMemo(
    () => options.filter((option) => `${option.name} ${option.symbol ?? ""}`.toLowerCase().includes(query.toLowerCase())).slice(0, 30),
    [options, query]
  );

  return (
    <div className="relative space-y-2">
      <label className="text-sm font-medium text-foreground">{label}</label>
      <Button
        type="button"
        variant="secondary"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={cn("h-10 w-full justify-between border bg-background px-3 font-normal", !selected && "text-muted-foreground", error && "border-red-500")}
      >
        <span className="truncate">{selected ? `${selected.name}${selected.symbol ? ` (${selected.symbol})` : ""}` : placeholder}</span>
        <ChevronDown className="h-4 w-4 shrink-0" />
      </Button>
      {helper ? <p className="text-xs text-muted-foreground">{helper}</p> : null}
      {error ? <p className="text-xs text-red-400">{error}</p> : null}
      {open ? (
        <div className="absolute z-50 mt-1 w-full rounded-md border bg-card p-2 shadow-soft">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari..." className="pl-9" />
          </div>
          <div role="listbox" className="mt-2 max-h-48 overflow-y-auto">
            {filteredOptions.length ? (
              filteredOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="option"
                  aria-selected={option.id === value}
                  onClick={() => {
                    onChange(option.id);
                    setOpen(false);
                    setQuery("");
                  }}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-muted focus:bg-muted focus:outline-none"
                >
                  <span>{option.name}{option.symbol ? ` (${option.symbol})` : ""}</span>
                  {option.id === value ? <Check className="h-4 w-4 text-primary" /> : null}
                </button>
              ))
            ) : (
              <p className="px-3 py-4 text-center text-sm text-muted-foreground">Tidak ada pilihan.</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export const SelectCategory = (props: Omit<SearchableSelectProps, "label" | "placeholder">) => (
  <SearchableSelect {...props} label="Kategori" placeholder="Pilih kategori" helper={props.helper ?? "Kelompokkan produk agar kasir lebih cepat mencari item."} />
);

export const SelectUnit = (props: Omit<SearchableSelectProps, "label" | "placeholder">) => (
  <SearchableSelect {...props} label="Satuan" placeholder="Pilih satuan" helper={props.helper ?? "Satuan yang tampil di POS dan laporan stok."} />
);
