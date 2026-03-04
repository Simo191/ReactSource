import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useMarche } from "@/components/shared/MarcheContext";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  FileText, Download, Loader2, CheckCircle2, AlertCircle,
  FileSpreadsheet, Clock, CreditCard, TrendingUp, Shield, MessageSquareWarning
} from "lucide-react";
import { formatCurrency } from "@/components/shared/FormatCurrency";

const MODELES = [
  { key: "recap_dg", label: "Récap DG", description: "Récapitulatif du Décompte Général complet.", icon: FileSpreadsheet, color: "bg-blue-50 border-blue-200 text-blue-700" },
  { key: "delais_penalites", label: "Délais & Pénalités", description: "Tableau des délais et pénalités appliquées.", icon: Clock, color: "bg-orange-50 border-orange-200 text-orange-700" },
  { key: "acomptes", label: "Acomptes", description: "Historique des acomptes versés aux entreprises.", icon: CreditCard, color: "bg-green-50 border-green-200 text-green-700" },
  { key: "revisions", label: "Révisions de Prix", description: "Calcul des révisions avec périodes et coefficients.", icon: TrendingUp, color: "bg-purple-50 border-purple-200 text-purple-700" },
  { key: "reserves", label: "Réserves", description: "Réserves assorties au décompte général.", icon: Shield, color: "bg-red-50 border-red-200 text-red-700" },
  { key: "reclamations", label: "Réclamations", description: "Suivi des réclamations et litiges (Claims).", icon: MessageSquareWarning, color: "bg-amber-50 border-amber-200 text-amber-700" },
];

const fmt = (v) => {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "number") return formatCurrency(v);
  return v;
};

const fmtDate = (d) => {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("fr-FR"); } catch { return d; }
};

const CSS = `
  body { font-family: Arial, sans-serif; font-size: 11pt; color: #1e293b; margin: 2cm; }
  h1 { font-size: 16pt; color: #1e293b; border-bottom: 3px solid #d97706; padding-bottom: 6px; margin-bottom: 4px; }
  h2 { font-size: 13pt; color: #334155; margin-top: 20px; border-left: 4px solid #d97706; padding-left: 10px; }
  h3 { font-size: 11pt; color: #475569; margin-top: 14px; }
  .subtitle { font-size: 10pt; color: #64748b; margin-bottom: 20px; }
  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 20px; margin: 12px 0; font-size: 10pt; }
  .info-item { display: flex; gap: 6px; }
  .info-label { color: #64748b; min-width: 140px; }
  .info-value { font-weight: 600; color: #1e293b; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 9.5pt; }
  th { background: #1e293b; color: white; padding: 7px 8px; text-align: left; font-size: 9pt; }
  td { border: 1px solid #e2e8f0; padding: 5px 8px; vertical-align: top; }
  tr:nth-child(even) td { background: #f8fafc; }
  .total-row td { font-weight: bold; background: #fef3c7 !important; border-top: 2px solid #d97706; }
  .section-total { font-weight: bold; background: #e0f2fe !important; }
  .page-break { page-break-after: always; }
  .footer { margin-top: 30px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 9pt; color: #94a3b8; text-align: center; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 9pt; font-weight: 600; }
  .badge-blue { background: #dbeafe; color: #1d4ed8; }
  .badge-green { background: #dcfce7; color: #15803d; }
  .badge-orange { background: #fed7aa; color: #c2410c; }
  .badge-red { background: #fee2e2; color: #b91c1c; }
  @media print { body { margin: 1cm; } }
`;

