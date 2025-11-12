"use client";

import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { TransactionForm, type TransactionFormValues } from "./form";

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
import {
  Category,
  Transaction,
  TransactionInput,
  Wallet,
  createTransaction,
  deleteTransaction,
  fetchCategories,
  fetchTransactions,
  fetchWallets,
  updateTransaction,
} from "@/lib/api";
import type { ApiError } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/format";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const { pushToast } = useToast();

  const categoryMap = useMemo(() => {
    return new Map(categories.map((category) => [category.id, category]));
  }, [categories]);

  const walletMap = useMemo(() => {
    return new Map(wallets.map((wallet) => [wallet.id, wallet]));
  }, [wallets]);

  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      setError(null);

      try {
        const [transactionList, categoryList, walletList] = await Promise.all([
          fetchTransactions(),
          fetchCategories(),
          fetchWallets(),
        ]);

        setTransactions(transactionList);
        setCategories(categoryList);
        setWallets(walletList);
      } catch (err) {
        const apiError = err as ApiError;
        const message = apiError.message ?? "Gagal memuat transaksi";
        setError(message);
        pushToast({
          variant: "error",
          title: "Tidak dapat memuat transaksi",
          description: message,
        });
      } finally {
        setLoading(false);
      }
    };

    void loadInitialData();
  }, []);

  const resetDialog = () => {
    setEditing(null);
    setDialogError(null);
    setSubmitting(false);
  };

  const handleDialogOpenChange = (open: boolean) => {
    if (!open) {
      resetDialog();
    }
    setDialogOpen(open);
  };

  const openCreateDialog = () => {
    resetDialog();
    setDialogOpen(true);
  };

  const openEditDialog = (transaction: Transaction) => {
    resetDialog();
    setEditing(transaction);
    setDialogOpen(true);
  };

  const refreshData = async () => {
    setError(null);
    try {
      const [transactionList, walletList] = await Promise.all([
        fetchTransactions(),
        fetchWallets(),
      ]);
      setTransactions(transactionList);
      setWallets(walletList);
    } catch (err) {
      const apiError = err as ApiError;
      const message = apiError.message ?? "Gagal memperbarui data";
      setError(message);
      pushToast({
        variant: "error",
        title: "Pembaruan gagal",
        description: message,
      });
    }
  };

  const handleSubmit = async (values: TransactionFormValues) => {
    setSubmitting(true);
    setDialogError(null);

    const payload: TransactionInput = {
      categoryId: values.categoryId ?? null,
      walletId: values.walletId ?? null,
      amount: Number(values.amount),
      note: values.note,
      type: values.type,
      date: values.date,
    };

    try {
      if (editing) {
        await updateTransaction(editing.id, payload);
        pushToast({
          variant: "success",
          title: "Transaksi diperbarui",
          description: "Perubahan transaksi berhasil disimpan.",
        });
      } else {
        await createTransaction(payload);
        pushToast({
          variant: "success",
          title: "Transaksi ditambahkan",
          description: "Transaksi baru berhasil dicatat.",
        });
      }
      await refreshData();
      setDialogOpen(false);
    } catch (err) {
      const apiError = err as ApiError;
      const message = apiError.message ?? "Gagal menyimpan transaksi";
      setDialogError(message);
      pushToast({
        variant: "error",
        title: "Gagal menyimpan transaksi",
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (transaction: Transaction) => {
    setDeleteTarget(transaction);
  };

  const performDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteTransaction(deleteTarget.id);
      await refreshData();
      pushToast({
        variant: "success",
        title: "Transaksi dihapus",
        description: "Transaksi telah dihapus dari daftar.",
      });
      setDeleteTarget(null);
    } catch (err) {
      const apiError = err as ApiError;
      const message = apiError.message ?? "Gagal menghapus transaksi";
      setError(message);
      pushToast({
        variant: "error",
        title: "Gagal menghapus transaksi",
        description: message,
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  const dialogDefaultValues: TransactionFormValues | undefined = editing
    ? {
        walletId: editing.walletId,
        categoryId: editing.categoryId,
        amount: editing.amount,
        note: editing.note,
        type: editing.type,
        date: editing.date.slice(0, 10),
      }
    : undefined;

  const canCreate = wallets.length > 0;

  return (
    <DashboardShell>
      <section className="space-y-6">
        <PageHeader
          title="Daftar Transaksi"
          description="Kelola pemasukan dan pengeluaran Anda dari satu tempat."
          actions={
            <Dialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
              <DialogTrigger asChild>
                <Button onClick={openCreateDialog} disabled={!canCreate}>
                  <Plus className="mr-2 size-4" /> Tambah Transaksi
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle>
                    {editing ? "Ubah Transaksi" : "Transaksi Baru"}
                  </DialogTitle>
                </DialogHeader>
                {dialogError && (
                  <p className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {dialogError}
                  </p>
                )}
                <TransactionForm
                  mode={editing ? "edit" : "create"}
                  categories={categories}
                  wallets={wallets}
                  defaultValues={dialogDefaultValues}
                  submitting={submitting}
                  onSubmit={handleSubmit}
                />
              </DialogContent>
            </Dialog>
          }
        />
        {!canCreate && (
          <p className="text-sm text-amber-600">
            Tambahkan wallet terlebih dahulu sebelum membuat transaksi.
          </p>
        )}

        {error && (
          <p className="rounded-md border border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tanggal</TableHead>
                <TableHead>Catatan</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Wallet</TableHead>
                <TableHead className="text-right">Nominal</TableHead>
                <TableHead className="w-28 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell className="py-4">
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="mb-2 h-4 w-40" />
                      <Skeleton className="h-3 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="h-4 w-24" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="ml-auto h-4 w-20" />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Skeleton className="h-9 w-9 rounded-md" />
                        <Skeleton className="h-9 w-9 rounded-md" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : transactions.length === 0 ? (
                <TableState colSpan={6} message="Belum ada transaksi." />
              ) : (
                transactions.map((transaction) => {
                  const category = transaction.categoryId
                    ? categoryMap.get(transaction.categoryId)
                    : null;
                  const wallet = walletMap.get(transaction.walletId);
                  const isExpense = transaction.type === "expense";

                  return (
                    <TableRow key={transaction.id}>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(transaction.date)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium text-foreground">
                            {transaction.note || "(Tanpa catatan)"}
                          </span>
                          <span className="text-xs uppercase tracking-wide text-muted-foreground">
                            {transaction.type === "income"
                              ? "Pemasukan"
                              : "Pengeluaran"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {category ? category.name : "-"}
                      </TableCell>
                      <TableCell>{wallet ? wallet.name : "-"}</TableCell>
                      <TableCell className={isExpense ? "text-right text-destructive" : "text-right text-emerald-600"}>
                        {isExpense ? "-" : "+"}
                        {formatCurrency(transaction.amount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="icon-sm"
                            onClick={() => openEditDialog(transaction)}
                            aria-label="Edit transaksi"
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon-sm"
                            className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(transaction)}
                            aria-label="Hapus transaksi"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open: boolean) => {
          if (!open) {
            setDeleteTarget(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus transaksi?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menghapus transaksi {deleteTarget?.note ? `"${deleteTarget?.note}"` : "yang dipilih"}
              secara permanen dan menyesuaikan saldo wallet terkait.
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
    </DashboardShell>
  );
}

