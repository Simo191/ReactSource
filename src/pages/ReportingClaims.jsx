import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2, Pencil, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import PageHeader from "@/components/shared/PageHeader";
import MarcheSelector from "@/components/shared/MarcheSelector";
import DataTable from "@/components/shared/DataTable";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import { useMarche } from "@/components/shared/MarcheContext";

const EMPTY = {
  numero: "", designation: "", motif: "", responsabilite: "", nature_depense: "",
  type_montant: "rémunération", montant_demande_titulaire: 0, date_demande_titulaire: "",
  montant_proposition_moe: 0, montant_proposition_moa: 0, montant_negocie_final: 0,
  formalisation: "", date_formalisation: ""
};

export default function ReportingClaims() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [marcheId, setMarcheId] = useState(globalMarcheId || "");

  useEffect(() => { if (globalMarcheId && !marcheId) setMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [marche, setMarche] = useState(null);
  const [items, setItems] = useState([]);
  const [masseInitiale, setMasseInitiale] = useState([]);
  const [avenants, setAvenants] = useState([]);
  const [decompte, setDecompte] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    if (marcheId) loadData();
  }, [marcheId]);

  async function loadData() {
    const [m, rec, mi, tr] = await Promise.all([
      base44.entities.Marche.filter({ id: marcheId }),
      base44.entities.Reclamation.filter({ marche_id: marcheId }),
      base44.entities.MasseInitiale.filter({ marche_id: marcheId }),
      base44.entities.TravauxRealise.filter({ marche_id: marcheId }),
    ]);
    setMarche(m[0] || null);
    setItems(rec);
    setMasseInitiale(mi);
    
    // Séparer commande initiale et avenants
    const commande = mi.filter(i => i.libelle?.toLowerCase().includes("commande") || i.ordre === 0);
    const avs = mi.filter(i => !commande.includes(i));
    setAvenants(avs);
    
    // Calcul décompte
    const dec = tr.reduce((s, t) => s + (t.montant_ht || 0), 0);
    setDecompte(dec);
  }

  function openNew() { setForm(EMPTY); setEditId(null); setDialogOpen(true); }
  function openEdit(item) { setForm({...EMPTY, ...item}); setEditId(item.id); setDialogOpen(true); }

  async function save() {
    const data = { ...form, marche_id: marcheId };
    if (editId) await base44.entities.Reclamation.update(editId, data);
    else await base44.entities.Reclamation.create(data);
    setDialogOpen(false);
    loadData();
  }

  async function remove(id) {
    await base44.entities.Reclamation.delete(id);
    loadData();
  }

  // Calculs
  const commandeInitiale = masseInitiale.filter(i => i.ordre === 0).reduce((s, i) => s + (i.montant_ht || 0), 0);
  const montantAvenants = avenants.reduce((s, i) => s + (i.montant_ht || 0), 0);
  const montantRemunerer = items.filter(i => i.type_montant === "rémunération").reduce((s, i) => s + (i.montant_negocie_final || 0), 0);
  const montantIndemniser = items.filter(i => i.type_montant === "indemnitaire").reduce((s, i) => s + (i.montant_negocie_final || 0), 0);
  const totalClaims = montantRemunerer + montantIndemniser;
  const resteASolder = totalClaims - montantAvenants;
  const resteAPayer = totalClaims - decompte;

  const totalDemande = items.reduce((s, i) => s + (i.montant_demande_titulaire || 0), 0);
  const totalMoe = items.reduce((s, i) => s + (i.montant_proposition_moe || 0), 0);
  const totalMoa = items.reduce((s, i) => s + (i.montant_proposition_moa || 0), 0);
  const totalNegocie = items.reduce((s, i) => s + (i.montant_negocie_final || 0), 0);

  const columns = [
    { header: "N°", key: "numero", className: "w-16" },
    { header: "Désignation", render: r => <span className="font-medium">{r.designation || "—"}</span> },
    { header: "Motif", render: r => <span className="text-xs">{r.motif}</span> },
    { header: "Resp.", key: "responsabilite", className: "w-24" },
    { header: "Type", render: r => (
      <span className={`text-xs px-2 py-0.5 rounded-full ${r.type_montant === "rémunération" ? "bg-blue-50 text-blue-600" : "bg-orange-50 text-orange-600"}`}>
        {r.type_montant}
      </span>
    )},
    { header: "Demande Tit.", render: r => <span className="text-xs font-mono">{formatCurrency(r.montant_demande_titulaire)}</span>, cellClassName: "text-right" },
    { header: "Prop. MOE", render: r => <span className="text-xs font-mono">{formatCurrency(r.montant_proposition_moe)}</span>, cellClassName: "text-right" },
    { header: "Prop. MOA", render: r => <span className="text-xs font-mono">{formatCurrency(r.montant_proposition_moa)}</span>, cellClassName: "text-right" },
    { header: "Négocié", render: r => <span className="font-mono font-medium">{formatCurrency(r.montant_negocie_final)}</span>, cellClassName: "text-right" },
    { header: "Formal.", key: "formalisation", className: "w-20" },
    { header: "", render: r => (
      <div className="flex gap-1">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil className="w-3 h-3" /></Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => remove(r.id)}><Trash2 className="w-3 h-3" /></Button>
      </div>
    )}
  ];

  return (
    <div>
      <PageHeader title="Reporting Claims" description="Suivi des réclamations et litiges">
        {marcheId && <Button onClick={openNew} className="bg-amber-500 hover:bg-amber-600 text-white"><Plus className="w-4 h-4 mr-2" /> Ajouter</Button>}
      </PageHeader>
      
      <div className="mb-6"><MarcheSelector value={marcheId} onChange={setMarcheId} /></div>

      {marcheId && marche && (
        <div className="space-y-6">
          {/* Références contrat */}
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h3 className="font-semibold text-sm text-slate-700 mb-4">Références du contrat</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
              <div>
                <p className="text-xs text-slate-400">Dossier</p>
                <p className="font-medium text-slate-700">{marche.objet_marche}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Titulaire</p>
                <p className="font-medium text-slate-700">{marche.titulaire}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Référence</p>
                <p className="font-medium text-slate-700">{marche.cps_numero || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Type de marché</p>
                <p className="font-medium text-slate-700">{marche.type_commande || "Travaux"}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Famille d'Achat</p>
                <p className="font-medium text-slate-700">{marche.emplacement_travaux || "—"}</p>
              </div>
            </div>
          </div>

          {/* Montants clés */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-400">Commande initiale</p>
              <p className="text-xl font-bold text-slate-800">{formatCurrency(commandeInitiale)}</p>
            </div>
            <div className="bg-blue-50 rounded-xl border border-blue-200 p-4">
              <p className="text-xs text-blue-500">Montant à rémunérer</p>
              <p className="text-xl font-bold text-blue-700">{formatCurrency(montantRemunerer)}</p>
            </div>
            <div className="bg-orange-50 rounded-xl border border-orange-200 p-4">
              <p className="text-xs text-orange-500">Montant à indemniser</p>
              <p className="text-xl font-bold text-orange-700">{formatCurrency(montantIndemniser)}</p>
            </div>
            <div className="bg-amber-50 rounded-xl border border-amber-200 p-4">
              <p className="text-xs text-amber-500">TOTAL Claims</p>
              <p className="text-xl font-bold text-amber-700">{formatCurrency(totalClaims)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-400">Montant avenants</p>
              <p className="text-lg font-bold text-slate-700">{formatCurrency(montantAvenants)}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-400">Reste à solder</p>
              <p className="text-lg font-bold text-slate-700">{formatCurrency(resteASolder)}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-400">Montant décompté</p>
              <p className="text-lg font-bold text-slate-700">{formatCurrency(decompte)}</p>
            </div>
            <div className="bg-green-50 rounded-xl border border-green-200 p-4">
              <p className="text-xs text-green-500">Reste à payer</p>
              <p className="text-lg font-bold text-green-700">{formatCurrency(resteAPayer)}</p>
            </div>
          </div>

          {/* Table réclamations */}
          <DataTable columns={columns} data={items} emptyMessage="Aucune réclamation" />

          {/* Totaux */}
          {items.length > 0 && (
            <div className="bg-slate-800 rounded-xl p-5 text-white">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-400">Total Demande Tit.</p>
                  <p className="text-lg font-bold">{formatCurrency(totalDemande)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Total Prop. MOE</p>
                  <p className="text-lg font-bold">{formatCurrency(totalMoe)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Total Prop. MOA</p>
                  <p className="text-lg font-bold">{formatCurrency(totalMoa)}</p>
                </div>
                <div>
                  <p className="text-xs text-amber-400">Total Négocié</p>
                  <p className="text-xl font-bold text-amber-400">{formatCurrency(totalNegocie)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Écart Demande/Négocié</p>
                  <p className={`text-lg font-bold ${totalDemande - totalNegocie > 0 ? "text-red-400" : "text-green-400"}`}>
                    {formatCurrency(totalDemande - totalNegocie)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? "Modifier" : "Ajouter une réclamation"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div><Label>N°</Label><Input value={form.numero} onChange={e => setForm({...form, numero: e.target.value})} /></div>
            <div><Label>Type</Label>
              <Select value={form.type_montant} onValueChange={v => setForm({...form, type_montant: v})}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="rémunération">Rémunération</SelectItem>
                  <SelectItem value="indemnitaire">Indemnitaire</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2"><Label>Désignation</Label><Textarea value={form.designation} onChange={e => setForm({...form, designation: e.target.value})} /></div>
            <div>
              <Label>Motif / Déclencheur</Label>
              <Select value={form.motif} onValueChange={v => setForm({...form, motif: v})}>
                <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                <SelectContent>
                  {["Interruptions et reprises", "Prolongement de délai", "Imprécision des données d'entrée", "Modifications de programme/du cahier des charges", "Demandes spécifiques SNCF Réseau", "Non respect de ses obligations par SNCF Réseau", "Causes extérieures", "Manquements du titulaire", "Retard de paiement", "Autres"].map(m => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Responsabilité</Label>
              <Select value={form.responsabilite} onValueChange={v => setForm({...form, responsabilite: v})}>
                <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                <SelectContent>
                  {["SNCF R", "MOE externe", "Entreprise", "Extérieur"].map(r => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>Nature de dépenses</Label>
              <Select value={form.nature_depense} onValueChange={v => setForm({...form, nature_depense: v})}>
                <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                <SelectContent>
                  {["Immobilisations", "Prix Nouveaux", "Prix du marché (Qté nouvelle)", "Prix du marché (Qté suplémentaire)", "Pertes de rendement", "Contestation de pénalités", "Perte de CA", "Pénalités", "Indemnités Réseau", "Intérêts moratoires"].map(n => (
                    <SelectItem key={n} value={n}>{n}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Montant demande Titulaire (€)</Label><Input type="number" step="0.01" value={form.montant_demande_titulaire} onChange={e => setForm({...form, montant_demande_titulaire: parseFloat(e.target.value)||0})} /></div>
            <div><Label>Date demande Titulaire</Label><Input type="date" value={form.date_demande_titulaire} onChange={e => setForm({...form, date_demande_titulaire: e.target.value})} /></div>
            <div><Label>Montant 1ère prop. MOE (€)</Label><Input type="number" step="0.01" value={form.montant_proposition_moe} onChange={e => setForm({...form, montant_proposition_moe: parseFloat(e.target.value)||0})} /></div>
            <div><Label>Montant 1ère prop. MOA/CM (€)</Label><Input type="number" step="0.01" value={form.montant_proposition_moa} onChange={e => setForm({...form, montant_proposition_moa: parseFloat(e.target.value)||0})} /></div>
            <div><Label>Montant négocié final (€)</Label><Input type="number" step="0.01" value={form.montant_negocie_final} onChange={e => setForm({...form, montant_negocie_final: parseFloat(e.target.value)||0})} /></div>
            <div>
              <Label>Formalisation</Label>
              <Select value={form.formalisation} onValueChange={v => setForm({...form, formalisation: v})}>
                <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                <SelectContent>
                  {["OS", "avenant", "DG", "DAPT", "transaction"].map(f => (
                    <SelectItem key={f} value={f}>{f}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Date Formalisation</Label><Input type="date" value={form.date_formalisation} onChange={e => setForm({...form, date_formalisation: e.target.value})} /></div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button onClick={save} className="bg-amber-500 hover:bg-amber-600 text-white">Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}