import { Card } from "../components/ui/card";

export const PlaceholderPage = ({ title }: { title: string }) => (
  <div className="space-y-4">
    <div>
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-sm text-muted-foreground">Modul sudah disiapkan di API dan struktur frontend untuk dikembangkan lebih lanjut.</p>
    </div>
    <Card className="p-6 text-sm text-muted-foreground">
      Gunakan pola halaman Product Management untuk CRUD tabel, modal, validasi form, pagination, filtering, dan RBAC.
    </Card>
  </div>
);
