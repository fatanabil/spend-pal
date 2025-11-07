"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { CategoryForm, type CategoryFormValues } from "@/components/forms/category-form";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TableState } from "@/components/table/table-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { ApiError } from "@/lib/api";
import {
  Category,
  CategoryInput,
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from "@/lib/api";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const { pushToast } = useToast();

  useEffect(() => {
    const loadCategories = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchCategories();
        setCategories(data);
      } catch (err) {
        const apiError = err as ApiError;
        const message = apiError.message ?? "Gagal memuat kategori";
        setError(message);
        pushToast({
          variant: "error",
          title: "Tidak dapat memuat kategori",
          description: message,
        });
      } finally {
        setLoading(false);
      }
    };

    void loadCategories();
  }, []);

  const refreshCategories = async () => {
    setError(null);
    try {
      const data = await fetchCategories();
      setCategories(data);
    } catch (err) {
      const apiError = err as ApiError;
      const message = apiError.message ?? "Gagal memperbarui kategori";
      setError(message);
      pushToast({
        variant: "error",
        title: "Pembaruan kategori gagal",
        description: message,
      });
    }
  };

  const resetDialog = () => {
    setDialogError(null);
    setSubmitting(false);
    setEditing(null);
  };

  const handleDialogChange = (open: boolean) => {
    if (!open) {
      resetDialog();
    }
    setDialogOpen(open);
  };

  const openCreate = () => {
    resetDialog();
    setDialogOpen(true);
  };

  const openEdit = (category: Category) => {
    resetDialog();
    setEditing(category);
    setDialogOpen(true);
  };

  const handleSubmit = async (values: CategoryFormValues) => {
    setSubmitting(true);
    setDialogError(null);

    try {
      const payload: CategoryInput = {
        name: values.name,
        type: values.type,
      };
      if (editing) {
        await updateCategory(editing.id, payload);
        pushToast({
          variant: "success",
          title: "Kategori diperbarui",
          description: `Kategori "${payload.name}" berhasil diperbarui.`,
        });
      } else {
        await createCategory(payload);
        pushToast({
          variant: "success",
          title: "Kategori ditambahkan",
          description: `Kategori "${payload.name}" berhasil dibuat.`,
        });
      }
      await refreshCategories();
      setDialogOpen(false);
    } catch (err) {
      const apiError = err as ApiError;
      const message = apiError.message ?? "Gagal menyimpan kategori";
      setDialogError(message);
      pushToast({
        variant: "error",
        title: "Gagal menyimpan kategori",
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (category: Category) => {
    setDeleteTarget(category);
  };

  const performDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteCategory(deleteTarget.id);
      await refreshCategories();
      pushToast({
        variant: "success",
        title: "Kategori dihapus",
        description: `Kategori "${deleteTarget.name}" telah dihapus.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      const apiError = err as ApiError;
      const message = apiError.message ?? "Gagal menghapus kategori";
      setError(message);
      pushToast({
        variant: "error",
        title: "Gagal menghapus kategori",
        description: message,
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  const defaultValues = editing
    ? { name: editing.name, type: editing.type }
    : undefined;

  return (
    <DashboardShell>
      <section className="space-y-6">
        <PageHeader
          title="Kategori"
          description="Kelompokkan transaksi dengan kategori pemasukan dan pengeluaran."
          actions={
            <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
              <DialogTrigger asChild>
                <Button onClick={openCreate}>
                  <Plus className="mr-2 size-4" /> Tambah Kategori
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>
                    {editing ? "Ubah Kategori" : "Kategori Baru"}
                  </DialogTitle>
                </DialogHeader>
                {dialogError && (
                  <p className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {dialogError}
                  </p>
                )}
                <CategoryForm
                  mode={editing ? "edit" : "create"}
                  defaultValues={defaultValues}
                  submitting={submitting}
                  onSubmit={handleSubmit}
                />
              </DialogContent>
            </Dialog>
          }
        />

        {error && (
          <p className="rounded-md border border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Tipe</TableHead>
                <TableHead className="w-28 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell className="py-4">
                      <Skeleton className="h-4 w-36" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Skeleton className="h-9 w-9 rounded-md" />
                        <Skeleton className="h-9 w-9 rounded-md" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : categories.length === 0 ? (
                <TableState colSpan={3} message="Belum ada kategori." />
              ) : (
                categories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell className="font-medium text-foreground">
                      {category.name}
                    </TableCell>
                    <TableCell>
                      <span
                        className={
                          category.type === "income"
                            ? "inline-flex items-center rounded-full bg-emerald-100 px-2 py-1 text-xs font-medium text-emerald-700"
                            : "inline-flex items-center rounded-full bg-rose-100 px-2 py-1 text-xs font-medium text-rose-700"
                        }
                      >
                        {category.type === "income" ? "Pemasukan" : "Pengeluaran"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="icon-sm"
                          onClick={() => openEdit(category)}
                          aria-label="Edit kategori"
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon-sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(category)}
                          aria-label="Hapus kategori"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <AlertDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open: boolean) => {
            if (!open) setDeleteTarget(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus kategori?</AlertDialogTitle>
              <AlertDialogDescription>
                Kategori "{deleteTarget?.name ?? ""}" akan dihapus. Transaksi yang sudah ada akan kehilangan penandaan kategori ini.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction
                onClick={performDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Hapus
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    </DashboardShell>
  );
}
