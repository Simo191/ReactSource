export function formatCurrency(val) {
  if (val === null || val === undefined) return "—";
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
  }).format(val);
}

export function formatPercent(val) {
  if (val === null || val === undefined) return "—";
  return new Intl.NumberFormat("fr-FR", {
    style: "percent",
    minimumFractionDigits: 1,
  }).format(val);
}