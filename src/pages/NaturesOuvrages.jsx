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

const EMPTY = { libelle: "", masse_initiale: 0 };

export default function NaturesOuvrages() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [marcheId, setMarcheId] = useState(globalMarcheId || "");

  useEffect(() => { if (globalMarcheId && !marcheId) setMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [items, setItems] = useState([]);
  const [travaux, setTravaux] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    if (marcheId) {
      base44.entities.NatureOuvrage.filter({ marche_id: marcheId }).then(setItems);
      base44.entities.TravauxRealise.filter({ marche_id: marcheId }).then(setTravaux);
    }
  }, [marcheId]);

  function openNew() { setForm(EMPTY); setEditId(null); setDialogOpen(true); }
  function openEdit(item) { setForm({...EMPTY, ...item}); setEditId(item.id); setDialogOpen(true); }

  async function save() {
    const data = { ...form, marche_id: marcheId };
    if (editId) await base44.entities.NatureOuvrage.update(editId, data);
    else await base44.entities.NatureOuvrage.create(data);
    setDialogOpen(false);
    base44.entities.NatureOuvrage.filter({ marche_id: marcheId }).then(setItems);
  }

  async function remove(id) {
    await base44.entities.NatureOuvrage.delete(id);
    base44.entities.NatureOuvrage.filter({ marche_id: marcheId }).then(setItems);
  }

  function getMontantRealise(libelle) {
    return travaux
      .filter(t => t.nature_ouvrage === libelle)
      .reduce((s, t) => s + (t.montant_ht || 0), 0);
  }

  const columns = [
    { header: "Nature d'ouvrage", render: r => <span className="font-medium">{r.libelle}</span> },
    { header: "Masse initiale", render: r => formatCurrency(r.masse_initiale), cellClassName: "text-right font-mono" },
    { header: "Réalisé", render: r => formatCurrency(getMontantRealise(r.libelle)), cellClassName: "text-right font-mono" },
    { header: "% Réalisation", render: r => {
      const realise = getMontantRealise(r.libelle);
      const pct = r.masse_initiale ? realise / r.masse_initiale : 0;
      return (
        <div className="flex items-center gap-2 min-w-[120px]">
          <Progress value={Math.min(pct * 100, 100)} className="h-2 flex-1" />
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
      <PageHeader title="Pièce 7 — Natures d'Ouvrages" description="Montants par natures d'ouvrages">
        {marcheId && <Button onClick={openNew} className="bg-amber-500 hover:bg-amber-600 text-white"><Plus className="w-4 h-4 mr-2" /> Ajouter</Button>}
      </PageHeader>
      <div className="mb-6"><MarcheSelector value={marcheId} onChange={setMarcheId} /></div>
      {marcheId && <DataTable columns={columns} data={items} emptyMessage="Aucune nature d'ouvrage" />}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Modifier" : "Ajouter une nature d'ouvrage"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div><Label>Libellé *</Label><Input value={form.libelle} onChange={e => setForm({...form, libelle: e.target.value})} /></div>
            <div><Label>Masse initiale (€)</Label><Input type="number" step="0.01" value={form.masse_initiale} onChange={e => setForm({...form, masse_initiale: parseFloat(e.target.value)||0})} /></div>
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