function buildRecapDG(marche, data) {
  const totalMasse = (data.masses || []).reduce((s, m) => s + (m.montant_ht || 0), 0);
  const totalTravaux = (data.travaux || []).reduce((s, t) => s + (t.montant_ht || 0), 0);
  const totalAcomptes = (data.acomptes || []).reduce((s, a) => s + (a.montant_ht_soumis_tva || 0) + (a.montant_non_soumis_tva || 0), 0);
  const totalRevisions = (data.periodes || []).reduce((s, p) => s + (p.montant_revision || 0), 0);
  const totalAutres = (data.autresElements || []).reduce((s, e) => s + (e.montant_soumis_tva || 0) + (e.montant_non_soumis_tva || 0), 0);
  const tva = marche?.taux_tva || 0.2;
  const soldeHT = totalTravaux + totalRevisions + totalAutres;
  const soldeTTC = soldeHT * (1 + tva);

  return `
    <h1>Récapitulatif du Décompte Général</h1>
    <div class="subtitle">Marché : ${marche?.objet_marche || "—"} &nbsp;|&nbsp; Titulaire : ${marche?.titulaire || "—"}</div>
    <div class="info-grid">
      <div class="info-item"><span class="info-label">Maître d'Ouvrage :</span><span class="info-value">${marche?.maitre_ouvrage || "—"}</span></div>
      <div class="info-item"><span class="info-label">CPS n° :</span><span class="info-value">${marche?.cps_numero || "—"}</span></div>
      <div class="info-item"><span class="info-label">Date de notification :</span><span class="info-value">${fmtDate(marche?.date_notification)}</span></div>
      <div class="info-item"><span class="info-label">Taux TVA :</span><span class="info-value">${(tva * 100).toFixed(0)} %</span></div>
    </div>
    <h2>1. Masse Initiale des Travaux</h2>
    <table><thead><tr><th>Libellé</th><th>Date</th><th>Montant HT (€)</th><th>TVA</th></tr></thead><tbody>
      ${(data.masses || []).map(m => `<tr><td>${m.libelle}</td><td>${fmtDate(m.date)}</td><td>${fmt(m.montant_ht)}</td><td>${((m.taux_tva || 0.2) * 100).toFixed(0)} %</td></tr>`).join("") || "<tr><td colspan='4'>Aucune donnée</td></tr>"}
      <tr class="total-row"><td colspan="2"><b>TOTAL Masse Initiale HT</b></td><td><b>${fmt(totalMasse)}</b></td><td></td></tr>
    </tbody></table>
    <h2>2. Travaux Réalisés</h2>
    <table><thead><tr><th>Catégorie</th><th>Libellé</th><th>Période</th><th>Montant HT (€)</th></tr></thead><tbody>
      ${(data.travaux || []).map(t => `<tr><td>${t.categorie || "—"}</td><td>${t.libelle}</td><td>${t.periode || "—"}</td><td>${fmt(t.montant_ht)}</td></tr>`).join("") || "<tr><td colspan='4'>Aucune donnée</td></tr>"}
      <tr class="total-row"><td colspan="3"><b>TOTAL Travaux HT</b></td><td><b>${fmt(totalTravaux)}</b></td></tr>
    </tbody></table>
    <h2>3. Acomptes Versés</h2>
    <table><thead><tr><th>Date</th><th>Entreprise</th><th>Montant HT soumis TVA</th><th>Non soumis TVA</th></tr></thead><tbody>
      ${(data.acomptes || []).map(a => `<tr><td>${fmtDate(a.date)}</td><td>${a.entreprise}</td><td>${fmt(a.montant_ht_soumis_tva)}</td><td>${fmt(a.montant_non_soumis_tva)}</td></tr>`).join("") || "<tr><td colspan='4'>Aucune donnée</td></tr>"}
      <tr class="total-row"><td colspan="2"><b>TOTAL Acomptes</b></td><td><b>${fmt(totalAcomptes)}</b></td><td></td></tr>
    </tbody></table>
    <h2>4. Récapitulatif Financier</h2>
    <table><thead><tr><th>Élément</th><th>Montant HT (€)</th></tr></thead><tbody>
      <tr><td>Travaux réalisés</td><td>${fmt(totalTravaux)}</td></tr>
      <tr><td>Révisions de prix</td><td>${fmt(totalRevisions)}</td></tr>
      <tr><td>Autres éléments</td><td>${fmt(totalAutres)}</td></tr>
      <tr class="section-total"><td><b>Sous-total HT</b></td><td><b>${fmt(soldeHT)}</b></td></tr>
      <tr><td>TVA (${(tva * 100).toFixed(0)} %)</td><td>${fmt(soldeHT * tva)}</td></tr>
      <tr class="total-row"><td><b>SOLDE TTC</b></td><td><b>${fmt(soldeTTC)}</b></td></tr>
    </tbody></table>
  `;
}

