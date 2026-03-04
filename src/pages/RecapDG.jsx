import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { FileText, AlertTriangle, Plus, Trash2, Pencil } from "lucide-react";
import MarcheSelector from "@/components/shared/MarcheSelector";
import PageHeader from "@/components/shared/PageHeader";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import { useMarche } from "@/components/shared/MarcheContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function RecapDG() {
  const urlParams = new URLSearchParams(window.location.search);
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [marcheId, setMarcheId] = useState(urlParams.get("marcheId") || globalMarcheId || "");

  useEffect(() => { if (globalMarcheId && !marcheId) setMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [marche, setMarche] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ libelle: "", date: "", montant_ht: 0, taux_tva: 0.2 });
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    if (marcheId) loadAll();
  }, [marcheId]);

  async function loadAll() {
    setLoading(true);
    const [m, mi, tr, pr, ae, del, pen, ac, res] = await Promise.all([
      base44.entities.Marche.filter({ id: marcheId }),
      base44.entities.MasseInitiale.filter({ marche_id: marcheId }),
      base44.entities.TravauxRealise.filter({ marche_id: marcheId }),
      base44.entities.PeriodeRevision.filter({ marche_id: marcheId }),
      base44.entities.AutreElement.filter({ marche_id: marcheId }),
      base44.entities.Delai.filter({ marche_id: marcheId }),
      base44.entities.PenaliteAutre.filter({ marche_id: marcheId }),
      base44.entities.Acompte.filter({ marche_id: marcheId }),
      base44.entities.Reserve.filter({ marche_id: marcheId }),
    ]);
    setMarche(m[0] || null);

    const masseHT = mi.reduce((s, i) => s + (i.montant_ht || 0), 0);
    const masseTVA = mi.reduce((s, i) => s + (i.montant_ht || 0) * (i.taux_tva || 0.2), 0);

    const travauxHT = tr.reduce((s, t) => s + (t.montant_ht || 0), 0);
    const revisionHT = pr.reduce((s, p) => s + (p.montant_revision || 0), 0);

    const autresSoumis = ae.reduce((s, a) => s + (a.montant_soumis_tva || 0), 0);
    const autresRevision = ae.reduce((s, a) => s + (a.montant_revision || 0), 0);
    const autresNonSoumis = ae.reduce((s, a) => s + (a.montant_non_soumis_tva || 0), 0);

    const penDelais = del.reduce((s, d) => s + (d.montant_total_penalite || 0), 0);
    const penAutres = pen.reduce((s, p) => s + (p.penalite_applicable || 0), 0);

    const decompte_soumis_ht = travauxHT + autresSoumis;
    const decompte_soumis_revision = revisionHT + autresRevision;
    const decompte_soumis_total = decompte_soumis_ht + decompte_soumis_revision;
    const decompte_non_soumis = penDelais + penAutres + autresNonSoumis;
    const tva_rate = m[0]?.taux_tva || 0.2;
    const decompte_tva = decompte_soumis_total * tva_rate;
    const decompte_ttc = decompte_soumis_total + decompte_tva + decompte_non_soumis;

    const acomptes_soumis = ac.reduce((s, a) => s + (a.montant_ht_soumis_tva || 0), 0);
    const acomptes_non_soumis = ac.reduce((s, a) => s + (a.montant_non_soumis_tva || 0), 0);
    const acomptes_tva = acomptes_soumis * tva_rate;
    const acomptes_ttc = acomptes_soumis + acomptes_tva + acomptes_non_soumis;

    const solde_soumis = decompte_soumis_total - acomptes_soumis;
    const solde_non_soumis = decompte_non_soumis - acomptes_non_soumis;
    const solde_tva = solde_soumis * tva_rate;
    const solde_ttc = solde_soumis + solde_tva + solde_non_soumis;

    const reserves_pv = res.filter(r => r.type_reserve === "PV de Réception").reduce((s, r) => s + (r.estimation_ht || 0), 0);
    const reserves_gpa = res.filter(r => r.type_reserve === "Désordres GPA").reduce((s, r) => s + (r.estimation_ht || 0), 0);
    const reserves_cmf = res.filter(r => r.type_reserve === "CMF et Préjudices").reduce((s, r) => s + (r.estimation_ht || 0), 0);
    const has_reserves = reserves_pv + reserves_gpa + reserves_cmf > 0;

    setData({
      masseHT, masseTVA, masseTotal: masseHT + masseTVA,
      travauxHT, revisionHT, autresSoumis, autresRevision, autresNonSoumis,
      penDelais, penAutres,
      decompte_soumis_ht, decompte_soumis_revision, decompte_soumis_total, decompte_non_soumis, decompte_tva, decompte_ttc,
      acomptes_soumis, acomptes_non_soumis, acomptes_tva, acomptes_ttc,
      solde_soumis, solde_non_soumis, solde_tva, solde_ttc,
      reserves_pv, reserves_gpa, reserves_cmf, has_reserves,
      tva_rate,
      masseItems: mi,
    });
    setLoading(false);
  }

  function openNew() {
    setForm({ libelle: "", date: "", montant_ht: 0, taux_tva: 0.2 });
    setEditId(null);
    setDialogOpen(true);
  }

  function openEdit(item) {
    setForm(item);
    setEditId(item.id);
    setDialogOpen(true);
  }

  async function save() {
    if (editId) {
      await base44.entities.MasseInitiale.update(editId, form);
    } else {
      await base44.entities.MasseInitiale.create({ ...form, marche_id: marcheId, ordre: (data?.masseItems?.length || 0) });
    }
    setDialogOpen(false);
    loadAll();
  }

  async function remove(id) {
    await base44.entities.MasseInitiale.delete(id);
    loadAll();
  }

  function Row({ label, ht, revision, tva, ttc, bold, negative, className = "" }) {
    return (
      <tr className={`${bold ? "font-semibold bg-slate-50" : ""} ${negative ? "text-red-600" : ""} ${className}`}>
        <td className="py-2.5 px-4 text-sm">{label}</td>
        <td className="py-2.5 px-4 text-sm text-right font-mono">{ht !== undefined ? formatCurrency(ht) : ""}</td>
        <td className="py-2.5 px-4 text-sm text-right font-mono">{revision !== undefined ? formatCurrency(revision) : ""}</td>
        <td className="py-2.5 px-4 text-sm text-right font-mono">{tva !== undefined ? formatCurrency(tva) : ""}</td>
        <td className="py-2.5 px-4 text-sm text-right font-mono font-medium">{ttc !== undefined ? formatCurrency(ttc) : ""}</td>
      </tr>
    );
  }

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div>
      <PageHeader title="P3 Récapitulatif du Décompte Général" description="Masse initiale & vue synthétique DG pages 1 & 2" />

      <div className="mb-6">
        <MarcheSelector value={marcheId} onChange={setMarcheId} />
      </div>

      {marche && data && (
        <div className="space-y-6">
          {/* Header info */}
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
                <FileText className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-800">{marche.type_decompte || "Décompte Général"}</h3>
                <p className="text-xs text-slate-500">Suite à {marche.type_reception || "Réception des travaux"}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div><span className="text-slate-400 text-xs">Objet</span><p className="font-medium">{marche.objet_marche}</p></div>
              <div><span className="text-slate-400 text-xs">Titulaire</span><p className="font-medium">{marche.titulaire}</p></div>
              <div><span className="text-slate-400 text-xs">CPS n°</span><p className="font-medium">{marche.cps_numero || "—"}</p></div>
              <div><span className="text-slate-400 text-xs">Statut</span><p className="font-medium">{marche.statut}</p></div>
            </div>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="masse" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="masse">Masse Initiale</TabsTrigger>
              <TabsTrigger value="recap">Récapitulatif DG</TabsTrigger>
            </TabsList>

            {/* Masse Initiale Tab */}
            <TabsContent value="masse" className="space-y-4">
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="font-semibold text-sm text-slate-700">Éléments de la Masse Initiale</h3>
                  <Button onClick={openNew} size="sm" className="bg-amber-500 hover:bg-amber-600 text-white">
                    <Plus className="w-4 h-4 mr-2" /> Ajouter
                  </Button>
                </div>
                
                {data.masseItems && data.masseItems.length > 0 ? (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50">
                            <th className="py-2 px-4 text-left text-xs font-semibold text-slate-500 uppercase">Libellé</th>
                            <th className="py-2 px-4 text-left text-xs font-semibold text-slate-500 uppercase">Date</th>
                            <th className="py-2 px-4 text-right text-xs font-semibold text-slate-500 uppercase">Montant HT</th>
                            <th className="py-2 px-4 text-right text-xs font-semibold text-slate-500 uppercase">TVA</th>
                            <th className="py-2 px-4 text-right text-xs font-semibold text-slate-500 uppercase">TTC</th>
                            <th className="py-2 px-4 text-center text-xs font-semibold text-slate-500 uppercase">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {data.masseItems.map(item => (
                            <tr key={item.id} className="hover:bg-slate-50">
                              <td className="py-2.5 px-4 text-sm font-medium">{item.libelle}</td>
                              <td className="py-2.5 px-4 text-sm">{item.date || "—"}</td>
                              <td className="py-2.5 px-4 text-sm text-right font-mono">{formatCurrency(item.montant_ht)}</td>
                              <td className="py-2.5 px-4 text-sm text-right font-mono">{formatCurrency((item.montant_ht || 0) * (item.taux_tva || 0.2))}</td>
                              <td className="py-2.5 px-4 text-sm text-right font-mono font-medium">{formatCurrency((item.montant_ht || 0) * (1 + (item.taux_tva || 0.2)))}</td>
                              <td className="py-2.5 px-4 text-center">
                                <div className="flex gap-1 justify-center">
                                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(item)}>
                                    <Pencil className="w-3 h-3" />
                                  </Button>
                                  <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-600" onClick={() => remove(item.id)}>
                                    <Trash2 className="w-3 h-3" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="px-5 py-4 bg-slate-800 text-white grid grid-cols-3 gap-4">
                      <div><p className="text-xs text-slate-400">Total HT</p><p className="text-lg font-bold">{formatCurrency(data.masseHT)}</p></div>
                      <div><p className="text-xs text-slate-400">TVA</p><p className="text-lg font-bold">{formatCurrency(data.masseTVA)}</p></div>
                      <div><p className="text-xs text-amber-400">Total TTC</p><p className="text-lg font-bold text-amber-400">{formatCurrency(data.masseTotal)}</p></div>
                    </div>
                  </>
                ) : (
                  <div className="p-12 text-center text-slate-400">
                    <p className="text-sm">Aucun élément de masse initiale</p>
                    <Button onClick={openNew} variant="outline" size="sm" className="mt-3">
                      <Plus className="w-3 h-3 mr-1" /> Ajouter le premier élément
                    </Button>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Récapitulatif Tab */}
            <TabsContent value="recap" className="space-y-6">

          {/* Masse initiale summary */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
              <h3 className="font-semibold text-sm text-slate-700">Masse Initiale des Travaux</h3>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-400">Montant HT</p>
                  <p className="text-xl font-bold text-slate-800">{formatCurrency(data.masseHT)}</p>
                </div>
                <div className="text-center p-4 bg-slate-50 rounded-lg">
                  <p className="text-xs text-slate-400">TVA</p>
                  <p className="text-xl font-bold text-slate-800">{formatCurrency(data.masseTVA)}</p>
                </div>
                <div className="text-center p-4 bg-amber-50 rounded-lg">
                  <p className="text-xs text-amber-500">Total TTC</p>
                  <p className="text-xl font-bold text-amber-700">{formatCurrency(data.masseTotal)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Récapitulatif DG */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
              <h3 className="font-semibold text-sm text-slate-700">Récapitulatif</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="py-2 px-4 text-left text-xs font-semibold text-slate-500 uppercase">Désignation</th>
                    <th className="py-2 px-4 text-right text-xs font-semibold text-slate-500 uppercase">HT hors rév.</th>
                    <th className="py-2 px-4 text-right text-xs font-semibold text-slate-500 uppercase">Révision</th>
                    <th className="py-2 px-4 text-right text-xs font-semibold text-slate-500 uppercase">TVA</th>
                    <th className="py-2 px-4 text-right text-xs font-semibold text-slate-500 uppercase">TTC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {/* DECOMPTE */}
                  <tr><td colSpan={5} className="py-2 px-4 text-xs font-semibold text-amber-600 uppercase tracking-wider bg-amber-50/50">Décompte</td></tr>
                  <Row label="Travaux, Prestations, Fournitures (soumis TVA)" ht={data.decompte_soumis_ht} revision={data.decompte_soumis_revision} tva={data.decompte_tva} ttc={data.decompte_soumis_total + data.decompte_tva} />
                  <Row label="Éléments non soumis à TVA (Pénalités…)" ht={data.decompte_non_soumis} revision={0} tva={0} ttc={data.decompte_non_soumis} negative={data.decompte_non_soumis < 0} />
                  <Row label="Total du Décompte" ht={data.decompte_soumis_ht + data.decompte_non_soumis} revision={data.decompte_soumis_revision} tva={data.decompte_tva} ttc={data.decompte_ttc} bold />

                  {/* ACOMPTES */}
                  <tr><td colSpan={5} className="py-2 px-4 text-xs font-semibold text-blue-600 uppercase tracking-wider bg-blue-50/50">Acomptes déjà payés</td></tr>
                  <Row label="Acomptes soumis à TVA" ht={data.acomptes_soumis} revision={0} tva={data.acomptes_tva} ttc={data.acomptes_soumis + data.acomptes_tva} />
                  <Row label="Acomptes non soumis à TVA" ht={data.acomptes_non_soumis} revision={0} tva={0} ttc={data.acomptes_non_soumis} />
                  <Row label="Total des Acomptes" ht={data.acomptes_soumis + data.acomptes_non_soumis} revision={0} tva={data.acomptes_tva} ttc={data.acomptes_ttc} bold />

                  {/* SOLDE */}
                  <tr><td colSpan={5} className="py-2 px-4 text-xs font-semibold uppercase tracking-wider" style={{color: data.solde_ttc >= 0 ? "#16a34a" : "#dc2626", backgroundColor: data.solde_ttc >= 0 ? "#f0fdf4" : "#fef2f2"}}>Solde (Décompte − Acomptes)</td></tr>
                  <Row label="Solde soumis à TVA" ht={data.solde_soumis} revision={0} tva={data.solde_tva} ttc={data.solde_soumis + data.solde_tva} negative={data.solde_soumis < 0} />
                  <Row label="Solde non soumis à TVA" ht={data.solde_non_soumis} revision={0} tva={0} ttc={data.solde_non_soumis} negative={data.solde_non_soumis < 0} />
                  <Row label="SOLDE TTC" ht={data.solde_soumis + data.solde_non_soumis} revision={0} tva={data.solde_tva} ttc={data.solde_ttc} bold negative={data.solde_ttc < 0} className="!bg-slate-100" />
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 text-xs text-slate-400">
              + : au crédit du titulaire &nbsp;/&nbsp; − : en débit du titulaire
            </div>
          </div>

          {/* Reserves */}
          {data.has_reserves && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <h3 className="font-semibold text-amber-700">Réserves assorties au DG</h3>
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                {data.reserves_pv > 0 && (
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-xs text-slate-500">PV de Réception</p>
                    <p className="font-bold text-amber-700">{formatCurrency(data.reserves_pv)}</p>
                  </div>
                )}
                {data.reserves_gpa > 0 && (
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-xs text-slate-500">Désordres GPA</p>
                    <p className="font-bold text-amber-700">{formatCurrency(data.reserves_gpa)}</p>
                  </div>
                )}
                {data.reserves_cmf > 0 && (
                  <div className="bg-white rounded-lg p-3">
                    <p className="text-xs text-slate-500">CMF et Préjudices</p>
                    <p className="font-bold text-amber-700">{formatCurrency(data.reserves_cmf)}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Facture de solde */}
          <div className="bg-slate-800 rounded-xl p-6 text-white">
            <h3 className="font-semibold text-sm text-slate-300 mb-4">Facture de Solde</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Solde éléments soumis à TVA</span>
                <span className="font-mono font-medium">{formatCurrency(data.solde_soumis)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Solde TVA ({(data.tva_rate * 100).toFixed(0)}%)</span>
                <span className="font-mono font-medium">{formatCurrency(data.solde_tva)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Solde non soumis à TVA</span>
                <span className="font-mono font-medium">{formatCurrency(data.solde_non_soumis)}</span>
              </div>
              <div className="border-t border-slate-600 pt-2 mt-2 flex justify-between">
                <span className="font-semibold text-amber-400">SOLDE TTC</span>
                <span className="text-xl font-bold text-amber-400">{formatCurrency(data.solde_ttc)}</span>
              </div>
            </div>
          </div>
            </TabsContent>
          </Tabs>
        </div>
      )}

      {/* Dialog for Masse Initiale */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editId ? "Modifier" : "Ajouter un élément"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Libellé *</Label>
              <Input value={form.libelle} onChange={e => setForm({...form, libelle: e.target.value})} />
            </div>
            <div>
              <Label>Date</Label>
              <Input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} />
            </div>
            <div>
              <Label>Montant HT (€)</Label>
              <Input type="number" step="0.01" value={form.montant_ht} onChange={e => setForm({...form, montant_ht: parseFloat(e.target.value) || 0})} />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button onClick={save} className="bg-amber-500 hover:bg-amber-600 text-white" disabled={!form.libelle}>Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}