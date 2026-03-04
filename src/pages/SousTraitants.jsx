import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import PageHeader from "@/components/shared/PageHeader";
import MarcheSelector from "@/components/shared/MarcheSelector";
import DataTable from "@/components/shared/DataTable";
import { formatCurrency, formatPercent } from "@/components/shared/FormatCurrency";
import { useMarche } from "@/components/shared/MarcheContext";

const EMPTY = { entreprise_declarante: "", sous_traitant: "", details: "", montant_declare_ht: 0, somme_acomptes_ht: 0 };

export default function SousTraitants() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [marcheId, setMarcheId] = useState(globalMarcheId || "");

  useEffect(() => { if (globalMarcheId && !marcheId) setMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [items, setItems] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    if (marcheId) base44.entities.SousTraitant.filter({ marche_id: marcheId }).then(setItems);
  }, [marcheId]);

  function openNew() { setForm(EMPTY); setEditId(null); setDialogOpen(true); }
  function openEdit(item) { setForm({...EMPTY, ...item}); setEditId(item.id); setDialogOpen(true); }

  async function save() {
    const data = { ...form, marche_id: marcheId };
    if (editId) await base44.entities.SousTraitant.update(editId, data);
    else await base44.entities.SousTraitant.create(data);
    setDialogOpen(false);
    base44.entities.SousTraitant.filter({ marche_id: marcheId }).then(setItems);
  }

  async function remove(id) {
    await base44.entities.SousTraitant.delete(id);
    base44.entities.SousTraitant.filter({ marche_id: marcheId }).then(setItems);
  }

  const columns = [
    { header: "Entreprise", render: r => <span className="font-medium">{r.entreprise_declarante}</span> },
    { header: "Sous-traitant", key: "sous_traitant" },
    { header: "Détails", key: "details" },
    { header: "Déclaré HT", render: r => formatCurrency(r.montant_declare_ht), cellClassName: "text-right font-mono" },
    { header: "Acomptes HT", render: r => formatCurrency(r.somme_acomptes_ht), cellClassName: "text-right font-mono" },
    { header: "Avancement", render: r => {
      const pct = r.montant_declare_ht ? (r.somme_acomptes_ht || 0) / r.montant_declare_ht : 0;
      return (
        <div className="flex items-center gap-2 min-w-[120px]">
          <Progress value={pct * 100} className="h-2 flex-1" />
          <span className="text-xs text-slate-500 w-12 text-right">{formatPercent(pct)}</span>
        </div>
      );
    }},
    { header: "", render: r => (
      <div className="flex gap-1">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil className="w-3 h-3" /></Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => remove(r.id)}><Trash2 className="w-3 h-3" /></Button>
      </div>
    )}
  ];

  return (
    <div>
      <PageHeader title="Pièce 4 — Sous-Traitants" description="Suivi des sous-traitants et paiements directs">
        {marcheId && <Button onClick={openNew} className="bg-amber-500 hover:bg-amber-600 text-white"><Plus className="w-4 h-4 mr-2" /> Ajouter</Button>}
      </PageHeader>
      <div className="mb-6"><MarcheSelector value={marcheId} onChange={setMarcheId} /></div>
      {marcheId && <DataTable columns={columns} data={items} emptyMessage="Aucun sous-traitant" />}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Modifier" : "Ajouter un sous-traitant"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div><Label>Entreprise déclarante *</Label><Input value={form.entreprise_declarante} onChange={e => setForm({...form, entreprise_declarante: e.target.value})} /></div>
            <div><Label>Sous-traitant</Label><Input value={form.sous_traitant} onChange={e => setForm({...form, sous_traitant: e.target.value})} /></div>
            <div><Label>Détails</Label><Input value={form.details} onChange={e => setForm({...form, details: e.target.value})} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Montant déclaré HT (€)</Label><Input type="number" step="0.01" value={form.montant_declare_ht} onChange={e => setForm({...form, montant_declare_ht: parseFloat(e.target.value)||0})} /></div>
              <div><Label>Somme acomptes HT (€)</Label><Input type="number" step="0.01" value={form.somme_acomptes_ht} onChange={e => setForm({...form, somme_acomptes_ht: parseFloat(e.target.value)||0})} /></div>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button onClick={save} className="bg-amber-500 hover:bg-amber-600 text-white" disabled={!form.entreprise_declarante}>Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}