function buildDelaisPenalites(marche, data) {
  const totalPen = (data.delais || []).reduce((s, d) => s + (d.montant_total_penalite || 0), 0);
  const totalAutres = (data.penalites || []).reduce((s, p) => s + (p.penalite_applicable || 0), 0);
  return `
    <h1>Délais & Pénalités</h1>
    <div class="subtitle">Marché : ${marche?.objet_marche || "—"} &nbsp;|&nbsp; Titulaire : ${marche?.titulaire || "—"}</div>
    <h2>1. Délais d'Exécution</h2>
    <table><thead><tr><th>Libellé</th><th>Durée prévue (j)</th><th>Date début</th><th>Date fin prévue</th><th>Date fin réelle</th><th>Dépassement (j)</th><th>Pén. journalière (€)</th><th>Pén. totale (€)</th></tr></thead><tbody>
      ${(data.delais || []).map(d => `<tr><td>${d.libelle}</td><td>${d.duree_delai || "—"}</td><td>${fmtDate(d.date_debut)}</td><td>${fmtDate(d.date_fin_prevue)}</td><td>${fmtDate(d.date_fin_reelle)}</td><td>${d.depassement || 0}</td><td>${fmt(d.montant_penalite_jour)}</td><td>${fmt(d.montant_total_penalite)}</td></tr>`).join("") || "<tr><td colspan='8'>Aucune donnée</td></tr>"}
      <tr class="total-row"><td colspan="7"><b>TOTAL Pénalités Délais</b></td><td><b>${fmt(totalPen)}</b></td></tr>
    </tbody></table>
    <h2>2. Pénalités Autres</h2>
    <table><thead><tr><th>Libellé</th><th>Article CPS</th><th>Montant unit. (€)</th><th>Quantité</th><th>Pén. applicable (€)</th><th>Observations</th></tr></thead><tbody>
      ${(data.penalites || []).map(p => `<tr><td>${p.libelle}</td><td>${p.article_cps || "—"}</td><td>${fmt(p.montant_penalite)}</td><td>${p.quantite || 0}</td><td>${fmt(p.penalite_applicable)}</td><td>${p.observations || "—"}</td></tr>`).join("") || "<tr><td colspan='6'>Aucune donnée</td></tr>"}
      <tr class="total-row"><td colspan="4"><b>TOTAL Autres Pénalités</b></td><td><b>${fmt(totalAutres)}</b></td><td></td></tr>
    </tbody></table>
    <h2>3. Récapitulatif</h2>
    <table><thead><tr><th>Type</th><th>Montant (€)</th></tr></thead><tbody>
      <tr><td>Pénalités délais</td><td>${fmt(totalPen)}</td></tr>
      <tr><td>Autres pénalités</td><td>${fmt(totalAutres)}</td></tr>
      <tr class="total-row"><td><b>TOTAL GÉNÉRAL PÉNALITÉS</b></td><td><b>${fmt(totalPen + totalAutres)}</b></td></tr>
    </tbody></table>
  `;
}

