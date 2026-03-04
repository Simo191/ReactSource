import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import {
  Building2, Clock, CreditCard, AlertTriangle, Shield, TrendingUp,
  Plus, ArrowRight, Target, Users, BarChart3, PieChart as PieChartIcon, Receipt
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import {
  BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from "recharts";
import WidgetConfig, { useWidgetConfig } from "@/components/dashboard/WidgetConfig";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

function KpiCard({ icon: Icon, label, value, sub, color = "slate" }) {
  const colors = {
    slate: "text-slate-900", blue: "text-blue-600", amber: "text-amber-600",
    green: "text-green-600", red: "text-red-600", purple: "text-purple-600",
  };
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
          <Icon className="w-4 h-4" /> {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className={`text-xl font-bold ${colors[color]}`}>{value}</div>
        {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { widgets, toggle } = useWidgetConfig();
  const [marches, setMarches] = useState([]);
  const [stats, setStats] = useState({ acomptes: 0, penalites: 0, reserves: 0 });
  const [loading, setLoading] = useState(true);
  const [masseInitiales, setMasseInitiales] = useState([]);
  const [prixP0, setPrixP0] = useState([]);
  const [prixP2, setPrixP2] = useState([]);
  const [totalP3, setTotalP3] = useState(0);
  const [decomptes, setDecomptes] = useState([]);
  const [comptes, setComptes] = useState([]);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    const [m, ac, del, pen, res, masse, p0, p2, dc, cp] = await Promise.all([
      base44.entities.Marche.list(),
      base44.entities.Acompte.list(),
      base44.entities.Delai.list(),
      base44.entities.PenaliteAutre.list(),
      base44.entities.Reserve.list(),
      base44.entities.MasseInitiale.list(),
      base44.entities.PrixP0.list(),
      base44.entities.PrixP2.list(),
      base44.entities.DecompteTravaux.list("-created_date"),
      base44.entities.CompteImputation.list(),
    ]);

    setMarches(m);
    setMasseInitiales(masse);
    setPrixP0(p0);
    setPrixP2(p2);
    setDecomptes(dc);
    setComptes(cp);

    const penDelais = del.reduce((s, d) => s + (d.montant_total_penalite || 0), 0);
    const penAutres = pen.reduce((s, p) => s + (p.penalite_applicable || 0), 0);

    let tr = [], pr = [], ae = [];
    try {
      [tr, pr, ae] = await Promise.all([
        base44.entities.TravauxRealise.list().catch(() => []),
        base44.entities.PeriodeRevision.list().catch(() => []),
        base44.entities.AutreElement.list().catch(() => []),
      ]);
    } catch (_) {}

    const travauxHT = tr.reduce((s, t) => s + (t.montant_ht || 0), 0);
    const revisionHT = pr.reduce((s, p) => s + (p.montant_revision || 0), 0);
    const autresSoumis = ae.reduce((s, a) => s + (a.montant_soumis_tva || 0), 0);
    const autresRevision = ae.reduce((s, a) => s + (a.montant_revision || 0), 0);
    const autresNonSoumis = ae.reduce((s, a) => s + (a.montant_non_soumis_tva || 0), 0);

    const p3Total = travauxHT + autresSoumis + revisionHT + autresRevision + penDelais + penAutres + autresNonSoumis;
    setTotalP3(p3Total);

    setStats({
      acomptes: ac.reduce((s, a) => s + (a.montant_ht_soumis_tva || 0) + (a.montant_non_soumis_tva || 0), 0),
      penalites: penDelais + penAutres,
      reserves: res.reduce((s, r) => s + (r.estimation_ht || 0), 0),
    });
    setLoading(false);
  }

  // Derived values
  const totalMasseInitiale = masseInitiales.reduce((s, m) => s + (m.montant_ht || 0), 0);
  const totalP0 = prixP0.reduce((s, p) => s + (p.montant_ht || 0), 0);
  const totalP2 = prixP2.reduce((s, p) => s + (p.montant_ht || 0), 0);
  const marchesEnCours = marches.filter(m => m.statut === "En cours").length;

  // Budget vs engage par catégorie (comptes imputation)
  const budgetByCategorie = comptes.reduce((acc, c) => {
    const cat = c.categorie || "Autre";
    if (!acc[cat]) acc[cat] = { budget: 0, engage: 0 };
    acc[cat].budget += (c.montant_budget || 0);
    acc[cat].engage += (c.montant_engage || 0);
    return acc;
  }, {});
  const categorieData = Object.entries(budgetByCategorie).map(([name, d]) => ({
    name, Budget: d.budget, Engagements: d.engage, Solde: d.budget - d.engage
  }));

  // Répartition statuts
  const statutData = Object.entries(
    marches.reduce((acc, m) => { const s = m.statut || "En préparation"; acc[s] = (acc[s] || 0) + 1; return acc; }, {})
  ).map(([name, value]) => ({ name, value }));

  // Dépenses par marché
  const marcheDepenses = marches.map(m => {
    const p0s = prixP0.filter(p => p.marche_id === m.id).reduce((s, p) => s + (p.montant_ht || 0), 0);
    const p2s = prixP2.filter(p => p.marche_id === m.id).reduce((s, p) => s + (p.montant_ht || 0), 0);
    return { name: (m.objet_marche || "").substring(0, 20) + ((m.objet_marche || "").length > 20 ? "…" : ""), P0: p0s, P2: p2s };
  }).filter(d => d.P0 > 0 || d.P2 > 0).slice(0, 8);

  // Prochains décomptes (statut Projet, triés par date du)
  const prochains = decomptes
    .filter(d => d.statut === "Projet" || !d.statut)
    .slice(0, 5);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Tableau de Bord</h2>
          <p className="text-sm text-slate-500 mt-0.5">Vue d'ensemble de tous vos marchés</p>
        </div>
        <div className="flex items-center gap-2">
          <WidgetConfig widgets={widgets} onToggle={toggle} />
          <Link to={createPageUrl("Marches")}>
            <Button className="bg-amber-500 hover:bg-amber-600 text-white">
              <Plus className="w-4 h-4 mr-2" /> Nouveau Marché
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {widgets.marches_en_cours && (
          <KpiCard icon={Building2} label="Marchés en cours" value={marchesEnCours} sub={`${marches.length} au total`} color="blue" />
        )}
        {widgets.masse_initiale && (
          <KpiCard icon={TrendingUp} label="Masse Initiale" value={formatCurrency(totalMasseInitiale)} sub="Budget global" color="slate" />
        )}
        {widgets.prix_p0 && (
          <KpiCard icon={Target} label="Estimé P0" value={formatCurrency(totalP0)} sub={`${prixP0.length} lignes`} color="amber" />
        )}
        {widgets.prix_p2 && (
          <KpiCard icon={Users} label="Marchés P2" value={formatCurrency(totalP2)} sub={`${prixP2.length} lignes`} color="green" />
        )}
        {widgets.penalites && (
          <KpiCard icon={AlertTriangle} label="Pénalités" value={formatCurrency(stats.penalites)} sub="Total cumulé" color="red" />
        )}
        {widgets.dgd_p3 && (
          <KpiCard icon={BarChart3} label="DGD (P3)" value={formatCurrency(totalP3)} sub="Décompte général" color="purple" />
        )}
        {widgets.performance && (
          <KpiCard
            icon={TrendingUp}
            label="Performance"
            value={formatCurrency(totalP3 - totalP2)}
            sub="Écart P3/P2"
            color={totalP3 - totalP2 < 0 ? "green" : "red"}
          />
        )}
      </div>

      {/* Secondary KPIs */}
      {(widgets.acomptes || widgets.reserves) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {widgets.acomptes && (
            <KpiCard icon={CreditCard} label="Acomptes versés" value={formatCurrency(stats.acomptes)} sub="Total HT" color="green" />
          )}
          {widgets.reserves && (
            <KpiCard icon={Shield} label="Réserves" value={formatCurrency(stats.reserves)} sub="Estimation HT" color="purple" />
          )}
          <KpiCard icon={Clock} label="En cours" value={marchesEnCours} sub="Marchés actifs" color="blue" />
        </div>
      )}

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {widgets.repartition_statuts && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <PieChartIcon className="w-4 h-4 text-amber-500" /> Répartition par Statut
              </CardTitle>
              <CardDescription>{marches.length} marchés</CardDescription>
            </CardHeader>
            <CardContent>
              {statutData.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-8">Aucune donnée</p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={statutData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90}
                      label={(e) => `${e.name}: ${e.value}`}>
                      {statutData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        )}

        {widgets.depenses_par_marche && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <BarChart3 className="w-4 h-4 text-amber-500" /> Dépenses P0 vs P2 par Marché
              </CardTitle>
              <CardDescription>Top 8 marchés avec données prix</CardDescription>
            </CardHeader>
            <CardContent>
              {marcheDepenses.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-8">Aucune donnée</p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={marcheDepenses}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" height={60} />
                    <YAxis tickFormatter={v => `${(v/1000).toFixed(0)}k€`} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={v => formatCurrency(v)} />
                    <Legend />
                    <Bar dataKey="P0" fill="#FFBB28" name="Estimé P0" />
                    <Bar dataKey="P2" fill="#00C49F" name="Marchés P2" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Dépenses par catégorie budget */}
      {categorieData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <BarChart3 className="w-4 h-4 text-amber-500" /> Budget vs Engagements par Catégorie
            </CardTitle>
            <CardDescription>Comptes d'imputation — solde disponible</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={categorieData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={v => `${(v/1000).toFixed(0)}k€`} tick={{ fontSize: 10 }} />
                <Tooltip formatter={v => formatCurrency(v)} />
                <Legend />
                <Bar dataKey="Budget" fill="#0088FE" name="Budget" />
                <Bar dataKey="Engagements" fill="#FF8042" name="Engagements" />
                <Bar dataKey="Solde" fill="#00C49F" name="Solde" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Bottom row: prochains décomptes + marchés récents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {widgets.prochains_decomptes && (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-amber-500" /> Prochains Décomptes
              </h3>
              <Link to={createPageUrl("DécomptesTravaux")} className="text-xs text-amber-600 hover:text-amber-700 flex items-center gap-1">
                Voir tout <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            {prochains.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">Aucun décompte en cours</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {prochains.map(d => {
                  const marche = marches.find(m => m.id === d.marche_id);
                  return (
                    <div key={d.id} className="px-5 py-3 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-slate-700">{d.designation || "Sans désignation"}</p>
                        <p className="text-xs text-slate-400">{marche?.objet_marche || "Marché inconnu"}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">{d.statut || "Projet"}</span>
                        {d.montant_releve > 0 && (
                          <p className="text-xs text-slate-500 mt-1">{formatCurrency(d.montant_releve)}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-700">Marchés récents</h3>
            <Link to={createPageUrl("Marches")} className="text-xs text-amber-600 hover:text-amber-700 flex items-center gap-1">
              Voir tout <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          {marches.length === 0 ? (
            <div className="p-10 text-center">
              <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-400 text-sm">Aucun marché créé</p>
              <Link to={createPageUrl("Marches")}>
                <Button variant="outline" size="sm" className="mt-3">
                  <Plus className="w-3 h-3 mr-1" /> Créer
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {marches.slice(0, 5).map(m => (
                <Link
                  key={m.id}
                  to={createPageUrl("RecapDG") + `?marcheId=${m.id}`}
                  className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 transition"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-700">{m.objet_marche}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{m.titulaire}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium
                      ${m.statut === "Clôturé" ? "bg-green-50 text-green-600" :
                        m.statut === "En cours" ? "bg-blue-50 text-blue-600" :
                        m.statut === "Notifié" ? "bg-amber-50 text-amber-600" :
                        "bg-slate-100 text-slate-500"}`}>
                      {m.statut || "En préparation"}
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-300" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}