"use client";

import { useEffect } from "react";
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

const walletSchema = z.object({
  name: z
    .string({ required_error: "Nama wallet wajib diisi" })
    .min(2, "Nama minimal 2 karakter"),
  balance: z.coerce.number({ invalid_type_error: "Saldo awal wajib angka" }),
});

export type WalletFormValues = z.infer<typeof walletSchema>;

type WalletFormProps = {
  mode: "create" | "edit";
  defaultValues?: WalletFormValues;
  submitting: boolean;
  onSubmit: (values: WalletFormValues) => Promise<void> | void;
};

export function WalletForm({
  mode,
  defaultValues,
  submitting,
  onSubmit,
}: WalletFormProps) {
  const form = useForm<WalletFormValues>({
    resolver: zodResolver(walletSchema),
    defaultValues: defaultValues ?? {
      name: "",
      balance: 0,
    },
  });

  useEffect(() => {
    if (defaultValues) {
      form.reset(defaultValues);
    }
  }, [defaultValues, form]);

  return (
    <Form {...form}>
      <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nama Wallet</FormLabel>
              <FormControl>
                <Input placeholder="Contoh: BCA, Tunai" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="balance"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Saldo Awal</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  step="1000"
                  placeholder="0"
                  {...field}
                  onChange={(event) => field.onChange(event.target.value)}
                />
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
              ? "Tambah Wallet"
              : "Simpan Perubahan"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