function buildAcomptes(marche, data) {
  const total = (data.acomptes || []).reduce((s, a) => s + (a.montant_ht_soumis_tva || 0) + (a.montant_non_soumis_tva || 0), 0);
  return `
    <h1>Acomptes</h1>
    <div class="subtitle">Marché : ${marche?.objet_marche || "—"} &nbsp;|&nbsp; Titulaire : ${marche?.titulaire || "—"}</div>
    <h2>Historique des Acomptes</h2>
    <table><thead><tr><th>Date</th><th>Entreprise</th><th>Détails</th><th>HT soumis TVA (€)</th><th>Non soumis TVA (€)</th><th>Total (€)</th></tr></thead><tbody>
      ${(data.acomptes || []).map(a => {
        const total = (a.montant_ht_soumis_tva || 0) + (a.montant_non_soumis_tva || 0);
        return `<tr><td>${fmtDate(a.date)}</td><td>${a.entreprise}</td><td>${a.details || "—"}</td><td>${fmt(a.montant_ht_soumis_tva)}</td><td>${fmt(a.montant_non_soumis_tva)}</td><td>${fmt(total)}</td></tr>`;
      }).join("") || "<tr><td colspan='6'>Aucune donnée</td></tr>"}
      <tr class="total-row"><td colspan="5"><b>TOTAL</b></td><td><b>${fmt(total)}</b></td></tr>
    </tbody></table>
  `;
}

function buildRevisions(marche, data) {
  const total = (data.periodes || []).reduce((s, p) => s + (p.montant_revision || 0), 0);
  const config = (data.revisions || [])[0];
  return `
    <h1>Révisions de Prix</h1>
    <div class="subtitle">Marché : ${marche?.objet_marche || "—"} &nbsp;|&nbsp; Titulaire : ${marche?.titulaire || "—"}</div>
    ${config ? `
    <h2>Paramètres</h2>
    <div class="info-grid">
      <div class="info-item"><span class="info-label">Type :</span><span class="info-value">${config.type_revision || "—"}</span></div>
      <div class="info-item"><span class="info-label">Part fixe (a) :</span><span class="info-value">${config.part_fixe || "—"}</span></div>
      <div class="info-item"><span class="info-label">Index :</span><span class="info-value">${config.index_nom || "—"}</span></div>
      <div class="info-item"><span class="info-label">Date cond. éco. :</span><span class="info-value">${fmtDate(config.date_conditions_eco)}</span></div>
    </div>` : ""}
    <h2>Périodes de Révision</h2>
    <table><thead><tr><th>Période</th><th>Date début</th><th>Date fin</th><th>Coef. révision</th><th>Montant travaux (€)</th><th>Montant révision (€)</th></tr></thead><tbody>
      ${(data.periodes || []).map(p => `<tr><td>${p.periode || "—"}</td><td>${fmtDate(p.date_debut)}</td><td>${fmtDate(p.date_fin)}</td><td>${p.coef_revision || "—"}</td><td>${fmt(p.montant_travaux)}</td><td>${fmt(p.montant_revision)}</td></tr>`).join("") || "<tr><td colspan='6'>Aucune donnée</td></tr>"}
      <tr class="total-row"><td colspan="5"><b>TOTAL Révisions</b></td><td><b>${fmt(total)}</b></td></tr>
    </tbody></table>
  `;
}

function buildReserves(marche, data) {
  const total = (data.reserves || []).reduce((s, r) => s + (r.estimation_ht || 0), 0);
  return `
    <h1>Réserves</h1>
    <div class="subtitle">Marché : ${marche?.objet_marche || "—"} &nbsp;|&nbsp; Titulaire : ${marche?.titulaire || "—"}</div>
    <h2>Liste des Réserves</h2>
    <table><thead><tr><th>Type</th><th>Objet</th><th>Délai imparti</th><th>Estimation HT (€)</th></tr></thead><tbody>
      ${(data.reserves || []).map(r => `<tr><td><span class="badge badge-orange">${r.type_reserve || "—"}</span></td><td>${r.objet || r.description || "—"}</td><td>${r.delai_levee || r.delai_imparti || "—"}</td><td>${fmt(r.estimation_ht)}</td></tr>`).join("") || "<tr><td colspan='4'>Aucune donnée</td></tr>"}
      <tr class="total-row"><td colspan="3"><b>TOTAL Estimation Réserves</b></td><td><b>${fmt(total)}</b></td></tr>
    </tbody></table>
  `;
}

