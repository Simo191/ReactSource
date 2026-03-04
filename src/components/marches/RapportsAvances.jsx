import { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Download, FileText, Filter, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/components/shared/FormatCurrency";

const STATUTS = ["Tous", "En préparation", "En cours", "Notifié", "Accepté", "Clôturé"];

function exportCSV(rows) {
  const headers = ["Objet du Marché", "Titulaire", "Statut", "Masse Initiale (€)", "Budget Comptes (€)", "Engagements (€)", "Solde (€)", "Date Notification"];
  const lines = rows.map(r => [
    `"${r.objet_marche || ""}"`,
    `"${r.titulaire || ""}"`,
    `"${r.statut || ""}"`,
    r.masseTotal.toFixed(2),
    r.budget.toFixed(2),
    r.engage.toFixed(2),
    r.solde.toFixed(2),
    r.date_notification || ""
  ].join(";"));
  const csv = [headers.join(";"), ...lines].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "rapport_marches.csv"; a.click();
  URL.revokeObjectURL(url);
}

function exportPDF(rows) {
  const win = window.open("", "_blank");
  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Rapport Marchés</title>
<style>
  body { font-family: Arial, sans-serif; font-size: 11px; padding: 20px; color: #1e293b; }
  h1 { font-size: 16px; color: #1e293b; margin-bottom: 4px; }
  p { color: #64748b; margin: 0 0 16px; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #1e293b; color: white; padding: 8px 10px; text-align: left; font-size: 10px; }
  td { padding: 7px 10px; border-bottom: 1px solid #e2e8f0; font-size: 10px; }
  tr:nth-child(even) td { background: #f8fafc; }
  .num { text-align: right; }
  .pos { color: #16a34a; font-weight: 600; }
  .neg { color: #dc2626; font-weight: 600; }
</style></head>
<body>
<h1>Rapport Marchés – Budgets & Engagements</h1>
<p>Généré le ${new Date().toLocaleDateString("fr-FR")}</p>
<table>
<thead><tr>
  <th>Objet du Marché</th><th>Titulaire</th><th>Statut</th>
  <th class="num">Masse Initiale</th><th class="num">Budget</th><th class="num">Engagements</th><th class="num">Solde</th>
</tr></thead>
<tbody>
${rows.map(r => `<tr>
  <td>${r.objet_marche || ""}</td>
  <td>${r.titulaire || ""}</td>
  <td>${r.statut || ""}</td>
  <td class="num">${r.masseTotal.toLocaleString("fr-FR", {style:"currency",currency:"EUR"})}</td>
  <td class="num">${r.budget.toLocaleString("fr-FR", {style:"currency",currency:"EUR"})}</td>
  <td class="num">${r.engage.toLocaleString("fr-FR", {style:"currency",currency:"EUR"})}</td>
  <td class="num ${r.solde >= 0 ? "pos" : "neg"}">${r.solde.toLocaleString("fr-FR", {style:"currency",currency:"EUR"})}</td>
</tr>`).join("")}
</tbody></table>
</body></html>`;
  win.document.write(html);
  win.document.close();
  win.print();
}

export default function RapportsAvances({ marches }) {
  const [filterStatut, setFilterStatut] = useState("Tous");
  const [filterDateMin, setFilterDateMin] = useState("");
  const [filterDateMax, setFilterDateMax] = useState("");
  const [filterSearch, setFilterSearch] = useState("");

  const { data: masseData = [] } = useQuery({ queryKey: ["masseInitiale"], queryFn: () => base44.entities.MasseInitiale.list() });
  const { data: comptesData = [] } = useQuery({ queryKey: ["comptes"], queryFn: () => base44.entities.CompteImputation.list() });

  // Build lookup maps
  const masseByMarche = useMemo(() => {
    const map = {};
    masseData.forEach(m => { map[m.marche_id] = (map[m.marche_id] || 0) + (m.montant_ht || 0); });
    return map;
  }, [masseData]);

  const budgetByMarche = useMemo(() => {
    const map = {};
    comptesData.forEach(c => { map[c.marche_id] = (map[c.marche_id] || 0) + (c.montant_budget || 0); });
    return map;
  }, [comptesData]);

  const engageByMarche = useMemo(() => {
    const map = {};
    comptesData.forEach(c => { map[c.marche_id] = (map[c.marche_id] || 0) + (c.montant_engage || 0); });
    return map;
  }, [comptesData]);

  const rows = useMemo(() => {
    return marches.map(m => ({
      ...m,
      masseTotal: masseByMarche[m.id] || 0,
      budget: budgetByMarche[m.id] || 0,
      engage: engageByMarche[m.id] || 0,
      solde: (budgetByMarche[m.id] || 0) - (engageByMarche[m.id] || 0),
    }));
  }, [marches, masseByMarche, budgetByMarche, engageByMarche]);

  const filtered = useMemo(() => {
    return rows.filter(r => {
      if (filterStatut !== "Tous" && r.statut !== filterStatut) return false;
      if (filterDateMin && r.date_notification && r.date_notification < filterDateMin) return false;
      if (filterDateMax && r.date_notification && r.date_notification > filterDateMax) return false;
      if (filterSearch) {
        const q = filterSearch.toLowerCase();
        if (![r.objet_marche, r.titulaire, r.cps_numero].some(v => (v||"").toLowerCase().includes(q))) return false;
      }
      return true;
    });
  }, [rows, filterStatut, filterDateMin, filterDateMax, filterSearch]);

  const totals = useMemo(() => ({
    masseTotal: filtered.reduce((s, r) => s + r.masseTotal, 0),
    budget: filtered.reduce((s, r) => s + r.budget, 0),
    engage: filtered.reduce((s, r) => s + r.engage, 0),
    solde: filtered.reduce((s, r) => s + r.solde, 0),
  }), [filtered]);

  const statutColor = s => ({
    "Clôturé": "bg-green-100 text-green-700",
    "En cours": "bg-blue-100 text-blue-700",
    "Notifié": "bg-amber-100 text-amber-700",
    "Accepté": "bg-purple-100 text-purple-700",
  }[s] || "bg-slate-100 text-slate-600");

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Filter className="w-4 h-4 text-amber-500" /> Filtres
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <Label className="text-xs text-slate-500 mb-1 block">Recherche</Label>
              <Input placeholder="Objet, titulaire…" value={filterSearch} onChange={e => setFilterSearch(e.target.value)} className="h-8 text-sm" />
            </div>
            <div>
              <Label className="text-xs text-slate-500 mb-1 block">Statut</Label>
              <Select value={filterStatut} onValueChange={setFilterStatut}>
                <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUTS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs text-slate-500 mb-1 block">Notif. du</Label>
              <Input type="date" value={filterDateMin} onChange={e => setFilterDateMin(e.target.value)} className="h-8 text-sm" />
            </div>
            <div>
              <Label className="text-xs text-slate-500 mb-1 block">Notif. au</Label>
              <Input type="date" value={filterDateMax} onChange={e => setFilterDateMax(e.target.value)} className="h-8 text-sm" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPIs synthèse */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Masse Initiale", value: totals.masseTotal, color: "text-slate-800" },
          { label: "Budget Comptes", value: totals.budget, color: "text-blue-700" },
          { label: "Engagements", value: totals.engage, color: "text-amber-600" },
          { label: "Solde Disponible", value: totals.solde, color: totals.solde >= 0 ? "text-green-600" : "text-red-600" },
        ].map(({ label, value, color }) => (
          <Card key={label}>
            <CardContent className="pt-4 pb-3">
              <div className="text-xs text-slate-500 mb-1">{label}</div>
              <div className={`text-lg font-bold ${color}`}>{formatCurrency(value)}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Export buttons */}
      <div className="flex justify-between items-center">
        <span className="text-sm text-slate-500">{filtered.length} marché(s) affiché(s)</span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => exportCSV(filtered)}>
            <Download className="w-4 h-4 mr-1.5" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => exportPDF(filtered)}>
            <FileText className="w-4 h-4 mr-1.5" /> PDF
          </Button>
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600">Marché</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600">Titulaire</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-600">Statut</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-600">Masse Init.</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-600">Budget</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-600">Engagements</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-600">Solde</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan={7} className="text-center py-10 text-slate-400">Aucun marché ne correspond aux filtres</td></tr>
                )}
                {filtered.map(r => (
                  <tr key={r.id} className="border-b hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-800 max-w-[200px] truncate">{r.objet_marche}</td>
                    <td className="px-4 py-3 text-slate-600 max-w-[150px] truncate">{r.titulaire}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statutColor(r.statut)}`}>{r.statut || "—"}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700">{formatCurrency(r.masseTotal)}</td>
                    <td className="px-4 py-3 text-right font-mono text-blue-700">{formatCurrency(r.budget)}</td>
                    <td className="px-4 py-3 text-right font-mono text-amber-600">{formatCurrency(r.engage)}</td>
                    <td className={`px-4 py-3 text-right font-mono font-semibold ${r.solde >= 0 ? "text-green-600" : "text-red-600"}`}>
                      {formatCurrency(r.solde)}
                    </td>
                  </tr>
                ))}
              </tbody>
              {filtered.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-100 border-t-2 border-slate-300 font-semibold">
                    <td colSpan={3} className="px-4 py-3 text-xs text-slate-600 uppercase tracking-wide">Total ({filtered.length})</td>
                    <td className="px-4 py-3 text-right font-mono text-slate-800">{formatCurrency(totals.masseTotal)}</td>
                    <td className="px-4 py-3 text-right font-mono text-blue-700">{formatCurrency(totals.budget)}</td>
                    <td className="px-4 py-3 text-right font-mono text-amber-600">{formatCurrency(totals.engage)}</td>
                    <td className={`px-4 py-3 text-right font-mono ${totals.solde >= 0 ? "text-green-600" : "text-red-600"}`}>{formatCurrency(totals.solde)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}