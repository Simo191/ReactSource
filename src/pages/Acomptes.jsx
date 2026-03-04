import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import PageHeader from "@/components/shared/PageHeader";
import MarcheSelector from "@/components/shared/MarcheSelector";
import DataTable from "@/components/shared/DataTable";
import { formatCurrency } from "@/components/shared/FormatCurrency";
import { useMarche } from "@/components/shared/MarcheContext";

const EMPTY = { date: "", entreprise: "", details: "", montant_ht_soumis_tva: 0, montant_non_soumis_tva: 0 };

export default function Acomptes() {
  const { selectedMarcheId: globalMarcheId } = useMarche();
  const [marcheId, setMarcheId] = useState(globalMarcheId || "");

  useEffect(() => { if (globalMarcheId && !marcheId) setMarcheId(globalMarcheId); }, [globalMarcheId]);
  const [items, setItems] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    if (marcheId) base44.entities.Acompte.filter({ marche_id: marcheId }).then(setItems);
  }, [marcheId]);

  function openNew() { setForm(EMPTY); setEditId(null); setDialogOpen(true); }
  function openEdit(item) { setForm({...EMPTY, ...item}); setEditId(item.id); setDialogOpen(true); }

  async function save() {
    const data = { ...form, marche_id: marcheId };
    if (editId) await base44.entities.Acompte.update(editId, data);
    else await base44.entities.Acompte.create(data);
    setDialogOpen(false);
    base44.entities.Acompte.filter({ marche_id: marcheId }).then(setItems);
  }

  async function remove(id) {
    await base44.entities.Acompte.delete(id);
    base44.entities.Acompte.filter({ marche_id: marcheId }).then(setItems);
  }

  const totalSoumis = items.reduce((s, i) => s + (i.montant_ht_soumis_tva || 0), 0);
  const totalNonSoumis = items.reduce((s, i) => s + (i.montant_non_soumis_tva || 0), 0);

  const columns = [
    { header: "Date", key: "date" },
    { header: "Entreprise", render: r => <span className="font-medium">{r.entreprise}</span> },
    { header: "Détails", key: "details" },
    { header: "Soumis TVA (€)", render: r => formatCurrency(r.montant_ht_soumis_tva), cellClassName: "text-right font-mono" },
    { header: "Non soumis (€)", render: r => formatCurrency(r.montant_non_soumis_tva), cellClassName: "text-right font-mono" },
    { header: "Total", render: r => formatCurrency((r.montant_ht_soumis_tva || 0) + (r.montant_non_soumis_tva || 0)), cellClassName: "text-right font-mono font-medium" },
    { header: "", render: r => (
      <div className="flex gap-1">
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(r)}><Pencil className="w-3 h-3" /></Button>
        <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => remove(r.id)}><Trash2 className="w-3 h-3" /></Button>
      </div>
    )}
  ];

  return (
    <div>
      <PageHeader title="Pièce 3 — Acomptes" description="Récapitulatif des avances, acomptes et décomptes partiels">
        {marcheId && <Button onClick={openNew} className="bg-amber-500 hover:bg-amber-600 text-white"><Plus className="w-4 h-4 mr-2" /> Ajouter</Button>}
      </PageHeader>
      <div className="mb-6"><MarcheSelector value={marcheId} onChange={setMarcheId} /></div>
      {marcheId && (
        <>
          <DataTable columns={columns} data={items} emptyMessage="Aucun acompte" />
          {items.length > 0 && (
            <div className="mt-4 bg-slate-800 rounded-xl p-5 text-white grid grid-cols-3 gap-4">
              <div><p className="text-xs text-slate-400">Soumis à TVA</p><p className="text-lg font-bold">{formatCurrency(totalSoumis)}</p></div>
              <div><p className="text-xs text-slate-400">Non soumis à TVA</p><p className="text-lg font-bold">{formatCurrency(totalNonSoumis)}</p></div>
              <div><p className="text-xs text-slate-400">Total</p><p className="text-lg font-bold">{formatCurrency(totalSoumis + totalNonSoumis)}</p></div>
            </div>
          )}
        </>
      )}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Modifier" : "Ajouter un acompte"}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div><Label>Entreprise *</Label><Input value={form.entreprise} onChange={e => setForm({...form, entreprise: e.target.value})} /></div>
            <div><Label>Date</Label><Input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} /></div>
            <div><Label>Détails</Label><Input value={form.details} onChange={e => setForm({...form, details: e.target.value})} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Montant HT soumis TVA (€)</Label><Input type="number" step="0.01" value={form.montant_ht_soumis_tva} onChange={e => setForm({...form, montant_ht_soumis_tva: parseFloat(e.target.value)||0})} /></div>
              <div><Label>Non soumis à TVA (€)</Label><Input type="number" step="0.01" value={form.montant_non_soumis_tva} onChange={e => setForm({...form, montant_non_soumis_tva: parseFloat(e.target.value)||0})} /></div>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button onClick={save} className="bg-amber-500 hover:bg-amber-600 text-white" disabled={!form.entreprise}>Enregistrer</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}