function buildReclamations(marche, data) {
  const totalDemande = (data.reclamations || []).reduce((s, r) => s + (r.montant_demande_titulaire || 0), 0);
  const totalNegocie = (data.reclamations || []).reduce((s, r) => s + (r.montant_negocie_final || 0), 0);
  return `
    <h1>Réclamations (Claims)</h1>
    <div class="subtitle">Marché : ${marche?.objet_marche || "—"} &nbsp;|&nbsp; Titulaire : ${marche?.titulaire || "—"}</div>
    <h2>Tableau des Réclamations</h2>
    <table><thead><tr><th>N°</th><th>Désignation</th><th>Motif</th><th>Responsabilité</th><th>Montant demandé (€)</th><th>Proposition MOE (€)</th><th>Montant négocié (€)</th><th>Formalisation</th></tr></thead><tbody>
      ${(data.reclamations || []).map(r => `<tr><td>${r.numero || "—"}</td><td>${r.designation || "—"}</td><td>${r.motif || "—"}</td><td>${r.responsabilite || "—"}</td><td>${fmt(r.montant_demande_titulaire)}</td><td>${fmt(r.montant_proposition_moe)}</td><td>${fmt(r.montant_negocie_final)}</td><td>${r.formalisation || "—"}</td></tr>`).join("") || "<tr><td colspan='8'>Aucune donnée</td></tr>"}
      <tr class="total-row"><td colspan="4"><b>TOTAUX</b></td><td><b>${fmt(totalDemande)}</b></td><td></td><td><b>${fmt(totalNegocie)}</b></td><td></td></tr>
    </tbody></table>
  `;
}

const BUILDERS = {
  recap_dg: buildRecapDG,
  delais_penalites: buildDelaisPenalites,
  acomptes: buildAcomptes,
  revisions: buildRevisions,
  reserves: buildReserves,
  reclamations: buildReclamations,
};

