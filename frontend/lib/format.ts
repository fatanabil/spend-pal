const currencyFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
});

export function formatCurrency(value: number) {
  if (Number.isNaN(value)) return "Rp0";
  return currencyFormatter.format(value);
}

export function formatDate(date: string | Date) {
  const instance = typeof date === "string" ? new Date(date) : date;
  return instance.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

