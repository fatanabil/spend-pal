"use client";

import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { WalletForm, type WalletFormValues } from "@/components/forms/wallet-form";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  Wallet,
  WalletInput,
  createWallet,
  deleteWallet,
  fetchWallets,
  updateWallet,
} from "@/lib/api";
import { formatCurrency } from "@/lib/format";

export default function WalletsPage() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editing, setEditing] = useState<Wallet | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Wallet | null>(null);
  const { pushToast } = useToast();

  const totalBalance = useMemo(
    () => wallets.reduce((sum, wallet) => sum + wallet.balance, 0),
    [wallets]
  );

  useEffect(() => {
    const loadWallets = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchWallets();
        setWallets(data);
      } catch (err) {
        const apiError = err as ApiError;
        const message = apiError.message ?? "Gagal memuat wallet";
        setError(message);
        pushToast({
          variant: "error",
          title: "Tidak dapat memuat wallet",
          description: message,
        });
      } finally {
        setLoading(false);
      }
    };

    void loadWallets();
  }, []);

  const refreshWallets = async () => {
    setError(null);
    try {
      const data = await fetchWallets();
      setWallets(data);
    } catch (err) {
      const apiError = err as ApiError;
      const message = apiError.message ?? "Gagal memperbarui wallet";
      setError(message);
      pushToast({
        variant: "error",
        title: "Pembaruan wallet gagal",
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

  const openEdit = (wallet: Wallet) => {
    resetDialog();
    setEditing(wallet);
    setDialogOpen(true);
  };

  const handleSubmit = async (values: WalletFormValues) => {
    setSubmitting(true);
    setDialogError(null);

    try {
      const payload: WalletInput = {
        name: values.name,
        balance: Number(values.balance),
      };
      if (editing) {
        await updateWallet(editing.id, payload);
        pushToast({
          variant: "success",
          title: "Wallet diperbarui",
          description: `Wallet "${payload.name}" berhasil diperbarui.`,
        });
      } else {
        await createWallet(payload);
        pushToast({
          variant: "success",
          title: "Wallet ditambahkan",
          description: `Wallet "${payload.name}" berhasil dibuat.`,
        });
      }
      await refreshWallets();
      setDialogOpen(false);
    } catch (err) {
      const apiError = err as ApiError;
      const message = apiError.message ?? "Gagal menyimpan wallet";
      setDialogError(message);
      pushToast({
        variant: "error",
        title: "Gagal menyimpan wallet",
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (wallet: Wallet) => {
    setDeleteTarget(wallet);
  };

  const performDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteWallet(deleteTarget.id);
      await refreshWallets();
      pushToast({
        variant: "success",
        title: "Wallet dihapus",
        description: `Wallet "${deleteTarget.name}" telah dihapus.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      const apiError = err as ApiError;
      const message = apiError.message ?? "Gagal menghapus wallet";
      setError(message);
      pushToast({
        variant: "error",
        title: "Gagal menghapus wallet",
        description: message,
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  const defaultValues = editing
    ? { name: editing.name, balance: editing.balance }
    : undefined;

  return (
    <DashboardShell>
      <section className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-none bg-card shadow-md md:col-span-2">
            <CardHeader>
              <CardTitle className="text-base text-muted-foreground">
                Total Saldo
              </CardTitle>
              <CardDescription>
                Total gabungan dari seluruh wallet aktif Anda.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold text-foreground">
                {formatCurrency(totalBalance)}
              </p>
            </CardContent>
          </Card>
          <Card className="border-none bg-primary/10 text-primary">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">
                Wallet Aktif
              </CardTitle>
              <CardDescription className="text-primary/80">
                Jumlah sumber dana yang tersedia.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">{wallets.length}</p>
            </CardContent>
          </Card>
        </div>

        <PageHeader
          title="Wallet"
          description="Kelola sumber dana dan saldo awal untuk transaksi Anda."
          actions={
            <Dialog open={dialogOpen} onOpenChange={handleDialogChange}>
              <DialogTrigger asChild>
                <Button onClick={openCreate}>
                  <Plus className="mr-2 size-4" /> Tambah Wallet
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>{editing ? "Ubah Wallet" : "Wallet Baru"}</DialogTitle>
                </DialogHeader>
                {dialogError && (
                  <p className="rounded-md border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {dialogError}
                  </p>
                )}
                <WalletForm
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
                <TableHead className="text-right">Saldo</TableHead>
                <TableHead className="w-28 text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 4 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell className="py-4">
                      <Skeleton className="h-4 w-40" />
                    </TableCell>
                    <TableCell>
                      <Skeleton className="ml-auto h-4 w-28" />
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Skeleton className="h-9 w-9 rounded-md" />
                        <Skeleton className="h-9 w-9 rounded-md" />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : wallets.length === 0 ? (
                <TableState colSpan={3} message="Belum ada wallet." />
              ) : (
                wallets.map((wallet) => (
                  <TableRow key={wallet.id}>
                    <TableCell className="font-medium text-foreground">
                      {wallet.name}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(wallet.balance)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="icon-sm"
                          onClick={() => openEdit(wallet)}
                          aria-label="Edit wallet"
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon-sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDelete(wallet)}
                          aria-label="Hapus wallet"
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
              <AlertDialogTitle>Hapus wallet?</AlertDialogTitle>
              <AlertDialogDescription>
                Wallet "{deleteTarget?.name ?? ""}" akan dihapus dari daftar dan saldo tidak lagi diperhitungkan.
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