export default function Livrables() {
  const { selectedMarche, selectedMarcheId } = useMarche();
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [titre, setTitre] = useState("");

  const toggle = (key) => setSelected(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  const selectAll = () => setSelected(MODELES.map(m => m.key));
  const clearAll = () => setSelected([]);

  const fetchData = async () => {
    const [masses, delais, penalites, acomptes, revisions, periodes, reserves, reclamations, travaux, autresElements] = await Promise.all([
      base44.entities.MasseInitiale.filter({ marche_id: selectedMarcheId }),
      base44.entities.Delai.filter({ marche_id: selectedMarcheId }),
      base44.entities.PenaliteAutre.filter({ marche_id: selectedMarcheId }),
      base44.entities.Acompte.filter({ marche_id: selectedMarcheId }),
      base44.entities.RevisionPrix.filter({ marche_id: selectedMarcheId }),
      base44.entities.PeriodeRevision.filter({ marche_id: selectedMarcheId }),
      base44.entities.Reserve.filter({ marche_id: selectedMarcheId }),
      base44.entities.Reclamation.filter({ marche_id: selectedMarcheId }),
      base44.entities.TravauxRealise.filter({ marche_id: selectedMarcheId }),
      base44.entities.AutreElement.filter({ marche_id: selectedMarcheId }),
    ]);
    return { masses, delais, penalites, acomptes, revisions, periodes, reserves, reclamations, travaux, autresElements };
  };

  const generate = async (printAfter = false) => {
    if (!selectedMarcheId) { setError("Veuillez sélectionner un marché d'abord."); return; }
    if (selected.length === 0) { setError("Veuillez sélectionner au moins un modèle."); return; }
    setError("");
    setLoading(true);
    const data = await fetchData();
    setLoading(false);

    const marche = selectedMarche;
    const docTitle = titre || `Livrables - ${marche?.objet_marche || "Marché"}`;
    const date = new Date().toLocaleDateString("fr-FR");

    const sections = selected.map((key, i) => {
      const html = BUILDERS[key](marche, data);
      const isLast = i === selected.length - 1;
      return `<div ${!isLast ? 'class="page-break"' : ""}>${html}</div>`;
    }).join("");

    const fullHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>${docTitle}</title>
  <style>${CSS}</style>
</head>
<body>
  <div style="margin-bottom:30px;">
    <h1 style="font-size:18pt; border-bottom: 3px solid #d97706;">${docTitle}</h1>
    <p style="color:#64748b; font-size:10pt;">Généré le ${date}</p>
  </div>
  ${sections}
  <div class="footer">Document généré par SMT – Suivi Marchés Travaux &nbsp;|&nbsp; ${date}</div>
</body>
</html>`;

    const blob = new Blob([fullHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    if (printAfter) {
      const win = window.open(url, "_blank");
      win.onload = () => win.print();
    } else {
      const a = document.createElement("a");
      a.href = url;
      a.download = `${docTitle.replace(/\s+/g, "_")}.html`;
      a.click();
    }
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Livrables</h2>
        <p className="text-sm text-slate-500 mt-1">Générez des documents professionnels (HTML/Word/PDF) à partir des données du marché.</p>
      </div>

      {!selectedMarcheId && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-amber-800 text-sm">
          ⚠️ Aucun marché sélectionné. Rendez-vous dans <strong>Projets & Marchés</strong> pour sélectionner un marché.
        </div>
      )}

      {selectedMarche && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 flex items-center gap-3 text-sm">
          <FileText className="w-4 h-4 text-amber-500 shrink-0" />
          <span className="text-slate-600">Marché :</span>
          <span className="font-semibold text-slate-800">{selectedMarche.objet_marche}</span>
          <Badge variant="outline" className="ml-auto text-xs">{selectedMarche.titulaire}</Badge>
        </div>
      )}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Modèles de livrables</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={selectAll}>Tout sélectionner</Button>
              <Button variant="ghost" size="sm" onClick={clearAll}>Effacer</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {MODELES.map((modele) => {
              const Icon = modele.icon;
              const isSelected = selected.includes(modele.key);
              return (
                <div
                  key={modele.key}
                  onClick={() => toggle(modele.key)}
                  className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    isSelected ? "border-amber-400 bg-amber-50" : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <Checkbox checked={isSelected} onCheckedChange={() => toggle(modele.key)} onClick={e => e.stopPropagation()} className="mt-0.5 shrink-0" />
                  <div className={`p-2 rounded-lg border ${modele.color} shrink-0`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{modele.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{modele.description}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <Label className="text-sm font-medium text-slate-700">Titre du document (optionnel)</Label>
            <Input
              placeholder={`Livrables - ${selectedMarche?.objet_marche || "Marché"}`}
              value={titre}
              onChange={e => setTitre(e.target.value)}
              className="mt-1.5 text-sm"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-600 text-sm">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="text-sm text-slate-500">
              {selected.length} modèle{selected.length > 1 ? "s" : ""} sélectionné{selected.length > 1 ? "s" : ""}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => generate(true)}
                disabled={loading || selected.length === 0 || !selectedMarcheId}
              >
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileText className="w-4 h-4 mr-2" />}
                Imprimer / PDF
              </Button>
              <Button
                onClick={() => generate(false)}
                disabled={loading || selected.length === 0 || !selectedMarcheId}
                className="bg-amber-500 hover:bg-amber-600 text-white"
              >
                {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                Télécharger (Word/HTML)
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}