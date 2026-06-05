import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Layers,
  LogOut,
  MonitorDot,
  Pencil,
  Plus,
  RadioTower,
  ReceiptCent,
  ShieldCheck,
  Tags,
  Trash2,
  Truck,
  UserCog,
  UserCheck,
  Weight
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { DataTable } from "../components/ui/data-table";
import { Input } from "../components/ui/input";
import { Modal } from "../components/ui/modal";
import { useToast } from "../components/ui/toast";
import {
  useActiveSessions,
  useCreateOperatorUser,
  useDeleteOperatorUser,
  useOperatorStatus,
  useOperatorUsers,
  useRevokeSession,
  useUpdateOperatorUser
} from "../hooks/use-auth-admin-data";
import {
  useCreateMaster,
  useDeleteMaster,
  useMasterList,
  useRolePermissions,
  useUpdateMaster,
  useUpdateRolePermissions
} from "../hooks/use-master-data";
import { normalizeError } from "../lib/app-error";
import { formatCurrency } from "../lib/utils";
import type {
  ActiveSession,
  OperatorMonitorRow,
  OperatorPayload,
  OperatorUser,
  UserStatus
} from "../services/auth-admin-api";
import type {
  MasterEntity,
  MasterRecordMap,
  Permission,
  Role
} from "../services/master-api";

type MasterSettingsEntity = Exclude<MasterEntity, "customers" | "permissions">;
type SettingsSectionId =
  | MasterSettingsEntity
  | "users"
  | "operator-monitor"
  | "sessions";
type SettingsForm = Record<string, string | number | boolean | undefined>;
type MasterSettingsRow = MasterRecordMap[MasterSettingsEntity];
type TableColumn<T> = {
  header: string;
  cell: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
};

const fieldErrorMessages = (details: unknown) => {
  if (!details || typeof details !== "object") return [];
  const fieldErrors = "fieldErrors" in details ? (details as { fieldErrors?: unknown }).fieldErrors : undefined;
  if (!fieldErrors || typeof fieldErrors !== "object") return [];

  return Object.entries(fieldErrors)
    .flatMap(([field, messages]) =>
      Array.isArray(messages)
        ? messages.map((message) => `${field}: ${String(message)}`)
        : []
    );
};

const errorDescription = (error: unknown) => {
  const normalized = normalizeError(error);
  const fieldErrors = fieldErrorMessages(normalized.details);
  return fieldErrors.length
    ? fieldErrors.join("; ")
    : normalized.userMessage;
};

const sections: Array<{
  id: SettingsSectionId;
  label: string;
  description: string;
  icon: typeof Building2;
}> = [
  {
    id: "outlets",
    label: "Outlet",
    description: "Cabang, kode toko, alamat, dan status operasional.",
    icon: Building2
  },
  {
    id: "users",
    label: "User / Operator",
    description: "Akun login, role, outlet kerja, dan status user.",
    icon: UserCog
  },
  {
    id: "operator-monitor",
    label: "Monitor Operator",
    description:
      "Pantau user online, bertugas, outlet, dan aktivitas terakhir.",
    icon: RadioTower
  },
  {
    id: "sessions",
    label: "Active Sessions",
    description: "Pantau user yang sedang login dan cabut session.",
    icon: MonitorDot
  },
  {
    id: "roles",
    label: "Role",
    description: "Peran pengguna dan struktur akses.",
    icon: ShieldCheck
  },
  {
    id: "categories",
    label: "Kategori",
    description: "Kelompok produk untuk pencarian dan laporan.",
    icon: Layers
  },
  {
    id: "units",
    label: "Unit",
    description: "Satuan jual dan simbol produk.",
    icon: Weight
  },
  {
    id: "suppliers",
    label: "Supplier",
    description: "Vendor pembelian dan kontak pemasok.",
    icon: Truck
  },
  {
    id: "taxes",
    label: "Pajak",
    description: "Tarif pajak yang melekat di produk.",
    icon: ReceiptCent
  },
  {
    id: "discounts",
    label: "Diskon",
    description: "Kode promo, persentase, atau nominal potongan.",
    icon: Tags
  }
];

const masterDefaults: Record<MasterSettingsEntity, SettingsForm> = {
  outlets: { code: "", name: "", phone: "", address: "", isActive: true },
  categories: { name: "" },
  units: { name: "", symbol: "" },
  suppliers: { name: "", phone: "", email: "", address: "" },
  taxes: { name: "", rate: 0, isActive: true },
  discounts: {
    name: "",
    code: "",
    percentage: 0,
    amount: 0,
    isActive: true
  },
  roles: { name: "", description: "" }
};

const fieldLabels: Record<string, string> = {
  code: "Kode",
  name: "Nama",
  phone: "Telepon",
  email: "Email",
  address: "Alamat",
  symbol: "Simbol",
  rate: "Tarif",
  percentage: "Persentase",
  amount: "Nominal",
  description: "Deskripsi",
  isActive: "Aktif"
};

