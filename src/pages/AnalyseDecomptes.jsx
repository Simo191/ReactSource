import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { useMarche } from "@/components/shared/MarcheContext";
import MarcheSelector from "@/components/shared/MarcheSelector";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import { AlertCircle, TrendingUp, Building2, BarChart2, PieChart } from "lucide-react";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, PieChart as RPieChart, Pie, Cell, ResponsiveContainer
} from "recharts";
import { subYears, isAfter, parseISO } from "date-fns";

const COLORS = ["#1d4ed8","#d97706","#16a34a","#dc2626","#7c3aed","#0891b2","#db2777","#65a30d"];

const PERIODS = [
  { label: "1 an",  value: 1 },
  { label: "3 ans", value: 3 },
  { label: "Tout",  value: null },
];

function KpiCard({ label, value, icon: Icon, color }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center gap-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div>
        <p className="text-xs text-slate-500 mb-0.5">{label}</p>
        <p className="text-lg font-bold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3 py-2 text-xs">
      <p className="font-semibold text-slate-700 mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name} : {formatCurrency(p.value)}
        </p>
      ))}
    </div>
  );
};

export default function AnalyseDecomptes() {
  const { selectedMarcheId: globalId } = useMarche();
  const [selectedMarcheId, setSelectedMarcheId] = useState(globalId || "");
  const [period, setPeriod] = useState(1);

  const { data: decomptes = [], isLoading: ldD } = useQuery({
    queryKey: ["decomptes", selectedMarcheId],
    queryFn: () => base44.entities.DecompteTravaux.filter({ marche_id: selectedMarcheId }),
    enabled: !!selectedMarcheId,
  });

  const { data: releves = [], isLoading: ldR } = useQuery({
    queryKey: ["releves", selectedMarcheId],
    queryFn: () => base44.entities.RelevesTravaux.filter({ marche_id: selectedMarcheId }),
    enabled: !!selectedMarcheId,
  });

  const { data: lignes = [], isLoading: ldL } = useQuery({
    queryKey: ["lignes_decompte", selectedMarcheId],
    queryFn: () => base44.entities.LigneDecompte.filter({ marche_id: selectedMarcheId }),
    enabled: !!selectedMarcheId,
  });

  const loading = ldD || ldR || ldL;

  // ── Filtrage par période ─────────────────────────────────────────────────
  const cutoff = period ? subYears(new Date(), period) : null;

  const filteredDecomptes = useMemo(() =>
    decomptes.filter(d => {
      const date = d.du || d.created_date;
      if (!cutoff || !date) return true;
      return isAfter(parseISO(date), cutoff);
    }), [decomptes, cutoff]);

  const filteredReleves = useMemo(() => {
    const ids = new Set(filteredDecomptes.map(d => d.id));
    return releves.filter(r => {
      if (r.decompte_id && ids.has(r.decompte_id)) return true;
      const date = r.date_releve || r.created_date;
      if (!cutoff || !date) return true;
      return isAfter(parseISO(date), cutoff);
    });
  }, [releves, filteredDecomptes, cutoff]);

  const filteredLignes = useMemo(() => {
    const dIds = new Set(filteredDecomptes.map(d => d.id));
    return lignes.filter(l => dIds.has(l.decompte_id));
  }, [lignes, filteredDecomptes]);

  // ── Évolution mensuelle des décomptes ────────────────────────────────────
  const evolutionMensuelle = useMemo(() => {
    const map = {};
    filteredDecomptes.forEach(d => {
      const raw = d.du || d.created_date;
      if (!raw) return;
      const key = raw.slice(0, 7); // YYYY-MM
      const montant = filteredLignes
        .filter(l => l.decompte_id === d.id)
        .reduce((s, l) => s + (l.montant || 0), 0)
        || d.montant_ht_decompte_retenu || d.montant_releve || 0;
      if (!map[key]) map[key] = { mois: key, décomptes: 0, relevés: 0 };
      map[key].décomptes += montant;
    });
    filteredReleves.forEach(r => {
      const raw = r.date_releve || r.created_date;
      if (!raw) return;
      const key = raw.slice(0, 7);
      const montant = r.montant_travaux_moe || r.montant_travaux_entreprise || 0;
      if (!map[key]) map[key] = { mois: key, décomptes: 0, relevés: 0 };
      map[key].relevés += montant;
    });
    return Object.values(map)
      .sort((a, b) => a.mois.localeCompare(b.mois))
      .map(d => ({
        ...d,
        mois: new Date(d.mois + "-01").toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }),
      }));
  }, [filteredDecomptes, filteredReleves, filteredLignes]);

  // ── Répartition par source ───────────────────────────────────────────────
  const repartitionSource = useMemo(() => {
    const map = {};
    filteredReleves.forEach(r => {
      const src = r.source_rp || "Sans source";
      const montant = r.montant_travaux_moe || r.montant_travaux_entreprise || 0;
      map[src] = (map[src] || 0) + montant;
    });
    // Fallback: utiliser les lignes si les relevés n'ont pas de montants
    if (Object.values(map).every(v => v === 0)) {
      const srcFromLignes = {};
      filteredLignes.forEach(l => {
        const rel = filteredReleves.find(r => r.id === l.releve_id);
        const src = rel?.source_rp || "Sans source";
        srcFromLignes[src] = (srcFromLignes[src] || 0) + (l.montant || 0);
      });
      return Object.entries(srcFromLignes).map(([name, value]) => ({ name, value }));
    }
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredReleves, filteredLignes]);

  // ── KPIs ─────────────────────────────────────────────────────────────────
  const totalDecomptes = filteredLignes.reduce((s, l) => s + (l.montant || 0), 0)
    || filteredDecomptes.reduce((s, d) => s + (d.montant_ht_decompte_retenu || d.montant_releve || 0), 0);
  const nbSources = repartitionSource.length;

  return (
    <div className="flex flex-col h-[calc(100vh-90px)] -m-4 lg:-m-6">
      {/* Barre supérieure */}
      <div className="flex flex-wrap items-center gap-4 px-4 py-2 bg-white border-b border-slate-200 shrink-0">
        <div className="w-72">
          <MarcheSelector value={selectedMarcheId} onChange={v => setSelectedMarcheId(v)} />
        </div>
        <div className="flex items-center gap-1 ml-auto">
          {PERIODS.map(p => (
            <button
              key={p.label}
              onClick={() => setPeriod(p.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                period === p.value
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {!selectedMarcheId ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-400">Sélectionnez un marché pour afficher l'analyse</p>
          </div>
        </div>
      ) : loading ? (
        <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
          Chargement des données…
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard label="Décomptes" value={filteredDecomptes.length} icon={BarChart2} color="bg-slate-800" />
            <KpiCard label="Relevés" value={filteredReleves.length} icon={TrendingUp} color="bg-blue-700" />
            <KpiCard label="Sources" value={nbSources} icon={Building2} color="bg-amber-500" />
            <KpiCard label="Total HT" value={formatCurrency(totalDecomptes)} icon={PieChart} color="bg-green-600" />
          </div>

          {/* Évolution mensuelle */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <h2 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-slate-500" />
              Évolution mensuelle des montants
            </h2>
            {evolutionMensuelle.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-10">Aucune donnée pour la période sélectionnée</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={evolutionMensuelle} margin={{ top: 0, right: 20, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="mois" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v/1000).toFixed(0)}k€`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="décomptes" name="Décomptes" fill="#1e293b" radius={[3,3,0,0]} />
                  <Bar dataKey="relevés" name="Relevés" fill="#d97706" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Cumul mensuel */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
            <h2 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-slate-500" />
              Montants cumulés (décomptes)
            </h2>
            {evolutionMensuelle.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-10">Aucune donnée</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart
                  data={evolutionMensuelle.reduce((acc, d, i) => {
                    const prev = acc[i - 1]?.cumulé || 0;
                    acc.push({ ...d, cumulé: prev + d.décomptes });
                    return acc;
                  }, [])}
                  margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="mois" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v/1000).toFixed(0)}k€`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="cumulé" name="Cumulé décomptes" stroke="#1d4ed8" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Répartition par source */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
              <h2 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-slate-500" />
                Répartition par source (entreprise)
              </h2>
              {repartitionSource.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-10">Aucune donnée</p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <RPieChart>
                    <Pie
                      data={repartitionSource}
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      dataKey="value"
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      labelLine={false}
                    >
                      {repartitionSource.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={v => formatCurrency(v)} />
                  </RPieChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Tableau récapitulatif par source */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
              <h2 className="text-sm font-semibold text-slate-700 mb-4">Détail par source</h2>
              <div className="overflow-hidden rounded-lg border border-slate-100">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-800 text-white">
                      <th className="px-3 py-2 text-left">Source</th>
                      <th className="px-3 py-2 text-right">Montant HT</th>
                      <th className="px-3 py-2 text-right">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {repartitionSource
                      .sort((a, b) => b.value - a.value)
                      .map((s, i) => {
                        const total = repartitionSource.reduce((acc, x) => acc + x.value, 0);
                        const pct = total ? ((s.value / total) * 100).toFixed(1) : "0.0";
                        return (
                          <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                            <td className="px-3 py-2 flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                              {s.name}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-slate-700">{formatCurrency(s.value)}</td>
                            <td className="px-3 py-2 text-right text-slate-500">{pct}%</td>
                          </tr>
                        );
                      })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-amber-50 border-t-2 border-amber-200">
                      <td className="px-3 py-2 font-bold text-amber-800">Total</td>
                      <td className="px-3 py-2 text-right font-bold text-amber-900">
                        {formatCurrency(repartitionSource.reduce((s, x) => s + x.value, 0))}
                      </td>
                      <td className="px-3 py-2 text-right text-slate-500">100%</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}