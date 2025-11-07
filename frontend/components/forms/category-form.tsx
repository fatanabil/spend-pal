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

const categorySchema = z.object({
  name: z
    .string({ required_error: "Nama kategori wajib diisi" })
    .min(2, "Nama minimal 2 karakter"),
  type: z.enum(["income", "expense"], {
    required_error: "Pilih tipe kategori",
  }),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

type CategoryFormProps = {
  mode: "create" | "edit";
  defaultValues?: CategoryFormValues;
  submitting: boolean;
  onSubmit: (values: CategoryFormValues) => Promise<void> | void;
};

export function CategoryForm({
  mode,
  defaultValues,
  submitting,
  onSubmit,
}: CategoryFormProps) {
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: defaultValues ?? {
      name: "",
      type: "expense",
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
              <FormLabel>Nama Kategori</FormLabel>
              <FormControl>
                <Input placeholder="Contoh: Makan, Gaji" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tipe</FormLabel>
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

        <div className="flex justify-end gap-2 pt-2">
          <Button type="submit" disabled={submitting}>
            {submitting
              ? "Menyimpan..."
              : mode === "create"
              ? "Tambah Kategori"
              : "Simpan Perubahan"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

