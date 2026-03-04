import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import PageHeader from "@/components/shared/PageHeader";
import MarcheSelector from "@/components/shared/MarcheSelector";
import DataTable from "@/components/shared/DataTable";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import { useMarche } from "@/components/shared/MarcheContext";

const EMPTY = {
  libelle: "", indice_modification: "", duree_delai: 0, unite: "jours", numero_os: "",
  date_debut: "", date_fin_prevue: "", date_fin_reelle: "", constatation: "",
  duree_reelle: 0, depassement: 0, montant_penalite_jour: 0, montant_total_penalite: 0, observations: ""
};

export default function DelaisPenalites() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [marcheId, setMarcheId] = useState(globalMarcheId || "");

  useEffect(() => { if (globalMarcheId && !marcheId) setMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [items, setItems] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    if (marcheId) base44.entities.Delai.filter({ marche_id: marcheId }).then(setItems);
  }, [marcheId]);

  function openNew() { setForm(EMPTY); setEditId(null); setDialogOpen(true); }
  function openEdit(item) { setForm({...EMPTY, ...item}); setEditId(item.id); setDialogOpen(true); }

  async function save() {
    const depassement = (form.duree_reelle || 0) - (form.duree_delai || 0);
    const total = depassement > 0 ? depassement * (form.montant_penalite_jour || 0) : 0;
    const data = { ...form, depassement: Math.max(0, depassement), montant_total_penalite: total, marche_id: marcheId };
    if (editId) await base44.entities.Delai.update(editId, data);
    else await base44.entities.Delai.create(data);
    setDialogOpen(false);
    base44.entities.Delai.filter({ marche_id: marcheId }).then(setItems);
  }

  async function remove(id) {
    await base44.entities.Delai.delete(id);
    base44.entities.Delai.filter({ marche_id: marcheId }).then(setItems);
  }

  const totalPenalites = items.reduce((s, i) => s + (i.montant_total_penalite || 0), 0);

  const columns = [
    { header: "Libellé", render: r => <span className="font-medium">{r.libelle}</span> },
    { header: "Indice", key: "indice_modification" },
    { header: "Durée (j)", key: "duree_delai", cellClassName: "text-right" },
    { header: "Début", key: "date_debut" },
    { header: "Fin prévue", key: "date_fin_prevue" },
    { header: "Fin réelle", key: "date_fin_reelle" },
    { header: "Dépassement", render: r => r.depassement > 0 ? <span className="text-red-600 font-medium">{r.depassement}j</span> : "—", cellClassName: "text-right" },
    { header: "Pénalité", render: r => r.montant_total_penalite ? <span className="text-red-600">{formatCurrency(r.montant_total_penalite)}</span> : "—", cellClassName: "text-right" },
    { header: "", render: r => (
      <div className="flex gap-1">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil className="w-3 h-3" /></Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => remove(r.id)}><Trash2 className="w-3 h-3" /></Button>
      </div>
    )}
  ];

  return (
    <div>
      <PageHeader title="Pièce 1 — Délais & Pénalités" description="Étude des délais d'exécution et pénalités associées">
        {marcheId && <Button onClick={openNew} className="bg-amber-500 hover:bg-amber-600 text-white"><Plus className="w-4 h-4 mr-2" /> Ajouter</Button>}
      </PageHeader>
      <div className="mb-6"><MarcheSelector value={marcheId} onChange={setMarcheId} /></div>
      {marcheId && (
        <>
          <DataTable columns={columns} data={items} emptyMessage="Aucun délai" />
          {items.length > 0 && (
            <div className="mt-4 bg-red-50 border border-red-200 rounded-xl p-4 flex justify-between items-center">
              <span className="text-sm font-medium text-red-700">Total des pénalités de retard (non soumis à TVA)</span>
              <span className="text-lg font-bold text-red-700">{formatCurrency(totalPenalites)}</span>
            </div>
          )}
        </>
      )}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? "Modifier" : "Ajouter un délai"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div className="sm:col-span-2"><Label>Libellé *</Label><Input value={form.libelle} onChange={e => setForm({...form, libelle: e.target.value})} /></div>
            <div><Label>Indice de modification</Label><Input value={form.indice_modification} onChange={e => setForm({...form, indice_modification: e.target.value})} /></div>
            <div><Label>Durée du délai (j)</Label><Input type="number" value={form.duree_delai} onChange={e => setForm({...form, duree_delai: parseFloat(e.target.value)||0})} /></div>
            <div><Label>N° OS / Article CPS</Label><Input value={form.numero_os} onChange={e => setForm({...form, numero_os: e.target.value})} /></div>
            <div><Label>Unité</Label><Input value={form.unite} onChange={e => setForm({...form, unite: e.target.value})} /></div>
            <div><Label>Date début</Label><Input type="date" value={form.date_debut} onChange={e => setForm({...form, date_debut: e.target.value})} /></div>
            <div><Label>Date fin prévue</Label><Input type="date" value={form.date_fin_prevue} onChange={e => setForm({...form, date_fin_prevue: e.target.value})} /></div>
            <div><Label>Date fin réelle</Label><Input type="date" value={form.date_fin_reelle} onChange={e => setForm({...form, date_fin_reelle: e.target.value})} /></div>
            <div><Label>Durée réelle (j)</Label><Input type="number" value={form.duree_reelle} onChange={e => setForm({...form, duree_reelle: parseFloat(e.target.value)||0})} /></div>
            <div><Label>Pénalité journalière (€/j)</Label><Input type="number" step="0.01" value={form.montant_penalite_jour} onChange={e => setForm({...form, montant_penalite_jour: parseFloat(e.target.value)||0})} /></div>
            <div><Label>Constatation</Label><Input value={form.constatation} onChange={e => setForm({...form, constatation: e.target.value})} /></div>
            <div className="sm:col-span-2"><Label>Observations</Label><Textarea value={form.observations} onChange={e => setForm({...form, observations: e.target.value})} /></div>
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