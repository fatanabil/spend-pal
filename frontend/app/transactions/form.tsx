"use client";

import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const numberFormatter = new Intl.NumberFormat("id-ID");

function formatAmountDisplay(value: number | null | undefined) {
  if (!value) return "";
  return numberFormatter.format(value);
}

function parseAmountInput(value: string) {
  const digits = value.replace(/[^0-9]/g, "");
  return digits ? Number(digits) : 0;
}

const transactionSchema = z.object({
  walletId: z.coerce.number({ invalid_type_error: "Pilih wallet" }),
  categoryId: z.number().nullable().optional(),
  amount: z.coerce
    .number({ invalid_type_error: "Nominal wajib diisi" })
    .gt(0, "Nominal harus lebih dari 0"),
  note: z.string().optional().default(""),
  type: z.enum(["income", "expense"], {
    required_error: "Tipe transaksi wajib diisi",
  }),
  date: z
    .string({ required_error: "Tanggal wajib diisi" })
    .refine((value) => Boolean(value), "Tanggal wajib diisi"),
});

export type TransactionFormValues = z.infer<typeof transactionSchema> & {
  categoryId: number | null;
};

export type TransactionFormProps = {
  mode: "create" | "edit";
  categories: Array<{
    id: number;
    name: string;
    type: "income" | "expense";
  }>;
  wallets: Array<{
    id: number;
    name: string;
  }>;
  defaultValues?: Partial<TransactionFormValues>;
  submitting: boolean;
  onSubmit: (values: TransactionFormValues) => Promise<void> | void;
};

export function TransactionForm({
  mode,
  categories,
  wallets,
  defaultValues,
  submitting,
  onSubmit,
}: TransactionFormProps) {
  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      walletId: defaultValues?.walletId ?? (wallets[0]?.id ?? 0),
      categoryId: defaultValues?.categoryId ?? null,
      amount: defaultValues?.amount ?? 0,
      note: defaultValues?.note ?? "",
      type: defaultValues?.type ?? "expense",
      date:
        defaultValues?.date ??
        new Date().toISOString().slice(0, 10),
    },
  });

  useEffect(() => {
    if (!defaultValues) return;
    form.reset({
      walletId: defaultValues.walletId ?? (wallets[0]?.id ?? 0),
      categoryId: defaultValues.categoryId ?? null,
      amount: defaultValues.amount ?? 0,
      note: defaultValues.note ?? "",
      type: defaultValues.type ?? "expense",
      date:
        defaultValues.date ?? new Date().toISOString().slice(0, 10),
    });
  }, [defaultValues, form, wallets]);

  const selectedType = form.watch("type");

  const filteredCategories = useMemo(
    () =>
      categories.filter((category) =>
        selectedType ? category.type === selectedType : true
      ),
    [categories, selectedType]
  );

  const handleSubmit = (values: TransactionFormValues) => {
    const payload: TransactionFormValues = {
      ...values,
      categoryId: values.categoryId ?? null,
    };
    onSubmit(payload);
  };

  return (
    <Form {...form}>
      <form className="space-y-4" onSubmit={form.handleSubmit(handleSubmit)}>
        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tipe Transaksi</FormLabel>
              <FormControl>
                <div className="flex gap-2">
                  {(
                    [
                      { label: "Pemasukan", value: "income" },
                      { label: "Pengeluaran", value: "expense" },
                    ] as const
                  ).map((option) => (
                    <Button
                      key={option.value}
                      type="button"
                      variant={
                        field.value === option.value ? "default" : "outline"
                      }
                      className="flex-1"
                      onClick={() => field.onChange(option.value)}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="walletId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Wallet</FormLabel>
              <FormControl>
                <select
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  value={field.value}
                  onChange={(event) => field.onChange(Number(event.target.value))}
                >
                  {wallets.map((wallet) => (
                    <option key={wallet.id} value={wallet.id}>
                      {wallet.name}
                    </option>
                  ))}
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Kategori</FormLabel>
              <FormControl>
                <select
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  value={field.value ?? ""}
                  onChange={(event) =>
                    field.onChange(
                      event.target.value ? Number(event.target.value) : null
                    )
                  }
                >
                  <option value="">Tanpa kategori</option>
                  {filteredCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nominal</FormLabel>
              <FormControl>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                    Rp
                  </span>
                  <Input
                    inputMode="numeric"
                    className="pl-10"
                    placeholder="0"
                    value={formatAmountDisplay(field.value)}
                    onChange={(event) => {
                      const numeric = parseAmountInput(event.target.value);
                      field.onChange(numeric);
                    }}
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tanggal</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="note"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Catatan</FormLabel>
              <FormControl>
                <Input placeholder="Catatan (opsional)" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" disabled={submitting}>
            {submitting
              ? "Menyimpan..."
              : mode === "create"
              ? "Tambah Transaksi"
              : "Simpan Perubahan"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