const statusLabels: Record<UserStatus, string> = {
  ACTIVE: "Aktif",
  INACTIVE: "Nonaktif",
  SUSPENDED: "Suspended"
};

const isMasterSection = (
  id: SettingsSectionId
): id is MasterSettingsEntity =>
  id !== "users" && id !== "operator-monitor" && id !== "sessions";

const pickMasterForm = (
  entity: MasterSettingsEntity,
  row?: MasterSettingsRow | null
): SettingsForm => {
  const base = masterDefaults[entity];
  if (!row) return base;
  return Object.fromEntries(
    Object.keys(base).map((key) => [
      key,
      (row as Record<string, unknown>)[key] ?? base[key]
    ])
  ) as SettingsForm;
};

// ---------------------------------------------------------------------------
// Page root
// ---------------------------------------------------------------------------

export const SettingsPage = () => {
  const [activeSectionId, setActiveSectionId] =
    useState<SettingsSectionId>("outlets");
  const activeSection =
    sections.find((item) => item.id === activeSectionId) ?? sections[0];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Pengaturan</h1>
        <p className="text-sm text-muted-foreground">
          Konfigurasi master data, operator, outlet kerja, role, dan session
          login.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <Card className="p-2">
          <div className="space-y-1">
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                onClick={() => setActiveSectionId(section.id)}
                className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition ${
                  activeSectionId === section.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <section.icon className="h-4 w-4 shrink-0" />
                <span className="min-w-0">
                  <span className="block font-semibold">{section.label}</span>
                  <span className="block truncate text-xs opacity-80">
                    {section.description}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </Card>

        {isMasterSection(activeSectionId) ? (
          <MasterSettingsPanel
            entity={activeSectionId}
            section={activeSection}
          />
        ) : activeSectionId === "users" ? (
          <OperatorSettingsPanel section={activeSection} />
        ) : activeSectionId === "operator-monitor" ? (
          <OperatorMonitorPanel section={activeSection} />
        ) : (
          <SessionSettingsPanel section={activeSection} />
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Master settings panel (outlets, categories, units, roles, …)
// ---------------------------------------------------------------------------

const MasterSettingsPanel = ({
  entity,
  section
}: {
  entity: MasterSettingsEntity;
  section: (typeof sections)[number];
}) => {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MasterSettingsRow | null>(null);
  const [permissionRole, setPermissionRole] = useState<Role | null>(null);
  const [form, setForm] = useState<SettingsForm>(masterDefaults[entity]);
  const [formError, setFormError] = useState<string | null>(null);
  const listQuery = useMasterList(entity, search);
  const createMutation = useCreateMaster(entity);
  const updateMutation = useUpdateMaster(entity);
  const deleteMutation = useDeleteMaster(entity);
  const toast = useToast();
  const rows = listQuery.data?.data ?? [];

  const columns = useMemo(
    () => [
      ...buildMasterColumns(entity),
      {
        header: "Aksi",
        headerClassName: "text-right",
        className: "text-right",
        cell: (row: MasterSettingsRow) => (
          <div className="flex justify-end gap-2">
            {entity === "roles" ? (
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label="Kelola hak akses"
                onClick={() => setPermissionRole(row as Role)}
              >
                <ShieldCheck className="h-4 w-4" />
              </Button>
            ) : null}
            <Button
              type="button"
              size="icon"
              variant="secondary"
              aria-label="Edit master"
              onClick={() => startEdit(row)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="destructive"
              aria-label="Hapus master"
              onClick={() => void remove(row)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )
      }
    ],
    [entity]
  );

  const startCreate = () => {
    setEditing(null);
    setForm(masterDefaults[entity]);
    setFormError(null);
    setOpen(true);
  };

  const startEdit = (row: MasterSettingsRow) => {
    setEditing(row);
    setForm(pickMasterForm(entity, row));
    setFormError(null);
    setOpen(true);
  };

  const remove = async (row: MasterSettingsRow) => {
    const name = "name" in row ? row.name : "data";
    if (
      !window.confirm(
        `Hapus ${section.label.toLowerCase()} "${name}"?${
          entity === "roles"
            ? "\n\nPeringatan: menghapus role akan mempengaruhi semua user yang menggunakan role ini."
            : ""
        }`
      )
    )
      return;
    await deleteMutation.mutateAsync(row.id);
    toast.show({ title: `${section.label} dihapus`, type: "success" });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = normalizeMasterPayload(entity, form);
    setFormError(null);

    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, payload });
        toast.show({ title: `${section.label} diperbarui`, type: "success" });
      } else {
        await createMutation.mutateAsync(payload);
        toast.show({
          title: `${section.label} ditambahkan`,
          type: "success"
        });
      }
      setOpen(false);
    } catch (error) {
      const description = errorDescription(error);
      setFormError(description);
      toast.show({
        title: `Gagal menyimpan ${section.label.toLowerCase()}`,
        description,
        type: "error"
      });
    }
  };

  const isSubmitting =
    createMutation.isPending || updateMutation.isPending;

  return (
    <div className="space-y-4">
      <SectionHeader
        section={section}
        action={
          <Button onClick={startCreate}>
            <Plus className="h-4 w-4" />
            Tambah
          </Button>
        }
      />
      <Input
        placeholder={`Cari ${section.label.toLowerCase()}`}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <DataTable
        data={rows}
        columns={columns}
        getRowKey={(row) => row.id}
        isLoading={listQuery.isLoading}
        empty={`Belum ada data ${section.label.toLowerCase()}`}
      />

      <Modal
        title={editing ? `Edit ${section.label}` : `Tambah ${section.label}`}
        description={section.description}
        open={open}
        onOpenChange={setOpen}
      >
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(masterDefaults[entity]).map(
              ([key, defaultValue]) => (
                <Field
                  key={key}
                  name={key}
                  value={form[key] ?? defaultValue}
                  onChange={(value) =>
                    setForm((current) => ({ ...current, [key]: value }))
                  }
                />
              )
            )}
          </div>
          {formError ? (
            <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {formError}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </Modal>

      <RolePermissionModal
        role={permissionRole}
        open={Boolean(permissionRole)}
        onOpenChange={(nextOpen) => !nextOpen && setPermissionRole(null)}
      />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Role permission modal — shared between MasterSettingsPanel & QuickRoleModal
// ---------------------------------------------------------------------------

const RolePermissionModal = ({
  role,
  open,
  onOpenChange
}: {
  role: Role | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const permissionsQuery = useMasterList("permissions");
  const rolePermissionsQuery = useRolePermissions(role?.id);
  const updateRolePermissions = useUpdateRolePermissions();
  const toast = useToast();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const permissions = permissionsQuery.data?.data ?? [];

  useEffect(() => {
    if (!role) {
      setSelectedIds([]);
      return;
    }
    const currentPermissionIds =
      rolePermissionsQuery.data?.permissions?.map(
        (item) => item.permissionId
      ) ??
      role.permissions?.map((item) => item.permissionId) ??
      [];
    setSelectedIds(currentPermissionIds);
  }, [role, rolePermissionsQuery.data]);

  const groupedPermissions = useMemo(() => {
    const groups = new Map<string, Permission[]>();
    for (const permission of permissions) {
      const group = groups.get(permission.subject) ?? [];
      group.push(permission);
      groups.set(permission.subject, group);
    }
    return Array.from(groups.entries()).sort(([left], [right]) =>
      left.localeCompare(right)
    );
  }, [permissions]);

  const togglePermission = (permissionId: string) => {
    setSelectedIds((current) =>
      current.includes(permissionId)
        ? current.filter((id) => id !== permissionId)
        : [...current, permissionId]
    );
  };

  const selectSubject = (
    subjectPermissions: Permission[],
    checked: boolean
  ) => {
    const subjectIds = subjectPermissions.map((permission) => permission.id);
    setSelectedIds((current) =>
      checked
        ? Array.from(new Set([...current, ...subjectIds]))
        : current.filter((id) => !subjectIds.includes(id))
    );
  };

  const selectAll = (checked: boolean) => {
    setSelectedIds(checked ? permissions.map((p) => p.id) : []);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!role) return;
    await updateRolePermissions.mutateAsync({
      roleId: role.id,
      permissionIds: selectedIds
    });
    toast.show({
      title: "Hak akses role diperbarui",
      description: role.name,
      type: "success"
    });
    onOpenChange(false);
  };

  const allSelected =
    permissions.length > 0 && selectedIds.length === permissions.length;
  const someSelected =
    selectedIds.length > 0 && selectedIds.length < permissions.length;

  return (
    <Modal
      title="Kelola Hak Akses"
      description={
        role
          ? `Atur permission untuk role ${role.name}.`
          : "Atur permission role."
      }
      open={open}
      onOpenChange={onOpenChange}
    >
      <form className="space-y-4" onSubmit={submit}>
        {/* Select-all header */}
        {groupedPermissions.length > 0 && (
          <label className="flex cursor-pointer items-center gap-2 rounded-md border bg-muted px-3 py-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={allSelected}
              ref={(el) => {
                if (el) el.indeterminate = someSelected;
              }}
              onChange={(e) => selectAll(e.target.checked)}
            />
            <span>
              Pilih semua hak akses
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                ({selectedIds.length} / {permissions.length} dipilih)
              </span>
            </span>
          </label>
        )}

        <div className="max-h-[460px] space-y-3 overflow-y-auto pr-1">
          {groupedPermissions.map(([subject, subjectPermissions]) => {
            const selectedCount = subjectPermissions.filter((permission) =>
              selectedIds.includes(permission.id)
            ).length;
            const allGroupSelected =
              selectedCount === subjectPermissions.length;
            const someGroupSelected =
              selectedCount > 0 &&
              selectedCount < subjectPermissions.length;

            return (
              <div key={subject} className="rounded-md border p-3">
                {/* Group header with select-all toggle */}
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span>
                    <span className="block font-semibold capitalize">
                      {subjectLabels[subject] ?? subject}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {selectedCount} dari {subjectPermissions.length} akses
                      dipilih
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={allGroupSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someGroupSelected;
                    }}
                    onChange={(e) =>
                      selectSubject(subjectPermissions, e.target.checked)
                    }
                  />
                </label>

                {/* Individual permission checkboxes */}
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {subjectPermissions.map((permission) => (
                    <label
                      key={permission.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm transition hover:bg-muted/80"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(permission.id)}
                        onChange={() => togglePermission(permission.id)}
                      />
                      <span>
                        <span className="block font-medium">
                          {formatPermission(permission)}
                        </span>
                        {permission.description ? (
                          <span className="block text-xs text-muted-foreground">
                            {permission.description}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}

          {!groupedPermissions.length && !permissionsQuery.isLoading ? (
            <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
              Belum ada permission. Jalankan seed database untuk membuat
              permission default.
            </p>
          ) : null}
        </div>

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={
              !role ||
              updateRolePermissions.isPending ||
              permissionsQuery.isLoading
            }
          >
            {updateRolePermissions.isPending
              ? "Menyimpan..."
              : "Simpan Hak Akses"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// ---------------------------------------------------------------------------
// Quick-create role modal (called inline from OperatorSettingsPanel)
// ---------------------------------------------------------------------------

const QuickRoleModal = ({
  open,
  onOpenChange,
  onCreated
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the newly created Role so the parent can auto-select it. */
  onCreated: (role: Role) => void;
}) => {
  const createRole = useCreateMaster("roles");
  const updateRolePermissions = useUpdateRolePermissions();
  const permissionsQuery = useMasterList("permissions");
  const toast = useToast();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const permissions = permissionsQuery.data?.data ?? [];

  const groupedPermissions = useMemo(() => {
    const groups = new Map<string, Permission[]>();
    for (const permission of permissions) {
      const group = groups.get(permission.subject) ?? [];
      group.push(permission);
      groups.set(permission.subject, group);
    }
    return Array.from(groups.entries()).sort(([a], [b]) =>
      a.localeCompare(b)
    );
  }, [permissions]);

  const togglePermission = (id: string) =>
    setSelectedIds((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]
    );

  const selectSubject = (subjectPermissions: Permission[], checked: boolean) => {
    const ids = subjectPermissions.map((p) => p.id);
    setSelectedIds((cur) =>
      checked
        ? Array.from(new Set([...cur, ...ids]))
        : cur.filter((id) => !ids.includes(id))
    );
  };

  const selectAll = (checked: boolean) =>
    setSelectedIds(checked ? permissions.map((p) => p.id) : []);

  const reset = () => {
    setName("");
    setDescription("");
    setSelectedIds([]);
    setFormError(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return;
    setFormError(null);

    try {
      // 1. Create the role
      const created = await createRole.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined
      });

      // 2. Assign permissions if any selected
      if (selectedIds.length > 0) {
        await updateRolePermissions.mutateAsync({
          roleId: created.id,
          permissionIds: selectedIds
        });
      }

      toast.show({
        title: "Role baru dibuat",
        description: created.name,
        type: "success"
      });

      onCreated(created as Role);
      reset();
      onOpenChange(false);
    } catch (error) {
      const description = errorDescription(error);
      setFormError(description);
      toast.show({
        title: "Gagal menyimpan role",
        description,
        type: "error"
      });
    }
  };

  const isSubmitting =
    createRole.isPending || updateRolePermissions.isPending;
  const allSelected =
    permissions.length > 0 && selectedIds.length === permissions.length;
  const someSelected =
    selectedIds.length > 0 && selectedIds.length < permissions.length;

  return (
    <Modal
      title="Buat Role Baru"
      description="Beri nama dan atur hak akses untuk role ini."
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <form className="space-y-4" onSubmit={submit}>
        {/* Basic info */}
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            placeholder="Nama role (mis: Supervisor)"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            placeholder="Deskripsi (opsional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {/* Permission checkboxes */}
        <div>
          <p className="mb-2 text-sm font-medium">Hak Akses</p>

          {/* Select-all */}
          {groupedPermissions.length > 0 && (
            <label className="mb-3 flex cursor-pointer items-center gap-2 rounded-md border bg-muted px-3 py-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={allSelected}
                ref={(el) => {
                  if (el) el.indeterminate = someSelected;
                }}
                onChange={(e) => selectAll(e.target.checked)}
              />
              <span>
                Pilih semua
                <span className="ml-2 text-xs font-normal text-muted-foreground">
                  ({selectedIds.length} / {permissions.length})
                </span>
              </span>
            </label>
          )}

          <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
            {groupedPermissions.map(([subject, subjectPermissions]) => {
              const selectedCount = subjectPermissions.filter((p) =>
                selectedIds.includes(p.id)
              ).length;
              const allGroupSelected =
                selectedCount === subjectPermissions.length;
              const someGroupSelected =
                selectedCount > 0 &&
                selectedCount < subjectPermissions.length;

              return (
                <div key={subject} className="rounded-md border p-3">
                  <label className="flex cursor-pointer items-center justify-between gap-3">
                    <span>
                      <span className="block font-semibold capitalize">
                        {subjectLabels[subject] ?? subject}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {selectedCount} dari {subjectPermissions.length}{" "}
                        akses dipilih
                      </span>
                    </span>
                    <input
                      type="checkbox"
                      checked={allGroupSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = someGroupSelected;
                      }}
                      onChange={(e) =>
                        selectSubject(subjectPermissions, e.target.checked)
                      }
                    />
                  </label>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {subjectPermissions.map((permission) => (
                      <label
                        key={permission.id}
                        className="flex cursor-pointer items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm transition hover:bg-muted/80"
                      >
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(permission.id)}
                          onChange={() => togglePermission(permission.id)}
                        />
                        <span>
                          <span className="block font-medium">
                            {formatPermission(permission)}
                          </span>
                          {permission.description ? (
                            <span className="block text-xs text-muted-foreground">
                              {permission.description}
                            </span>
                          ) : null}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              );
            })}

            {!groupedPermissions.length && !permissionsQuery.isLoading ? (
              <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
                Belum ada permission tersedia.
              </p>
            ) : null}
          </div>
        </div>

        {formError ? (
          <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {formError}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              reset();
              onOpenChange(false);
            }}
          >
            Batal
          </Button>
          <Button type="submit" disabled={isSubmitting || !name.trim()}>
            {isSubmitting ? "Menyimpan..." : "Simpan Role"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// ---------------------------------------------------------------------------
// Operator / user settings panel
// ---------------------------------------------------------------------------

const OperatorSettingsPanel = ({
  section
}: {
  section: (typeof sections)[number];
}) => {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [quickRoleOpen, setQuickRoleOpen] = useState(false);
  const [editing, setEditing] = useState<OperatorUser | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<OperatorPayload & { status: UserStatus }>({
    name: "",
    email: "",
    password: "",
    roleId: "",
    outletId: "",
    status: "ACTIVE"
  });

  const usersQuery = useOperatorUsers(search);
  const rolesQuery = useMasterList("roles");
  const outletsQuery = useMasterList("outlets");
  const createUser = useCreateOperatorUser();
  const updateUser = useUpdateOperatorUser();
  const deleteUser = useDeleteOperatorUser();
  const toast = useToast();
  const users = usersQuery.data ?? [];
  const roles = rolesQuery.data?.data ?? [];

  const columns = useMemo<TableColumn<OperatorUser>[]>(
    () => [
      {
        header: "Nama",
        cell: (row) => <span className="font-medium">{row.name}</span>
      },
      { header: "Email", cell: (row) => row.email },
      { header: "Role", cell: (row) => row.role?.name ?? "-" },
      {
        header: "Outlet",
        cell: (row) => row.outlet?.name ?? "Semua outlet"
      },
      {
        header: "Status",
        cell: (row) => (
          <span
            className={`rounded-md px-2 py-1 text-xs font-semibold ${
              row.status === "ACTIVE"
                ? "bg-primary/10 text-primary"
                : "bg-red-500/10 text-red-300"
            }`}
          >
            {statusLabels[row.status]}
          </span>
        )
      },
      {
        header: "Session",
        cell: (row) => (row.sessions?.length ? "Online" : "Offline")
      },
      {
        header: "Aksi",
        headerClassName: "text-right",
        className: "text-right",
        cell: (row) => (
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              size="icon"
              variant="secondary"
              aria-label={`Edit ${row.name}`}
              onClick={() => startEdit(row)}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="destructive"
              aria-label={`Nonaktifkan ${row.name}`}
              onClick={() => void remove(row)}
            >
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
    setFormError(null);
    setForm({
      name: "",
      email: "",
      password: "",
      roleId: "",
      outletId: "",
      status: "ACTIVE"
    });
    setOpen(true);
  };

  const startEdit = (user: OperatorUser) => {
    setEditing(user);
    setFormError(null);
    setForm({
      name: user.name,
      email: user.email,
      password: "",
      roleId: user.roleId,
      outletId: user.outletId ?? "",
      status: user.status
    });
    setOpen(true);
  };

  const remove = async (user: OperatorUser) => {
    if (
      !window.confirm(
        `Nonaktifkan user "${user.name}" dan cabut semua session aktif?`
      )
    )
      return;
    await deleteUser.mutateAsync(user.id);
    toast.show({ title: "User dinonaktifkan", type: "success" });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = { ...form, outletId: form.outletId || null };
    setFormError(null);

    if (!editing && (!payload.password || payload.password.length < 8)) {
      const description = "Password user baru minimal 8 karakter.";
      setFormError(description);
      toast.show({
        title: "Password terlalu pendek",
        description,
        type: "error"
      });
      return;
    }

    if (!payload.password) delete payload.password;

    try {
      if (editing) {
        await updateUser.mutateAsync({ id: editing.id, payload });
        toast.show({ title: "User diperbarui", type: "success" });
      } else {
        await createUser.mutateAsync(payload);
        toast.show({ title: "User ditambahkan", type: "success" });
      }
      setOpen(false);
    } catch (error) {
      const description = errorDescription(error);
      setFormError(description);
      toast.show({
        title: editing ? "Gagal memperbarui user" : "Gagal menambah user",
        description,
        type: "error"
      });
    }
  };

  const isSubmitting = createUser.isPending || updateUser.isPending;

  // Called when a new role is created via QuickRoleModal
  const handleRoleCreated = (role: Role) => {
    setForm((current) => ({ ...current, roleId: role.id }));
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        section={section}
        action={
          <Button onClick={startCreate}>
            <Plus className="h-4 w-4" />
            User
          </Button>
        }
      />
      <Input
        placeholder="Cari nama, email, role, atau outlet"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <DataTable
        data={users}
        columns={columns}
        getRowKey={(row) => row.id}
        isLoading={usersQuery.isLoading}
        empty="Belum ada user"
      />

      {/* Add/Edit user modal */}
      <Modal
        title={
          editing ? "Edit User / Operator" : "Tambah User / Operator"
        }
        description="Role dan outlet di sini menentukan akses saat user login."
        open={open}
        onOpenChange={setOpen}
      >
        <form className="space-y-4" onSubmit={submit}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              placeholder="Nama"
              required
              value={form.name}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  name: event.target.value
                }))
              }
            />
            <Input
              placeholder="Email"
              type="email"
              required
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  email: event.target.value
                }))
              }
            />
            <Input
              placeholder={
                editing ? "Password baru (opsional)" : "Password"
              }
              type="password"
              minLength={8}
              required={!editing}
              value={form.password}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  password: event.target.value
                }))
              }
            />

            {/* Role selector + quick-create button */}
            <div className="flex gap-2">
              <select
                className="h-10 flex-1 rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
                required
                value={form.roleId}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    roleId: event.target.value
                  }))
                }
              >
                <option value="">Pilih role</option>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label="Buat role baru"
                title="Buat role baru"
                onClick={() => setQuickRoleOpen(true)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <select
              className="h-10 rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              value={form.outletId ?? ""}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  outletId: event.target.value
                }))
              }
            >
              <option value="">Semua outlet</option>
              {(outletsQuery.data?.data ?? []).map((outlet) => (
                <option key={outlet.id} value={outlet.id}>
                  {outlet.name}
                </option>
              ))}
            </select>

            <select
              className="h-10 rounded-md border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
              value={form.status}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  status: event.target.value as UserStatus
                }))
              }
            >
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {formError ? (
            <p className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quick-create role — stacks on top of the user modal */}
      <QuickRoleModal
        open={quickRoleOpen}
        onOpenChange={setQuickRoleOpen}
        onCreated={handleRoleCreated}
      />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Operator monitor panel
// ---------------------------------------------------------------------------

const OperatorMonitorPanel = ({
  section
}: {
  section: (typeof sections)[number];
}) => {
  const monitorQuery = useOperatorStatus();
  const data = monitorQuery.data;
  const operators = data?.operators ?? [];

  const columns = useMemo<TableColumn<OperatorMonitorRow>[]>(
    () => [
      {
        header: "Operator",
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate font-medium">{row.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {row.email}
            </p>
          </div>
        )
      },
      { header: "Role", cell: (row) => row.role?.name ?? "-" },
      {
        header: "Outlet",
        cell: (row) =>
          row.outlet
            ? `${row.outlet.code ? `${row.outlet.code} - ` : ""}${row.outlet.name}`
            : "Semua outlet"
      },
      {
        header: "Status Kerja",
        cell: (row) => (
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${
              row.isOnDuty
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground"
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            {row.isOnDuty ? "Bertugas" : "Tidak bertugas"}
          </span>
        )
      },
      {
        header: "Online",
        cell: (row) => (
          <span
            className={`rounded-md px-2 py-1 text-xs font-semibold ${
              row.isOnline
                ? "bg-emerald-500/10 text-emerald-300"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {row.isOnline ? "Online" : "Offline"}
          </span>
        )
      },
      {
        header: "Session",
        cell: (row) => `${row.activeSessionCount} aktif`
      },
      {
        header: "Device",
        cell: (row) =>
          row.currentSession?.deviceName ||
          row.currentSession?.userAgent?.split(" ").slice(0, 3).join(" ") ||
          "-"
      },
      {
        header: "IP",
        cell: (row) => row.currentSession?.ipAddress || "-"
      },
      {
        header: "Last Active",
        cell: (row) =>
          row.lastActiveAt ? formatDate(row.lastActiveAt) : "-"
      }
    ],
    []
  );

  return (
    <div className="space-y-4">
      <SectionHeader
        section={section}
        action={
          <Button
            variant="secondary"
            onClick={() => void monitorQuery.refetch()}
            disabled={monitorQuery.isFetching}
          >
            Refresh
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard label="User Aktif" value={data?.summary.activeUsers ?? 0} />
        <MetricCard label="Online" value={data?.summary.onlineUsers ?? 0} />
        <MetricCard label="Bertugas" value={data?.summary.onDutyUsers ?? 0} />
        <MetricCard
          label="Outlet Terisi"
          value={data?.summary.outletCount ?? 0}
        />
        <MetricCard label="Total User" value={data?.summary.totalUsers ?? 0} />
      </div>
      <DataTable
        data={operators}
        columns={columns}
        getRowKey={(row) => row.id}
        isLoading={monitorQuery.isLoading}
        empty="Belum ada operator untuk dipantau"
      />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Session settings panel
// ---------------------------------------------------------------------------

const SessionSettingsPanel = ({
  section
}: {
  section: (typeof sections)[number];
}) => {
  const sessionsQuery = useActiveSessions();
  const revokeSession = useRevokeSession();
  const toast = useToast();
  const sessions = sessionsQuery.data ?? [];

  const activeCount = sessions.filter(
    (session) =>
      !session.revokedAt && new Date(session.expiresAt) > new Date()
  ).length;

  const columns = useMemo<TableColumn<ActiveSession>[]>(
    () => [
      {
        header: "User",
        cell: (row) => (
          <span className="font-medium">{row.user.name}</span>
        )
      },
      { header: "Role", cell: (row) => row.user.role?.name ?? "-" },
      {
        header: "Outlet",
        cell: (row) => row.user.outlet?.name ?? "Semua outlet"
      },
      {
        header: "Device",
        cell: (row) =>
          row.deviceName ||
          row.userAgent?.split(" ").slice(0, 3).join(" ") ||
          "-"
      },
      { header: "IP", cell: (row) => row.ipAddress || "-" },
      { header: "Last Active", cell: (row) => formatDate(row.lastUsedAt) },
      {
        header: "Status",
        cell: (row) => {
          const active =
            !row.revokedAt && new Date(row.expiresAt) > new Date();
          return (
            <span
              className={`rounded-md px-2 py-1 text-xs font-semibold ${
                active
                  ? "bg-primary/10 text-primary"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {active ? "Aktif" : "Berakhir"}
            </span>
          );
        }
      },
      {
        header: "Aksi",
        headerClassName: "text-right",
        className: "text-right",
        cell: (row) => (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={Boolean(row.revokedAt) || revokeSession.isPending}
            onClick={() => void revoke(row)}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        )
      }
    ],
    [revokeSession.isPending]
  );

  const revoke = async (session: ActiveSession) => {
    if (
      !window.confirm(
        `Paksa logout "${session.user.name}" dari device ini?`
      )
    )
      return;
    await revokeSession.mutateAsync(session.id);
    toast.show({ title: "Session dicabut", type: "success" });
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        section={section}
        action={
          <Button
            variant="secondary"
            onClick={() => void sessionsQuery.refetch()}
            disabled={sessionsQuery.isFetching}
          >
            Refresh
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">Session Aktif</p>
          <p className="mt-2 text-2xl font-bold">{activeCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">Total Session</p>
          <p className="mt-2 text-2xl font-bold">{sessions.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted-foreground">Expired / Revoked</p>
          <p className="mt-2 text-2xl font-bold">
            {sessions.length - activeCount}
          </p>
        </Card>
      </div>
      <DataTable
        data={sessions}
        columns={columns}
        getRowKey={(row) => row.id}
        isLoading={sessionsQuery.isLoading}
        empty="Belum ada session login"
      />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Shared small components
// ---------------------------------------------------------------------------

const MetricCard = ({
  label,
  value
}: {
  label: string;
  value: number;
}) => (
  <Card className="p-5">
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className="mt-2 text-2xl font-bold">{value}</p>
  </Card>
);

const SectionHeader = ({
  section,
  action
}: {
  section: (typeof sections)[number];
  action?: ReactNode;
}) => (
  <Card className="p-5">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-sm text-muted-foreground">{section.label}</p>
        <h2 className="mt-1 text-xl font-bold">{section.description}</h2>
      </div>
      {action}
    </div>
  </Card>
);

const Field = ({
  name,
  value,
  onChange
}: {
  name: string;
  value: string | number | boolean | undefined;
  onChange: (value: string | number | boolean) => void;
}) => {
  if (typeof value === "boolean") {
    return (
      <label className="flex h-10 items-center gap-2 rounded-md border bg-card px-3 text-sm font-medium">
        <input
          type="checkbox"
          checked={value}
          onChange={(event) => onChange(event.target.checked)}
        />
        {fieldLabels[name] ?? name}
      </label>
    );
  }

  return (
    <label
      className={
        name === "address" || name === "description"
          ? "block text-sm font-medium sm:col-span-2"
          : "block text-sm font-medium"
      }
    >
      {fieldLabels[name] ?? name}
      <Input
        className="mt-2"
        required={name === "name" || name === "code" || name === "symbol"}
        type={typeof value === "number" ? "number" : "text"}
        value={value}
        onChange={(event) =>
          onChange(
            typeof value === "number"
              ? Number(event.target.value)
              : event.target.value
          )
        }
      />
    </label>
  );
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const buildMasterColumns = (
  entity: MasterSettingsEntity
): TableColumn<MasterSettingsRow>[] => {
  switch (entity) {
    case "outlets":
      return [
        {
          header: "Kode",
          cell: (row) => ("code" in row ? row.code : "-")
        },
        {
          header: "Outlet",
          cell: (row) => <span className="font-medium">{row.name}</span>
        },
        {
          header: "Telepon",
          cell: (row) => ("phone" in row ? row.phone || "-" : "-")
        },
        {
          header: "Status",
          cell: (row) =>
            "isActive" in row && row.isActive ? "Aktif" : "Nonaktif"
        }
      ];
    case "units":
      return [
        {
          header: "Nama",
          cell: (row) => <span className="font-medium">{row.name}</span>
        },
        {
          header: "Simbol",
          cell: (row) => ("symbol" in row ? row.symbol : "-")
        }
      ];
    case "suppliers":
      return [
        {
          header: "Supplier",
          cell: (row) => <span className="font-medium">{row.name}</span>
        },
        {
          header: "Telepon",
          cell: (row) => ("phone" in row ? row.phone || "-" : "-")
        },
        {
          header: "Email",
          cell: (row) => ("email" in row ? row.email || "-" : "-")
        }
      ];
    case "taxes":
      return [
        {
          header: "Pajak",
          cell: (row) => <span className="font-medium">{row.name}</span>
        },
        {
          header: "Tarif",
          cell: (row) =>
            "rate" in row ? `${Number(row.rate)}%` : "-"
        },
        {
          header: "Status",
          cell: (row) =>
            "isActive" in row && row.isActive ? "Aktif" : "Nonaktif"
        }
      ];
    case "discounts":
      return [
        {
          header: "Diskon",
          cell: (row) => <span className="font-medium">{row.name}</span>
        },
        {
          header: "Kode",
          cell: (row) => ("code" in row ? row.code || "-" : "-")
        },
        {
          header: "Persen",
          cell: (row) =>
            "percentage" in row && row.percentage
              ? `${Number(row.percentage)}%`
              : "-"
        },
        {
          header: "Nominal",
          cell: (row) =>
            "amount" in row && row.amount
              ? formatCurrency(row.amount)
              : "-"
        }
      ];
    case "roles":
      return [
        {
          header: "Role",
          cell: (row) => <span className="font-medium">{row.name}</span>
        },
        {
          header: "Deskripsi",
          cell: (row) =>
            "description" in row ? row.description || "-" : "-"
        },
        {
          header: "Hak Akses",
          cell: (row) => {
            const count =
              "permissions" in row
                ? (row.permissions as unknown[])?.length ?? 0
                : 0;
            return (
              <span className="rounded-md bg-muted px-2 py-1 text-xs font-semibold">
                {count} permission
              </span>
            );
          }
        }
      ];
    default:
      return [
        {
          header: "Nama",
          cell: (row) => <span className="font-medium">{row.name}</span>
        }
      ];
  }
};

const normalizeMasterPayload = (
  entity: MasterSettingsEntity,
  form: SettingsForm
) => {
  const payload = { ...form };

  if (entity === "taxes") payload.rate = Number(payload.rate);
  if (entity === "discounts") {
    payload.percentage = Number(payload.percentage) || undefined;
    payload.amount = Number(payload.amount) || undefined;
    if (!payload.code) payload.code = undefined;
  }

  return payload;
};

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date(value));

const formatPermission = (permission: Permission) => {
  const actionLabels: Record<string, string> = {
    manage: "Kelola",
    read: "Lihat"
  };
  return `${actionLabels[permission.action] ?? permission.action} ${subjectLabels[permission.subject] ?? permission.subject}`;
};

// Moved to module scope so it's shared by formatPermission & RolePermissionModal
const subjectLabels: Record<string, string> = {
  all: "Semua Modul",
  dashboard: "Dashboard",
  products: "Produk",
  inventory: "Inventory",
  transactions: "Transaksi",
  pos: "POS",
  reports: "Laporan",
  settings: "Pengaturan",
  outlets: "Outlet"
};
