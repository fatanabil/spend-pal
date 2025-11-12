"use client";

import { useEffect, useMemo } from "react";
import { useForm, type Resolver } from "react-hook-form";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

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
  walletId: z.coerce.number().int(),
  categoryId: z
    .union([z.coerce.number().int(), z.literal(null)])
    .optional(),
  amount: z.coerce.number().gt(0, "Nominal harus lebih dari 0"),
  note: z.string().optional().default(""),
  type: z.enum(["income", "expense"]),
  date: z.string().min(1, "Tanggal wajib diisi"),
});

export type TransactionFormValues = z.infer<typeof transactionSchema>;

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
    resolver: zodResolver(transactionSchema) as Resolver<TransactionFormValues>,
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
              <Select
                value={field.value !== undefined ? String(field.value) : ""}
                onValueChange={(value) => field.onChange(Number(value))}
              >
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Pilih wallet" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {wallets.map((wallet) => (
                    <SelectItem key={wallet.id} value={String(wallet.id)}>
                      {wallet.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
              <Select
                value={
                  field.value === null || field.value === undefined
                    ? "none"
                    : String(field.value)
                }
                onValueChange={(value) =>
                  field.onChange(value === "none" ? null : Number(value))
                }
              >
                <FormControl>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Tanpa kategori" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="none">Tanpa kategori</SelectItem>
                  {filteredCategories.map((category) => (
                    <SelectItem key={category.id} value={String(category.id)}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
            <FormItem className="flex flex-col">
              <FormLabel>Tanggal</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !field.value && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 size-4" />
                      {field.value
                        ? new Date(field.value).toLocaleDateString("id-ID", {
                            day: "2-digit",
                            month: "long",
                            year: "numeric",
                          })
                        : "Pilih tanggal"}
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value ? new Date(field.value) : undefined}
                    onSelect={(date) => {
                      field.onChange(date ? format(date, "yyyy-MM-dd") : "");
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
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

