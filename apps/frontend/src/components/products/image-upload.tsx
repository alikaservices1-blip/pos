import { ImagePlus, Trash2, UploadCloud } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { Button } from "../ui/button";
import { cn } from "../../lib/utils";

type ImageUploadProps = {
  value?: File;
  existingUrl?: string | null;
  onChange: (file?: File) => void;
  error?: string;
  disabled?: boolean;
};

export const ImageUpload = ({ value, existingUrl, onChange, error, disabled }: ImageUploadProps) => {
  const inputId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const previewUrl = useMemo(() => (value ? URL.createObjectURL(value) : undefined), [value]);
  const visiblePreviewUrl = previewUrl ?? existingUrl ?? undefined;

  useEffect(() => () => (previewUrl ? URL.revokeObjectURL(previewUrl) : undefined), [previewUrl]);

  const acceptFile = (file?: File) => {
    if (!file || disabled) return;
    onChange(file);
  };

  return (
    <div className="space-y-2">
      <label htmlFor={inputId} className="text-sm font-medium text-foreground">Gambar Produk</label>
      <div
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          acceptFile(event.dataTransfer.files[0]);
        }}
        className={cn(
          "grid min-h-36 gap-3 rounded-md border border-dashed bg-background p-3 transition sm:grid-cols-[128px_1fr]",
          isDragging && "border-primary bg-primary/5",
          error && "border-red-500"
        )}
      >
        <div className="flex aspect-square h-32 items-center justify-center overflow-hidden rounded-md border bg-muted">
          {visiblePreviewUrl ? <img src={visiblePreviewUrl} alt="Preview produk" className="h-full w-full object-cover" /> : <ImagePlus className="h-8 w-8 text-muted-foreground" />}
        </div>
        <div className="flex flex-col justify-center gap-3">
          <div>
            <p className="text-sm font-medium">Tarik gambar ke sini atau pilih file</p>
            <p className="mt-1 text-xs text-muted-foreground">JPG, PNG, atau WebP. Maksimal 3MB, rasio kotak disarankan untuk katalog POS.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm" disabled={disabled} onClick={() => document.getElementById(inputId)?.click()}>
              <UploadCloud className="h-4 w-4" /> Pilih Gambar
            </Button>
            {value ? (
              <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={() => onChange(undefined)}>
                <Trash2 className="h-4 w-4" /> Hapus
              </Button>
            ) : null}
          </div>
        </div>
        <input id={inputId} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" disabled={disabled} onChange={(event) => acceptFile(event.target.files?.[0])} />
      </div>
      {error ? <p className="text-xs text-red-400">{error}</p> : null}
    </div>
  );
};
