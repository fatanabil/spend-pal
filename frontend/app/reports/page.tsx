"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { BarChart3, PiggyBank, TrendingDown, TrendingUp } from "lucide-react";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ApiError } from "@/lib/api";
import {
  Category,
  SummaryResponse,
  Transaction,
  fetchCategories,
  fetchSummary,
  fetchTransactions,
} from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { PageHeader } from "@/components/dashboard/page-header";
import { Skeleton } from "@/components/ui/skeleton";

type ExpenseDatum = {
  name: string;
  value: number;
};

const SUMMARY_CARDS = [
  {
    key: "total_income" as const,
    label: "Total Pemasukan",
    description: "Akumulasi pemasukan",
    icon: TrendingUp,
  },
  {
    key: "total_expense" as const,
    label: "Total Pengeluaran",
    description: "Akumulasi pengeluaran",
    icon: TrendingDown,
  },
  {
    key: "balance" as const,
    label: "Saldo Bersih",
    description: "Selisih pemasukan & pengeluaran",
    icon: PiggyBank,
  },
];

const CHART_COLORS = ["#34d399", "#f97316", "#6366f1", "#facc15", "#ec4899", "#0ea5e9"];

export default function ReportsPage() {
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadReports = async () => {
      setLoading(true);
      setError(null);

      try {
        const [summaryData, transactionList, categoryList] = await Promise.all([
          fetchSummary(),
          fetchTransactions(),
          fetchCategories(),
        ]);

        setSummary(summaryData);
        setTransactions(transactionList);
        setCategories(categoryList);
      } catch (err) {
        const apiError = err as ApiError;
        setError(apiError.message ?? "Gagal memuat laporan");
      } finally {
        setLoading(false);
      }
    };

    void loadReports();
  }, []);

  const categoryMap = useMemo(() => {
    return new Map(categories.map((category) => [category.id, category.name]));
  }, [categories]);

  const expenseData: ExpenseDatum[] = useMemo(() => {
    const expenseTransactions = transactions.filter(
      (transaction) => transaction.type === "expense"
    );

    const totals = new Map<number | null, number>();

    expenseTransactions.forEach((transaction) => {
      const key = transaction.categoryId ?? null;
      const prev = totals.get(key) ?? 0;
      totals.set(key, prev + transaction.amount);
    });

    return Array.from(totals.entries())
      .map(([categoryId, total]) => {
        const name = categoryId ? categoryMap.get(categoryId) ?? "Lainnya" : "Tanpa kategori";
        return { name, value: total } satisfies ExpenseDatum;
      })
      .sort((a, b) => b.value - a.value);
  }, [categoryMap, transactions]);

  const hasExpenseData = expenseData.length > 0;

  return (
    <DashboardShell>
      <section className="space-y-8">
        <PageHeader
          title="Laporan Keuangan"
          description="Ringkasan performa keuangan dan distribusi pengeluaran per kategori."
        />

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
                  {loading && !summary ? (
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

        <Card className="border-none bg-card shadow-md">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-muted-foreground">
                <BarChart3 className="size-5 text-primary" /> Distribusi Pengeluaran
              </CardTitle>
              <CardDescription>
                Visualisasi pengeluaran berdasarkan kategori.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-80">
            {loading ? (
              <Skeleton className="h-full w-full" />
            ) : !hasExpenseData ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                <span>Tidak ada pengeluaran untuk ditampilkan.</span>
                <span>Tambahkan transaksi pengeluaran untuk melihat grafik.</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={110}
                    innerRadius={50}
                    paddingAngle={2}
                  >
                    {expenseData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ borderRadius: 12, boxShadow: "0 10px 30px rgba(15, 23, 42, 0.1)" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {hasExpenseData && (
          <Card className="border-none bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-base font-semibold text-muted-foreground">
                Rincian Pengeluaran per Kategori
              </CardTitle>
              <CardDescription>
                Urutan berdasarkan nominal terbesar.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="pb-2">Kategori</th>
                    <th className="pb-2 text-right">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {expenseData.map((item, index) => (
                    <tr key={item.name}>
                      <td className="py-2">
                        <span className="font-medium text-foreground">{item.name}</span>
                      </td>
                      <td className="py-2 text-right font-semibold">
                        {formatCurrency(item.value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}
      </section>
    </DashboardShell>
  );
}
