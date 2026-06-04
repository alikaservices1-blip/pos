import { FormEvent, useMemo, useState } from "react";
import { Mail, Pencil, Phone, Plus, RefreshCcw, Search, Star, Trash2, Users } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { DataTable } from "../components/ui/data-table";
import { Input } from "../components/ui/input";
import { Modal } from "../components/ui/modal";
import { useToast } from "../components/ui/toast";
import { useCreateMaster, useDeleteMaster, useMasterList, useUpdateMaster } from "../hooks/use-master-data";
import type { Customer } from "../services/master-api";

const emptyCustomer = { name: "", phone: "", email: "", address: "", loyaltyPoint: 0 };

export const CustomersPage = () => {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState(emptyCustomer);
  const customersQuery = useMasterList("customers", search);
  const createCustomer = useCreateMaster("customers");
  const updateCustomer = useUpdateMaster("customers");
  const deleteCustomer = useDeleteMaster("customers");
  const toast = useToast();
  const customers = customersQuery.data?.data ?? [];

  const stats = useMemo(
    () => [
      { label: "Total Pelanggan", value: String(customersQuery.data?.meta?.total ?? customers.length), icon: Users },
      { label: "Punya Kontak", value: String(customers.filter((item) => item.phone || item.email).length), icon: Phone },
      { label: "Loyalty Point", value: String(customers.reduce((sum, item) => sum + Number(item.loyaltyPoint ?? 0), 0)), icon: Star }
    ],
    [customers, customersQuery.data?.meta?.total]
  );

  const columns = useMemo(
    () => [
      { header: "Nama", cell: (row: Customer) => <span className="font-medium">{row.name}</span> },
      { header: "Telepon", cell: (row: Customer) => row.phone || "-" },
      { header: "Email", cell: (row: Customer) => row.email || "-" },
      { header: "Alamat", cell: (row: Customer) => row.address || "-" },
      { header: "Point", cell: (row: Customer) => row.loyaltyPoint ?? 0, className: "font-semibold" },
      {
        header: "Aksi",
        headerClassName: "text-right",
        className: "text-right",
        cell: (row: Customer) => (
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="icon" aria-label={`Edit ${row.name}`} onClick={() => startEdit(row)}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button type="button" variant="destructive" size="icon" aria-label={`Hapus ${row.name}`} onClick={() => void remove(row)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )
      }
    ],
    []
  );

  const startCreate = () => {
    setEditing(null);
    setForm(emptyCustomer);
    setOpen(true);
  };

  const startEdit = (customer: Customer) => {
    setEditing(customer);
    setForm({
      name: customer.name,
      phone: customer.phone ?? "",
      email: customer.email ?? "",
      address: customer.address ?? "",
      loyaltyPoint: customer.loyaltyPoint ?? 0
    });
    setOpen(true);
  };

  const remove = async (customer: Customer) => {
    if (!window.confirm(`Hapus pelanggan "${customer.name}"?`)) return;
    await deleteCustomer.mutateAsync(customer.id);
    toast.show({ title: "Pelanggan dihapus", type: "success" });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = { ...form, loyaltyPoint: Number(form.loyaltyPoint) };
    if (editing) {
      await updateCustomer.mutateAsync({ id: editing.id, payload });
      toast.show({ title: "Pelanggan diperbarui", type: "success" });
    } else {
      await createCustomer.mutateAsync(payload);
      toast.show({ title: "Pelanggan ditambahkan", type: "success" });
    }
    setOpen(false);
  };

  const isSubmitting = createCustomer.isPending || updateCustomer.isPending;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Pelanggan</h1>
          <p className="text-sm text-muted-foreground">Kelola data pelanggan, kontak, alamat, dan point loyalti.</p>
        </div>
        <Button onClick={startCreate}><Plus className="h-4 w-4" />Pelanggan</Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((item) => (
          <Card key={item.label} className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary"><item.icon className="h-5 w-5" /></div>
              <div><p className="text-sm text-muted-foreground">{item.label}</p><p className="text-xl font-bold">{item.value}</p></div>
            </div>
          </Card>
        ))}
      </div>

      <div className="flex gap-2">
        <Input placeholder="Cari nama atau telepon pelanggan" value={search} onChange={(event) => setSearch(event.target.value)} />
        <Button variant="secondary" onClick={() => void customersQuery.refetch()} disabled={customersQuery.isFetching} aria-label="Cari pelanggan">
          {customersQuery.isFetching ? <RefreshCcw className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
        </Button>
      </div>

      <DataTable data={customers} columns={columns} getRowKey={(row) => row.id} isLoading={customersQuery.isLoading} empty="Belum ada pelanggan" />

      <Modal title={editing ? "Edit Pelanggan" : "Tambah Pelanggan"} description="Data pelanggan dipakai untuk transaksi POS dan program loyalti." open={open} onOpenChange={setOpen}>
        <form className="space-y-4" onSubmit={submit}>
          <Input placeholder="Nama pelanggan" required value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="relative"><Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Telepon" value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} /></div>
            <div className="relative"><Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-9" type="email" placeholder="Email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} /></div>
          </div>
          <Input placeholder="Alamat" value={form.address} onChange={(event) => setForm((current) => ({ ...current, address: event.target.value }))} />
          <Input type="number" min={0} placeholder="Loyalty point" value={form.loyaltyPoint} onChange={(event) => setForm((current) => ({ ...current, loyaltyPoint: Number(event.target.value) }))} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Batal</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Menyimpan..." : "Simpan"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
