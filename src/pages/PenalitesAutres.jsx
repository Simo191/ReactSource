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

const EMPTY = { libelle: "", article_cps: "", montant_penalite: 0, unite: "", quantite: 0, penalite_applicable: 0, observations: "" };

export default function PenalitesAutres() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [marcheId, setMarcheId] = useState(globalMarcheId || "");

  useEffect(() => { if (globalMarcheId && !marcheId) setMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [items, setItems] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    if (marcheId) base44.entities.PenaliteAutre.filter({ marche_id: marcheId }).then(setItems);
  }, [marcheId]);

  function openNew() { setForm(EMPTY); setEditId(null); setDialogOpen(true); }
  function openEdit(item) { setForm({...EMPTY, ...item}); setEditId(item.id); setDialogOpen(true); }

  async function save() {
    const applicable = (form.montant_penalite || 0) * (form.quantite || 0);
    const data = { ...form, penalite_applicable: applicable, marche_id: marcheId };
    if (editId) await base44.entities.PenaliteAutre.update(editId, data);
    else await base44.entities.PenaliteAutre.create(data);
    setDialogOpen(false);
    base44.entities.PenaliteAutre.filter({ marche_id: marcheId }).then(setItems);
  }

  async function remove(id) {
    await base44.entities.PenaliteAutre.delete(id);
    base44.entities.PenaliteAutre.filter({ marche_id: marcheId }).then(setItems);
  }

  const total = items.reduce((s, i) => s + (i.penalite_applicable || 0), 0);

  const columns = [
    { header: "Libellé", render: r => <span className="font-medium">{r.libelle}</span> },
    { header: "Article CPS", key: "article_cps" },
    { header: "Montant (€)", render: r => formatCurrency(r.montant_penalite), cellClassName: "text-right font-mono" },
    { header: "Unité", key: "unite" },
    { header: "Qté", key: "quantite", cellClassName: "text-right" },
    { header: "Applicable", render: r => <span className="text-red-600">{formatCurrency(r.penalite_applicable)}</span>, cellClassName: "text-right font-mono" },
    { header: "", render: r => (
      <div className="flex gap-1">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil className="w-3 h-3" /></Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => remove(r.id)}><Trash2 className="w-3 h-3" /></Button>
      </div>
    )}
  ];

  return (
    <div>
      <PageHeader title="Pièce 2 — Pénalités Autres" description="Pénalités autres que celles liées aux délais d'exécution">
        {marcheId && <Button onClick={openNew} className="bg-amber-500 hover:bg-amber-600 text-white"><Plus className="w-4 h-4 mr-2" /> Ajouter</Button>}
      </PageHeader>
      <div className="mb-6"><MarcheSelector value={marcheId} onChange={setMarcheId} /></div>
      {marcheId && (
        <>
          <DataTable columns={columns} data={items} emptyMessage="Aucune pénalité" />
          {items.length > 0 && (
            <div className="mt-4 bg-red-50 border border-red-200 rounded-xl p-4 flex justify-between items-center">
              <span className="text-sm font-medium text-red-700">Total des pénalités</span>
              <span className="text-lg font-bold text-red-700">{formatCurrency(total)}</span>
            </div>
          )}
        </>
      )}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Modifier" : "Ajouter une pénalité"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div><Label>Libellé *</Label><Input value={form.libelle} onChange={e => setForm({...form, libelle: e.target.value})} /></div>
            <div><Label>Article du CPS</Label><Input value={form.article_cps} onChange={e => setForm({...form, article_cps: e.target.value})} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Montant (€)</Label><Input type="number" step="0.01" value={form.montant_penalite} onChange={e => setForm({...form, montant_penalite: parseFloat(e.target.value)||0})} /></div>
              <div><Label>Unité</Label><Input value={form.unite} onChange={e => setForm({...form, unite: e.target.value})} /></div>
              <div><Label>Quantité</Label><Input type="number" value={form.quantite} onChange={e => setForm({...form, quantite: parseFloat(e.target.value)||0})} /></div>
            </div>
            <div><Label>Observations</Label><Textarea value={form.observations} onChange={e => setForm({...form, observations: e.target.value})} /></div>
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