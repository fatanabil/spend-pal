"use client";

import { useEffect, useState } from "react";
import { PiggyBank, TrendingDown, TrendingUp } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ApiError } from "@/lib/api";
import { fetchSummary, type SummaryResponse } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";

const SUMMARY_CARDS = [
  {
    key: "total_income" as const,
    label: "Total Pemasukan",
    icon: TrendingUp,
    description: "Akumulasi pemasukan bulan ini",
  },
  {
    key: "total_expense" as const,
    label: "Total Pengeluaran",
    icon: TrendingDown,
    description: "Akumulasi pengeluaran bulan ini",
  },
  {
    key: "balance" as const,
    label: "Sisa Saldo",
    icon: PiggyBank,
    description: "Saldo terkini di seluruh wallet",
  },
];

export default function DashboardPage() {
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSummary = async () => {
      setLoading(true);
      setError(null);

      try {
        const result = await fetchSummary();
        setSummary(result);
      } catch (err) {
        const apiError = err as ApiError;
        setError(apiError.message ?? "Gagal memuat ringkasan keuangan");
      } finally {
        setLoading(false);
      }
    };

    void loadSummary();
  }, []);

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-foreground">
          Ringkasan Keuangan
        </h2>
        <p className="text-sm text-muted-foreground">
          Pantau pemasukan, pengeluaran, dan saldo terkini Anda.
        </p>
      </div>

      {error && (
        <p className="rounded-md border border-destructive/20 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {SUMMARY_CARDS.map((card) => {
          const Icon = card.icon;
          const value = summary?.[card.key] ?? 0;

          return (
            <Card key={card.key} className="border-none bg-card shadow-md">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold text-muted-foreground">
                    {card.label}
                  </CardTitle>
                  <CardDescription>{card.description}</CardDescription>
                </div>
                <div className="rounded-full bg-primary/10 p-3 text-primary">
                  <Icon className="size-5" />
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-7 w-32" />
                ) : (
                  <p className="text-2xl font-semibold text-foreground">
                    {formatCurrency(value)}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

